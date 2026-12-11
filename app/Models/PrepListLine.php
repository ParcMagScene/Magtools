<?php

namespace App\Models;

use App\Enums\PrepLineType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Ligne d'une liste : une référence de la base (ou une ligne libre), son type et sa quantité.
 * Le code, la désignation et la famille sont copiés à l'ajout : la ligne reste lisible et
 * exportable si la référence est supprimée de la base par la suite.
 */
class PrepListLine extends Model
{
    protected $fillable = ['prep_list_id', 'prep_item_id', 'reference', 'name', 'family', 'line_type', 'quantity', 'comment'];

    protected function casts(): array
    {
        return [
            'line_type' => PrepLineType::class,
            'quantity' => 'integer',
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
     * @return BelongsTo<PrepItem, $this>
     */
    public function item(): BelongsTo
    {
        return $this->belongsTo(PrepItem::class, 'prep_item_id');
    }

    /**
     * Les lignes de la base suivent les corrections faites dans l'admin (code, désignation, famille).
     *
     * @return array{id: int, itemId: ?int, reference: ?string, name: string, family: ?string, lineType: int, quantity: int, comment: ?string}
     */
    public function toEditorArray(): array
    {
        return [
            'id' => $this->id,
            'itemId' => $this->prep_item_id,
            'reference' => $this->item?->reference ?? $this->reference,
            'name' => $this->item?->name ?? $this->name,
            'family' => $this->item ? $this->item->family : $this->family,
            'lineType' => $this->line_type->value,
            'quantity' => $this->quantity,
            'comment' => $this->comment,
        ];
    }
}
