<?php

namespace App\Models;

use App\Enums\PrepCableCategory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Type de consommable (gaffer, piles, colles…) : les références Conso sont rangées dessous.
 */
class PrepConsoType extends Model
{
    protected $fillable = ['name', 'sort_order'];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
        ];
    }

    /**
     * Références de la base rangées dans ce type (onglet Conso).
     *
     * @return HasMany<PrepItem, $this>
     */
    public function references(): HasMany
    {
        return $this->hasMany(PrepItem::class, 'cable_section', 'name')
            ->where('cable_category', PrepCableCategory::Consumables->value);
    }

    /**
     * @param  Builder<PrepConsoType>  $query
     */
    public function scopeOrdered(Builder $query): void
    {
        $query->orderBy('sort_order')->orderBy('name');
    }
}
