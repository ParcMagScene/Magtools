<?php

namespace App\Console\Commands;

use App\Enums\DmxFixtureSource;
use App\Enums\DmxFixtureStatus;
use App\Models\DmxFixture;
use GuzzleHttp\Cookie\CookieJar;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Importe (ou met à jour) les machines publiées sur GDTF Share, la bibliothèque officielle du
 * format GDTF alimentée par les fabricants. Seuls la marque, le modèle et les modes (nom et
 * nombre de canaux) sont repris ; les fichiers GDTF eux-mêmes ne sont pas téléchargés.
 *
 * Priorité : les machines ajoutées ou modifiées par l'admin ne sont jamais touchées ; une
 * machine déjà importée depuis Open Fixture Library est remplacée par la version GDTF.
 */
#[Signature('dmx:import-gdtf')]
#[Description('Importe les machines et leurs modes depuis GDTF Share (compte requis dans le .env)')]
class ImportGdtfShare extends Command
{
    private const API_URL = 'https://gdtf-share.com/apis/public';

    public function handle(): int
    {
        $user = config('services.gdtf_share.user');
        $password = config('services.gdtf_share.password');

        if (! $user || ! $password) {
            $this->error('Identifiants GDTF Share absents : ajoute GDTF_SHARE_USER et GDTF_SHARE_PASSWORD dans le .env, puis lance php artisan config:clear.');

            return self::FAILURE;
        }

        try {
            $list = $this->fetchList($user, $password);
        } catch (RuntimeException $exception) {
            $this->error($exception->getMessage());

            return self::FAILURE;
        }

        $this->info(count($list).' révisions reçues de GDTF Share, import en cours…');

        [$created, $updated, $skipped] = $this->importList($list);

        $this->info("Import terminé : {$created} machines ajoutées, {$updated} mises à jour, {$skipped} conservées (ajoutées ou modifiées par l'admin, ou sans mode utilisable).");

        return self::SUCCESS;
    }

    /**
     * Connexion (cookie de session) puis récupération de la liste complète.
     *
     * @return list<array<string, mixed>>
     */
    private function fetchList(string $user, string $password): array
    {
        $cookies = new CookieJar;
        $request = fn (): PendingRequest => Http::timeout(120)->acceptJson()->withOptions(['cookies' => $cookies]);

        $login = $request()->post(self::API_URL.'/login.php', ['user' => $user, 'password' => $password]);

        if ($login->failed() || $login->json('result') !== true) {
            throw new RuntimeException('Connexion à GDTF Share refusée : '.($login->json('error') ?? "HTTP {$login->status()}").' Vérifie l\'identifiant et le mot de passe du .env.');
        }

        $response = $request()->get(self::API_URL.'/getList.php');

        if ($response->failed() || $response->json('result') !== true || ! is_array($response->json('list'))) {
            throw new RuntimeException('Liste GDTF Share illisible : '.($response->json('error') ?? "HTTP {$response->status()}"));
        }

        return $response->json('list');
    }

    /**
     * @param  list<array<string, mixed>>  $list
     * @return array{0: int, 1: int, 2: int} [créées, mises à jour, ignorées]
     */
    public function importList(array $list): array
    {
        $counts = [0, 0, 0];
        $manufacturerNames = $this->existingManufacturerNames();

        foreach ($this->bestRevisions($list) as $revision) {
            $modes = $this->modesOf($revision);

            if ($modes === []) {
                $counts[2]++;

                continue;
            }

            $manufacturer = trim($revision['manufacturer']);
            $manufacturer = $manufacturerNames[DmxFixture::manufacturerKey($manufacturer)] ?? $manufacturer;

            $counts[$this->upsertFixture($revision, $manufacturer, trim($revision['fixture']), $modes)]++;
        }

        return $counts;
    }

