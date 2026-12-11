<?php

namespace App\Models;

use App\Enums\DmxFixtureSource;
use App\Enums\DmxFixtureStatus;
use Database\Factories\DmxFixtureFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DmxFixture extends Model
{
    /** @use HasFactory<DmxFixtureFactory> */
    use HasFactory;

    protected $fillable = ['manufacturer', 'model', 'power_w', 'suggested_power_w', 'source', 'source_key', 'status', 'edited_by_admin'];

    /**
     * Mots ignorés dans le nom de marque pour rapprocher « Robe Lighting » de « Robe »
     * ou « Martin Professional » de « Martin ».
     */
    private const MANUFACTURER_NOISE = ['lighting', 'light', 'lights', 'professional', 'systems', 'technologies', 'technology', 'gmbh', 'ltd', 'inc', 'srl', 'spa', 'sro', 'by harman'];

    protected static function booted(): void
    {
        static::saving(function (DmxFixture $fixture): void {
            $fixture->match_key = self::matchKey($fixture->manufacturer, $fixture->model);
        });
    }

    /**
     * Clé de rapprochement marque + modèle, insensible à la casse, aux accents, à la ponctuation
     * et aux suffixes de marque (« Clay Paky » = « Claypaky », « MAC Aura-XB » = « Mac Aura XB »).
     */
    public static function matchKey(string $manufacturer, string $model): string
    {
        $manufacturerKey = self::manufacturerKey($manufacturer);
        $modelKey = self::compact($model);

        // Modèle qui répète la marque (« Robe MegaPointe ») : on retire la marque.
        if ($manufacturerKey !== '' && str_starts_with($modelKey, $manufacturerKey) && strlen($modelKey) > strlen($manufacturerKey)) {
            $modelKey = substr($modelKey, strlen($manufacturerKey));
        }

        return $manufacturerKey.'|'.$modelKey;
    }

    public static function manufacturerKey(string $manufacturer): string
    {
        $words = preg_replace('/[^a-z0-9]+/', ' ', Str::lower(Str::ascii($manufacturer)));
        $words = preg_replace('/\b('.implode('|', array_map('preg_quote', self::MANUFACTURER_NOISE)).')\b/', ' ', ' '.$words.' ');

        return self::compact($words) ?: self::compact($manufacturer);
    }

    private static function compact(string $value): string
    {
        return preg_replace('/[^a-z0-9]+/', '', Str::lower(Str::ascii($value)));
    }

    protected function casts(): array
    {
        return [
            'source' => DmxFixtureSource::class,
            'status' => DmxFixtureStatus::class,
            'edited_by_admin' => 'boolean',
            'power_w' => 'integer',
            'suggested_power_w' => 'integer',
        ];
    }

    /**
     * @return HasMany<DmxFixtureMode, $this>
     */
    public function modes(): HasMany
    {
        return $this->hasMany(DmxFixtureMode::class)->orderBy('position')->orderBy('id');
    }

    /**
     * @param  Builder<DmxFixture>  $query
     */
    public function scopeApproved(Builder $query): void
    {
        $query->where('status', DmxFixtureStatus::Approved);
    }

    /**
     * Recherche par mots : chaque mot doit apparaître dans la marque ou le modèle
     * ("robe mega", "mac aura"). Indépendant du moteur de base de données.
     *
     * @param  Builder<DmxFixture>  $query
     */
    public function scopeSearch(Builder $query, string $terms): void
    {
        foreach (preg_split('/\s+/', trim($terms), -1, PREG_SPLIT_NO_EMPTY) as $word) {
            $like = '%'.$word.'%';
            $query->where(fn (Builder $inner) => $inner->where('manufacturer', 'like', $like)->orWhere('model', 'like', $like));
        }
    }

    /**
     * Remplace les modes de la machine (ordre conservé).
     *
     * @param  list<array{name: string, channels: int}>  $modes
     */
    public function replaceModes(array $modes): void
    {
        DB::transaction(function () use ($modes): void {
            $this->modes()->delete();

            foreach (array_values($modes) as $position => $mode) {
                $this->modes()->create(['name' => $mode['name'], 'channels' => $mode['channels'], 'position' => $position]);
            }
        });
    }

    /**
     * @return array{id: int, manufacturer: string, model: string, power: ?int, modes: list<array{name: string, channels: int}>}
     */
    public function toPatchArray(): array
    {
        return [
            'id' => $this->id,
            'manufacturer' => $this->manufacturer,
            'model' => $this->model,
            'power' => $this->power_w,
            'modes' => $this->modes->map(fn (DmxFixtureMode $mode): array => ['name' => $mode->name, 'channels' => $mode->channels])->values()->all(),
        ];
    }
}
