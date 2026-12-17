<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Gélatine d'une liste : une couleur du nuancier dans un format donné, avec quantité et
 * commentaire. Les informations de la couleur et du format sont copiées à l'ajout.
 */
class PrepListGel extends Model
{
    protected $fillable = [
        'prep_list_id', 'gel_filter_id', 'gel_format_id', 'manufacturer', 'range', 'code', 'name',
        'hex', 'format_label', 'format_size', 'format_note', 'quantity', 'comment', 'position',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'position' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<PrepList, $this>
     */
    public function prepList(): BelongsTo
    {
        return $this->belongsTo(PrepList::class);
    }

    /**
     * @return BelongsTo<GelFilter, $this>
     */
    public function filter(): BelongsTo
    {
        return $this->belongsTo(GelFilter::class, 'gel_filter_id');
    }

    /**
     * @return BelongsTo<GelFormat, $this>
     */
    public function format(): BelongsTo
    {
        return $this->belongsTo(GelFormat::class, 'gel_format_id');
    }

    /**
     * @return array<string, mixed>
     */
    public function toEditorArray(): array
    {
        return [
            'id' => $this->id,
            'filterId' => $this->gel_filter_id,
            'formatId' => $this->gel_format_id,
            'manufacturer' => $this->manufacturer,
            'range' => $this->range,
            'code' => $this->code,
            'name' => $this->name,
            'hex' => $this->hex,
            'formatLabel' => $this->format?->label ?? $this->format_label,
            'formatSize' => $this->format?->size ?? $this->format_size,
            'formatNote' => $this->format_note,
            'quantity' => $this->quantity,
            'comment' => $this->comment,
        ];
    }
}
