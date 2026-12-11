<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Machine du patch DMX (marque, modèle, modes) : même validation pour une proposition
 * envoyée depuis la page Patch et pour la saisie / correction dans l'admin.
 */
class DmxFixtureRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'manufacturer' => ['required', 'string', 'max:100'],
            'model' => ['required', 'string', 'max:120'],
            'modes' => ['required', 'array', 'min:1', 'max:30'],
            'modes.*.name' => ['required', 'string', 'max:120'],
            'modes.*.channels' => ['required', 'integer', 'min:1', 'max:512'],
            'power_w' => ['nullable', 'integer', 'min:1', 'max:20000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'manufacturer' => 'marque',
            'model' => 'modèle',
            'modes' => 'modes',
            'modes.*.name' => 'nom du mode',
            'modes.*.channels' => 'nombre de canaux',
            'power_w' => 'consommation',
        ];
    }

    /** Consommation en watts, ou null si elle n'est pas connue. */
    public function powerW(): ?int
    {
        return $this->filled('power_w') ? (int) $this->validated('power_w') : null;
    }

    /**
     * @return list<array{name: string, channels: int}>
     */
    public function modes(): array
    {
        return array_map(
            fn (array $mode): array => ['name' => trim($mode['name']), 'channels' => (int) $mode['channels']],
            array_values($this->validated('modes')),
        );
    }
}
