<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Format de gélatine : rouleau, feuille ou format découpé pour un projecteur.
 */
class GelFormat extends Model
{
    protected $fillable = ['code', 'label', 'kind', 'size', 'sort_order', 'active'];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'active' => 'boolean',
        ];
    }

    /**
     * @param  Builder<GelFormat>  $query
     */
    public function scopeActive(Builder $query): void
    {
        $query->where('active', true);
    }

    /**
     * @param  Builder<GelFormat>  $query
     */
    public function scopeOrdered(Builder $query): void
    {
        $query->orderBy('sort_order')->orderBy('label');
    }

    /**
     * @return array{id: int, code: string, label: string, kind: string, size: ?string}
     */
    public function toEditorArray(): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'label' => $this->label,
            'kind' => $this->kind,
            'size' => $this->size,
        ];
    }
}
