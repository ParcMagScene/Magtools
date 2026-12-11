<?php

namespace App\Console\Commands;

use App\Enums\DmxFixtureSource;
use App\Enums\DmxFixtureStatus;
use App\Models\DmxFixture;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use ZipArchive;

/**
 * Importe (ou met à jour) la bibliothèque de machines du patch DMX depuis Open Fixture Library
 * (licence MIT). Rejouable : les machines modifiées par l'admin et les ajouts manuels ne sont
 * jamais écrasés.
 */
#[Signature('dmx:import-ofl {--path= : Dossier "fixtures" d\'Open Fixture Library déjà téléchargé (sinon téléchargement depuis GitHub)}')]
#[Description('Importe les machines et leurs modes depuis Open Fixture Library')]
class ImportOpenFixtureLibrary extends Command
{
    private const ARCHIVE_URL = 'https://codeload.github.com/OpenLightingProject/open-fixture-library/zip/refs/heads/master';

    public function handle(): int
    {
        $temporaryDirectory = null;

        try {
            $fixturesDirectory = $this->option('path') ?: ($temporaryDirectory = $this->downloadFixtures()).'/fixtures';

            if (! is_file($fixturesDirectory.'/manufacturers.json')) {
                $this->error("Dossier invalide : {$fixturesDirectory}/manufacturers.json est introuvable.");

                return self::FAILURE;
            }

            [$created, $updated, $skipped] = $this->importDirectory($fixturesDirectory);
        } finally {
            if ($temporaryDirectory) {
                File::deleteDirectory($temporaryDirectory);
            }
        }

        $this->info("Import terminé : {$created} machines ajoutées, {$updated} mises à jour, {$skipped} conservées (modifiées par l'admin ou sans mode).");

        return self::SUCCESS;
    }

    /**
     * @return array{0: int, 1: int, 2: int} [créées, mises à jour, ignorées]
     */
    public function importDirectory(string $fixturesDirectory): array
    {
        $manufacturers = json_decode(File::get($fixturesDirectory.'/manufacturers.json'), true);
        $counts = [0, 0, 0];

        foreach (File::directories($fixturesDirectory) as $manufacturerDirectory) {
            $manufacturerKey = basename($manufacturerDirectory);
            $manufacturerName = $manufacturers[$manufacturerKey]['name'] ?? $manufacturerKey;

            foreach (File::glob($manufacturerDirectory.'/*.json') as $file) {
                $definition = json_decode(File::get($file), true);
                $modes = $this->modesOf($definition ?? []);
                $sourceKey = $manufacturerKey.'/'.basename($file, '.json');

                if ($modes === [] || empty($definition['name'])) {
                    $counts[2]++;

                    continue;
                }

                $counts[$this->upsertFixture($sourceKey, $manufacturerName, $definition['name'], $modes)]++;
            }
        }

        return $counts;
    }

    /**
     * Nombre de canaux DMX de chaque mode, matrices de pixels comprises.
     *
     * @param  array<string, mixed>  $definition
     * @return list<array{name: string, channels: int}>
     */
    public function modesOf(array $definition): array
    {
        $modes = [];

        foreach ($definition['modes'] ?? [] as $mode) {
            $channels = 0;

            foreach ($mode['channels'] ?? [] as $channel) {
                // Chaîne = un canal, null = canal inutilisé (qui occupe quand même une adresse).
                $channels += is_array($channel) ? $this->matrixInsertSize($channel, $definition['matrix'] ?? []) : 1;
            }

            if ($channels > 0 && $channels <= 512) {
                $modes[] = ['name' => mb_substr($mode['name'] ?? ($mode['shortName'] ?? 'Mode'), 0, 120), 'channels' => $channels];
            }
        }

        return $modes;
    }

    /**
     * Taille d'un bloc "matrixChannels" : nombre de pixels (ou de groupes) répétés × canaux par pixel.
     *
     * @param  array<string, mixed>  $insert
     * @param  array<string, mixed>  $matrix
     */
    private function matrixInsertSize(array $insert, array $matrix): int
    {
        $templateChannels = count($insert['templateChannels'] ?? []);
        $repeatFor = $insert['repeatFor'] ?? [];

        if (is_array($repeatFor)) {
            return count($repeatFor) * $templateChannels;
        }

        if ($repeatFor === 'eachPixelGroup') {
            return count($matrix['pixelGroups'] ?? []) * $templateChannels;
        }

        if (isset($matrix['pixelCount'])) {
            return (int) array_product($matrix['pixelCount']) * $templateChannels;
        }

        $pixelKeys = array_filter(iterator_to_array(new \RecursiveIteratorIterator(new \RecursiveArrayIterator($matrix['pixelKeys'] ?? [])), false));

        return count($pixelKeys) * $templateChannels;
    }

    /**
     * @param  list<array{name: string, channels: int}>  $modes
     * @return int 0 = créée, 1 = mise à jour, 2 = ignorée
     */
    private function upsertFixture(string $sourceKey, string $manufacturer, string $model, array $modes): int
    {
        $fixture = DmxFixture::where('source_key', $sourceKey)->first();

        if ($fixture?->edited_by_admin) {
            return 2;
        }

        // Déjà fournie par GDTF Share (prioritaire) ou ajoutée par l'admin : pas de doublon.
        $alreadyProvided = DmxFixture::approved()
            ->where('match_key', DmxFixture::matchKey($manufacturer, $model))
            ->whereIn('source', [DmxFixtureSource::GdtfShare, DmxFixtureSource::Admin])
            ->when($fixture, fn ($query) => $query->whereKeyNot($fixture->id))
            ->exists();

        if ($alreadyProvided) {
            return 2;
        }

        return DB::transaction(function () use ($fixture, $sourceKey, $manufacturer, $model, $modes): int {
            $isNew = $fixture === null;
            $fixture ??= new DmxFixture(['source_key' => $sourceKey]);

            $fixture->fill([
                'manufacturer' => $manufacturer,
                'model' => $model,
                'source' => DmxFixtureSource::OpenFixtureLibrary,
                'status' => DmxFixtureStatus::Approved,
            ])->save();

            $fixture->replaceModes($modes);

            return $isNew ? 0 : 1;
        });
    }

    /**
     * Télécharge l'archive du dépôt et n'en extrait que le dossier "fixtures".
     */
    private function downloadFixtures(): string
    {
        $this->info('Téléchargement d\'Open Fixture Library…');

        $directory = storage_path('app/ofl-'.uniqid());
        $archivePath = $directory.'.zip';
        File::ensureDirectoryExists($directory);

        $response = Http::timeout(120)->sink($archivePath)->get(self::ARCHIVE_URL);

        if ($response->failed()) {
            throw new RuntimeException("Téléchargement impossible (HTTP {$response->status()}).");
        }

        $zip = new ZipArchive;
        if ($zip->open($archivePath) !== true) {
            throw new RuntimeException('Archive Open Fixture Library illisible.');
        }

        for ($index = 0; $index < $zip->numFiles; $index++) {
            $name = $zip->getNameIndex($index);

            // "open-fixture-library-master/fixtures/robe/robin-600e-spot.json" → "fixtures/robe/robin-600e-spot.json"
            $relative = preg_replace('#^[^/]+/#', '', $name);
            if (! str_starts_with($relative, 'fixtures/') || ! str_ends_with($relative, '.json') || str_contains($relative, '..')) {
                continue;
            }

            File::ensureDirectoryExists(dirname($directory.'/'.$relative));
            File::put($directory.'/'.$relative, $zip->getFromIndex($index));
        }

        $zip->close();
        File::delete($archivePath);

        return $directory;
    }
}
