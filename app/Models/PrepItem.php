<?php

namespace App\Models;

use App\Enums\PrepCableCategory;
use Database\Factories\PrepItemFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Référence de la base matériel (reprise de MagPrep) : code article du logiciel de location,
 * désignation et classement famille › catégorie › type.
 */
class PrepItem extends Model
{
    /** @use HasFactory<PrepItemFactory> */
    use HasFactory;

    /** Niveaux de l'arborescence, du plus large au plus fin. */
    public const TREE_LEVELS = ['family', 'category', 'kind'];

    protected $fillable = [
        'reference', 'name', 'family', 'category', 'kind', 'hidden', 'unavailable',
        'cable_category', 'cable_section', 'cable_row', 'cable_length_m', 'cable_checked',
    ];

    /** Section des références de câble sans longueur (adaptateurs, fouets, boîtiers…). */
    public const CABLE_ACCESSORIES = 'Accessoires';

    protected function casts(): array
    {
        return [
            'hidden' => 'boolean',
            'unavailable' => 'boolean',
            'cable_category' => PrepCableCategory::class,
            'cable_length_m' => 'float',
            'cable_checked' => 'boolean',
        ];
    }

    /**
     * Références qui ressemblent à des câbles (catégorie MagPrep « Câblage » / « Câblages … »).
     *
     * @param  Builder<PrepItem>  $query
     */
    public function scopeCableCandidates(Builder $query): void
    {
        $query->where('category', 'like', '%blage%');
    }

    /**
     * Rangement proposé dans le tableau des câbles, deviné à partir de la famille, du type et
     * de la désignation (« Câble DMX 5 pts 10m » → Light / DMX / « Câble DMX 5 pts » / 10 m).
     * Sans longueur lisible (adaptateur, kit, boîtier), la référence va dans les accessoires.
     *
     * @return array{cable_category: ?PrepCableCategory, cable_section: ?string, cable_row: string, cable_length_m: ?float}
     */
    public function guessCableClassification(): array
    {
        $length = null;
        $row = $this->name;

        // Dans l'ordre : « 10m » dans la désignation, puis « Long 10 » sans unité. Le code article
        // n'est pas utilisé : « ADAPT DMX 3F/5M » n'est pas un câble de 5 m.
        $patterns = [
            '/(?:\blong(?:ueur)?\.?\s*)?(\d+(?:[.,]\d+)?)\s*(?:m[eè]tres?|m)(?![\p{L}²])/iu',
            '/\blong(?:ueur)?\.?\s*(\d+(?:[.,]\d+)?)\b/iu',
        ];

        if (! preg_match('/\bkit\b/iu', $this->name)) {
            foreach ($patterns as $pattern) {
                if (preg_match_all($pattern, $this->name, $matches, PREG_OFFSET_CAPTURE)) {
                    $last = count($matches[0]) - 1;
                    [$text, $offset] = $matches[0][$last];
                    $length = (float) str_replace(',', '.', $matches[1][$last][0]);
                    $row = substr($this->name, 0, $offset).substr($this->name, $offset + strlen($text));
                    break;
                }
            }
        }

        $row = preg_replace(['/\s{2,}/u', '/^[\s\-•,\/:]+|[\s\-•,\/:]+$/u'], [' ', ''], $row);

        return [
            'cable_category' => PrepCableCategory::fromFamily($this->family),
            'cable_section' => $length !== null && $length > 0 ? ($this->kind ?: $this->category) : self::CABLE_ACCESSORIES,
            'cable_row' => mb_substr($row !== '' ? $row : $this->name, 0, 160),
            'cable_length_m' => $length !== null && $length > 0 ? $length : null,
        ];
    }

    /**
     * Références proposées dans les listes (non masquées), dans l'ordre de l'arborescence.
     *
     * @param  Builder<PrepItem>  $query
     */
    public function scopeVisible(Builder $query): void
    {
        $query->where('hidden', false);
    }

    /**
     * Références hors Conso : celles-ci se gèrent uniquement dans la page admin Conso.
     *
     * @param  Builder<PrepItem>  $query
     */
    public function scopeWithoutConso(Builder $query): void
    {
        $query->where(fn (Builder $inner) => $inner
            ->whereNull('cable_category')
            ->orWhere('cable_category', '!=', PrepCableCategory::Consumables->value));
    }

    /**
     * @param  Builder<PrepItem>  $query
     */
    public function scopeOrdered(Builder $query): void
    {
        $query->orderBy('family')->orderBy('category')->orderBy('kind')->orderBy('reference');
    }

    /**
     * Références à classer : sans famille (import du logiciel) ou sans catégorie / type.
     *
     * @param  Builder<PrepItem>  $query
     */
    public function scopeUnclassified(Builder $query): void
    {
        $query->where(fn (Builder $inner) => $inner->whereNull('family')->orWhereNull('category')->orWhereNull('kind'));
    }

    /**
     * Recherche par mots dans le code article et la désignation ("xlr 10", "dmx 5").
     *
     * @param  Builder<PrepItem>  $query
     */
    public function scopeSearch(Builder $query, string $terms): void
    {
        foreach (preg_split('/\s+/', trim($terms), -1, PREG_SPLIT_NO_EMPTY) as $word) {
            $like = '%'.$word.'%';
            $query->where(fn (Builder $inner) => $inner->where('reference', 'like', $like)->orWhere('name', 'like', $like));
        }
    }

    /**
     * Données exposées à l'éditeur (JS).
     *
     * @return array{id: int, reference: string, name: string, family: ?string, category: ?string, kind: ?string, unavailable: bool, cable: ?array{category: string, section: ?string, row: ?string, length: ?float}}
     */
    public function toEditorArray(): array
    {
        return [
            ...$this->only(['id', 'reference', 'name', 'family', 'category', 'kind']),
            'unavailable' => $this->unavailable,
            'cable' => $this->cable_category ? [
                'category' => $this->cable_category->value,
                'section' => $this->cable_section,
                'row' => $this->cable_row,
                'length' => $this->cable_length_m,
            ] : null,
        ];
    }
}
