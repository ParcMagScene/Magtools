<?php

namespace App\Http\Controllers\Admin;

use App\Enums\PrepCableCategory;
use App\Http\Controllers\Controller;
use App\Models\PrepConsoType;
use App\Models\PrepItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

/**
 * Administration de l'onglet Conso : types de consommables et références rangées dedans.
 * Les références sont des PrepItem de l'onglet Conso (sans longueur), pour réutiliser les
 * lignes de liste, la synchronisation et le PDF.
 */
class ConsoController extends Controller
{
    public function index(): View
    {
        $types = PrepConsoType::withCount('references')->ordered()->get();
        $typeOrder = $types->pluck('name')->flip();
        $references = PrepItem::query()
            ->where('cable_category', PrepCableCategory::Consumables->value)
            ->get()
            ->sortBy(fn (PrepItem $item): string => sprintf(
                '%05d|%s',
                $typeOrder[$item->cable_section] ?? 99999,
                mb_strtolower($item->cable_row ?? $item->name),
            ))
            ->values();

        return view('admin.conso.index', [
            'types' => $types,
            'references' => $references,
        ]);
    }

    public function storeType(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->typeRules(), attributes: $this->typeAttributes());
        PrepConsoType::create($this->typeData($validated));

        return redirect()->route('admin.conso.index')->with('status', __('Type ajouté.'));
    }

    public function updateType(Request $request, PrepConsoType $type): RedirectResponse
    {
        $validated = $request->validate($this->typeRules($type), attributes: $this->typeAttributes());
        $oldName = $type->name;
        $type->update($this->typeData($validated));

        if ($oldName !== $type->name) {
            PrepItem::query()
                ->where('cable_category', PrepCableCategory::Consumables->value)
                ->where('cable_section', $oldName)
                ->update(['cable_section' => $type->name, 'category' => $type->name]);
        }

        return redirect()->route('admin.conso.index')->with('status', __('Type enregistré.'));
    }

    public function destroyType(PrepConsoType $type): RedirectResponse
    {
        if ($type->references()->exists()) {
            return redirect()->route('admin.conso.index')->withErrors([
                'type' => __('Ce type contient encore des références : change-les de type ou supprime-les avant de le supprimer.'),
            ]);
        }

        $type->delete();

        return redirect()->route('admin.conso.index')->with('status', __('Type supprimé.'));
    }

    public function storeReference(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->referenceRules(), attributes: $this->referenceAttributes());
        $type = PrepConsoType::findOrFail($validated['prep_conso_type_id']);
        $reference = trim((string) ($validated['reference'] ?? ''));
        if ($reference === '') {
            $reference = $this->nextReference();
        }

        PrepItem::create($this->referenceData($type, $reference, $validated['name'], $request->boolean('visible')));

        return redirect()->route('admin.conso.index')->with('status', __('Référence ajoutée.'));
    }

    public function updateReference(Request $request, PrepItem $item): RedirectResponse
    {
        $this->ensureConso($item);
        $validated = $request->validate($this->referenceRules($item), attributes: $this->referenceAttributes());
        $type = PrepConsoType::findOrFail($validated['prep_conso_type_id']);
        $reference = trim((string) ($validated['reference'] ?? '')) ?: $item->reference;

        $item->update($this->referenceData($type, $reference, $validated['name'], $request->boolean('visible')));

        return redirect()->route('admin.conso.index')->with('status', __('Référence enregistrée.'));
    }

    public function destroyReference(PrepItem $item): RedirectResponse
    {
        $this->ensureConso($item);
        $item->delete();

        return redirect()->route('admin.conso.index')->with('status', __('Référence supprimée.'));
    }

    private function ensureConso(PrepItem $item): void
    {
        abort_unless($item->cable_category === PrepCableCategory::Consumables, 404);
    }

    /**
     * @return array<string, mixed>
     */
    private function typeRules(?PrepConsoType $type = null): array
    {
        return [
            'name' => ['required', 'string', 'max:80', Rule::unique('prep_conso_types', 'name')->ignore($type?->id)],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
        ];
    }

    /**
     * @return array<string, string>
     */
    private function typeAttributes(): array
    {
        return ['name' => 'nom du type', 'sort_order' => 'ordre'];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array{name: string, sort_order: int}
     */
    private function typeData(array $validated): array
    {
        return [
            'name' => $validated['name'],
            'sort_order' => $validated['sort_order'] ?? 0,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function referenceRules(?PrepItem $item = null): array
    {
        return [
            'prep_conso_type_id' => ['required', 'integer', 'exists:prep_conso_types,id'],
            'reference' => ['nullable', 'string', 'max:60', Rule::unique('prep_items', 'reference')->ignore($item?->id)],
            'name' => ['required', 'string', 'max:255'],
            'visible' => ['nullable', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    private function referenceAttributes(): array
    {
        return [
            'prep_conso_type_id' => 'type',
            'reference' => 'code',
            'name' => 'désignation',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function referenceData(PrepConsoType $type, string $reference, string $name, bool $visible): array
    {
        return [
            'reference' => $reference,
            'name' => $name,
            'family' => 'Conso',
            'category' => $type->name,
            'kind' => 'Consommable',
            'hidden' => ! $visible,
            'unavailable' => false,
            'cable_category' => PrepCableCategory::Consumables->value,
            'cable_section' => $type->name,
            'cable_row' => $name,
            'cable_length_m' => null,
            'cable_checked' => true,
        ];
    }

    private function nextReference(): string
    {
        $number = PrepItem::where('reference', 'like', 'CONSO-%')->count() + 1;
        do {
            $reference = sprintf('CONSO-%03d', $number++);
        } while (PrepItem::where('reference', $reference)->exists());

        return $reference;
    }
}
