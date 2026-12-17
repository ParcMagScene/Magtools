<?php

namespace App\Http\Controllers;

use App\Models\GelFilter;
use App\Models\GelFormat;
use App\Models\PrepList;
use App\Models\PrepListGel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Gélatines d'une liste : ajout, modification (format, quantité, commentaire) et retrait.
 * Chaque action est enregistrée séparément, comme pour les lignes de la liste.
 */
class PrepListGelController extends Controller
{
    public function store(Request $request, PrepList $prepList): JsonResponse
    {
        $validated = $request->validate([
            'gel_filter_id' => ['required', 'integer', 'exists:gel_filters,id'],
            'gel_format_id' => ['required', 'integer', 'exists:gel_formats,id'],
            'format_note' => ['nullable', 'string', 'max:120'],
            'quantity' => ['required', 'integer', 'min:1', 'max:999'],
            'comment' => ['nullable', 'string', 'max:120'],
        ]);

        $filter = GelFilter::findOrFail($validated['gel_filter_id']);
        $format = GelFormat::findOrFail($validated['gel_format_id']);

        $gel = $prepList->gels()->create([
            'gel_filter_id' => $filter->id,
            'gel_format_id' => $format->id,
            'manufacturer' => $filter->manufacturer,
            'range' => $filter->range,
            'code' => $filter->code,
            'name' => $filter->name,
            'hex' => $filter->hex,
            'format_label' => $format->label,
            'format_size' => $format->size,
            'format_note' => $validated['format_note'] ?? null,
            'quantity' => $validated['quantity'],
            'comment' => $validated['comment'] ?? null,
        ]);
        $prepList->bumpRevision();

        return response()->json([
            'gel' => $gel->load('format')->toEditorArray(),
            'revision' => $prepList->revision,
        ], 201);
    }

    public function update(Request $request, PrepList $prepList, PrepListGel $gel): JsonResponse
    {
        $validated = $request->validate([
            'gel_format_id' => ['sometimes', 'required', 'integer', 'exists:gel_formats,id'],
            'format_note' => ['sometimes', 'nullable', 'string', 'max:120'],
            'quantity' => ['sometimes', 'required', 'integer', 'min:1', 'max:999'],
            'comment' => ['sometimes', 'nullable', 'string', 'max:120'],
        ]);

        if (isset($validated['gel_format_id'])) {
            $format = GelFormat::findOrFail($validated['gel_format_id']);
            $validated['format_label'] = $format->label;
            $validated['format_size'] = $format->size;
        }

        $gel->update($validated);
        $prepList->bumpRevision();

        return response()->json([
            'gel' => $gel->load('format')->toEditorArray(),
            'revision' => $prepList->revision,
        ]);
    }

    public function destroy(PrepList $prepList, PrepListGel $gel): JsonResponse
    {
        $gel->delete();
        $prepList->bumpRevision();

        return response()->json(['revision' => $prepList->revision]);
    }
}
