<?php

namespace App\Http\Requests;

use App\Enums\PrepCableCategory;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Ajout / modification d'une référence de la base matériel des listes (admin).
 */
class PrepItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'reference' => ['required', 'string', 'max:60', Rule::unique('prep_items', 'reference')->ignore($this->route('prep_item'))],
            'name' => ['required', 'string', 'max:255'],
            'family' => ['nullable', 'string', 'max:120'],
            'category' => ['nullable', 'string', 'max:120'],
            'kind' => ['nullable', 'string', 'max:120'],
            'hidden' => ['boolean'],
            'unavailable' => ['boolean'],
            'cable_category' => ['nullable', Rule::enum(PrepCableCategory::class)->except([PrepCableCategory::Other, PrepCableCategory::Consumables])],
            'cable_section' => ['nullable', 'string', 'max:120'],
            'cable_row' => ['nullable', 'required_with:cable_category', 'string', 'max:160'],
            'cable_length_m' => ['nullable', 'numeric', 'min:0.1', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'reference' => 'référence',
            'name' => 'désignation',
            'family' => 'famille',
            'category' => 'catégorie',
            'kind' => 'type',
            'cable_category' => 'onglet câbles',
            'cable_section' => 'section',
            'cable_row' => 'ligne du tableau',
            'cable_length_m' => 'longueur',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function itemData(): array
    {
        return [
            ...$this->safe()->only(['reference', 'name', 'family', 'category', 'kind']),
            'hidden' => $this->boolean('hidden'),
            'unavailable' => $this->boolean('unavailable'),
            ...$this->cableData(),
        ];
    }

    /**
     * Rangement dans le tableau des câbles, vérifié par l'admin (le rangement automatique ne
     * le modifiera plus). Sans onglet, la référence n'apparaît pas dans les tableaux.
     *
     * @return array{cable_category: ?string, cable_section: ?string, cable_row: ?string, cable_length_m: ?float, cable_checked: bool}
     */
    public function cableData(): array
    {
        $category = $this->validated('cable_category');

        return [
            'cable_category' => $category ?: null,
            'cable_section' => $category ? ($this->validated('cable_section') ?: null) : null,
            'cable_row' => $category ? $this->validated('cable_row') : null,
            'cable_length_m' => $category && $this->filled('cable_length_m') ? (float) $this->validated('cable_length_m') : null,
            'cable_checked' => true,
        ];
    }
}
