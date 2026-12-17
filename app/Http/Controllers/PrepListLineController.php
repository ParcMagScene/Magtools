<?php

namespace App\Http\Controllers;

use App\Enums\PrepLineType;
use App\Models\PrepItem;
use App\Models\PrepList;
use App\Models\PrepListLine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Lignes d'une liste. Chaque action est enregistrée séparément : deux personnes qui
 * modifient des lignes différentes ne s'écrasent pas.
 */
class PrepListLineController extends Controller
{
    /**
     * Ajoute une référence de la base (prep_item_id) ou une ligne libre (reference + name).
     */
    public function store(Request $request, PrepList $prepList): JsonResponse
    {
        $validated = $request->validate([
            'prep_item_id' => ['nullable', 'integer', 'exists:prep_items,id'],
            'reference' => ['nullable', 'string', 'max:60'],
            'name' => ['required_without:prep_item_id', 'nullable', 'string', 'max:255'],
            'line_type' => ['nullable', Rule::enum(PrepLineType::class)],
            'quantity' => ['required', 'integer', 'min:1', 'max:999'],
            'comment' => ['nullable', 'string', 'max:120'],
        ]);

        $item = isset($validated['prep_item_id']) ? PrepItem::find($validated['prep_item_id']) : null;

        $line = $prepList->lines()->create([
            'prep_item_id' => $item?->id,
            'reference' => $item ? $item->reference : ($validated['reference'] ?? null),
            'name' => $item ? $item->name : $validated['name'],
            'family' => $item?->family,
            'line_type' => $validated['line_type'] ?? ($item ? PrepLineType::Rental : PrepLineType::Free),
            'quantity' => $validated['quantity'],
            'comment' => $validated['comment'] ?? null,
        ]);
        $prepList->bumpRevision();

        return response()->json([
            'line' => $line->load('item')->toEditorArray(),
            'revision' => $prepList->revision,
        ], 201);
    }

    public function update(Request $request, PrepList $prepList, PrepListLine $line): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'quantity' => ['sometimes', 'required', 'integer', 'min:1', 'max:999'],
            'line_type' => ['sometimes', 'required', Rule::enum(PrepLineType::class)],
            'comment' => ['sometimes', 'nullable', 'string', 'max:120'],
        ]);

        // La désignation d'une référence de la base vient de l'admin, pas de la liste.
        if ($line->prep_item_id !== null) {
            unset($validated['name']);
        }

        $line->update($validated);
        $prepList->bumpRevision();

        return response()->json([
            'line' => $line->load('item')->toEditorArray(),
            'revision' => $prepList->revision,
        ]);
    }

    public function destroy(PrepList $prepList, PrepListLine $line): JsonResponse
    {
        $line->delete();
        $prepList->bumpRevision();

        return response()->json(['revision' => $prepList->revision]);
    }

    /**
     * Vide la liste (bouton « Vider »).
     */
    public function clear(PrepList $prepList): JsonResponse
    {
        $prepList->lines()->delete();
        $prepList->gels()->delete();
        $prepList->bumpRevision();

        return response()->json(['revision' => $prepList->revision]);
    }
}
