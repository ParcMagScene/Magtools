<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Référence d'un nuancier de gélatines (LEE, Rosco Roscolux, Rosco e-colour+).
 */
class GelFilter extends Model
{
    protected $fillable = [
        'manufacturer', 'range', 'code', 'name', 'hex', 'hue', 'chroma', 'transmission',
        'description', 'source_formats', 'active',
    ];

    protected function casts(): array
    {
        return [
            'hue' => 'integer',
            'chroma' => 'integer',
            'transmission' => 'integer',
            'source_formats' => 'array',
            'active' => 'boolean',
        ];
    }

    /**
     * @param  Builder<GelFilter>  $query
     */
    public function scopeActive(Builder $query): void
    {
        $query->where('active', true);
    }

    /**
     * Données exposées à l'éditeur des listes (JS).
     *
     * @return array<string, mixed>
     */
    public function toEditorArray(): array
    {
        return [
            'id' => $this->id,
            'manufacturer' => $this->manufacturer,
            'range' => $this->range,
            'code' => $this->code,
            'name' => $this->name,
            'hex' => $this->hex,
            'hue' => $this->hue,
            'chroma' => $this->chroma,
            'transmission' => $this->transmission,
            'description' => $this->description,
        ];
    }
}