    /**
     * Une seule révision par machine : celle publiée par le fabricant de préférence,
     * puis la plus récente, puis la mieux notée.
     *
     * @param  list<array<string, mixed>>  $list
     * @return Collection<int, array<string, mixed>>
     */
    private function bestRevisions(array $list): Collection
    {
        return collect($list)
            ->filter(fn (mixed $revision): bool => is_array($revision) && filled($revision['manufacturer'] ?? null) && filled($revision['fixture'] ?? null))
            ->groupBy(fn (array $revision): string => DmxFixture::matchKey($revision['manufacturer'], $revision['fixture']))
            ->map(fn (Collection $revisions): array => $revisions->sortByDesc(fn (array $revision): array => [
                ($revision['uploader'] ?? '') === 'Manuf.' ? 1 : 0,
                (int) ($revision['lastModified'] ?? 0),
                (float) ($revision['rating'] ?? 0),
            ])->first())
            ->values();
    }

    /**
     * Modes de la révision (nom et empreinte DMX), sans doublon ni empreinte hors 1–512.
     *
     * @param  array<string, mixed>  $revision
     * @return list<array{name: string, channels: int}>
     */
    public function modesOf(array $revision): array
    {
        return collect(is_array($revision['modes'] ?? null) ? array_values($revision['modes']) : [])
            ->filter(fn (mixed $mode): bool => is_array($mode))
            ->map(fn (array $mode, int $index): array => [
                'name' => mb_substr(trim((string) ($mode['name'] ?? '')) ?: 'Mode '.($index + 1), 0, 120),
                'channels' => (int) ($mode['dmxfootprint'] ?? 0),
            ])
            ->filter(fn (array $mode): bool => $mode['channels'] >= 1 && $mode['channels'] <= 512)
            ->unique(fn (array $mode): string => $mode['name'].'|'.$mode['channels'])
            ->values()
            ->all();
    }

    /**
     * Noms de marque déjà présents dans la bibliothèque, pour garder « Robe » plutôt que
     * d'ajouter « Robe Lighting » à côté.
     *
     * @return array<string, string>
     */
    private function existingManufacturerNames(): array
    {
        return DmxFixture::approved()
            ->whereNot('source', DmxFixtureSource::GdtfShare)
            ->distinct()
            ->pluck('manufacturer')
            ->mapWithKeys(fn (string $name): array => [DmxFixture::manufacturerKey($name) => $name])
            ->all();
    }

    /**
     * @param  array<string, mixed>  $revision
     * @param  list<array{name: string, channels: int}>  $modes
     * @return int 0 = créée, 1 = mise à jour, 2 = ignorée
     */
    private function upsertFixture(array $revision, string $manufacturer, string $model, array $modes): int
    {
        $sourceKey = 'gdtf/'.($revision['uuid'] ?? DmxFixture::matchKey($manufacturer, $model));
        $matches = DmxFixture::approved()->where('match_key', DmxFixture::matchKey($manufacturer, $model))->get();

        if ($matches->contains(fn (DmxFixture $fixture): bool => $fixture->edited_by_admin || $fixture->source === DmxFixtureSource::Admin)) {
            return 2;
        }

        $fixture = DmxFixture::where('source_key', $sourceKey)->first()
            ?? $matches->firstWhere('source', DmxFixtureSource::GdtfShare)
            ?? $matches->first();

        if ($fixture?->edited_by_admin) {
            return 2;
        }

        return DB::transaction(function () use ($fixture, $sourceKey, $manufacturer, $model, $modes): int {
            $isNew = $fixture === null;
            $fixture ??= new DmxFixture;

            $fixture->fill([
                'manufacturer' => mb_substr($manufacturer, 0, 100),
                'model' => mb_substr($model, 0, 120),
                'source' => DmxFixtureSource::GdtfShare,
                'source_key' => $sourceKey,
                'status' => DmxFixtureStatus::Approved,
            ])->save();

            $fixture->replaceModes($modes);

            return $isNew ? 0 : 1;
        });
    }
}
