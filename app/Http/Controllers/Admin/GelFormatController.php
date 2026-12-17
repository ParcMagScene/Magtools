<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GelFormat;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

/**
 * Administration des formats de gélatine (rouleau, feuille, formats projecteurs).
 */
class GelFormatController extends Controller
{
    public function index(): View
    {
        return view('admin.gel-formats.index', [
            'formats' => GelFormat::ordered()->get(),
            'kinds' => ['roll' => 'Rouleau', 'sheet' => 'Feuille', 'projector' => 'Projecteur'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->rules());
        $validated['sort_order'] = $validated['sort_order'] ?? 0;
        $validated['active'] = $request->boolean('active');

        GelFormat::create($validated);

        return redirect()->route('admin.gel-formats.index')->with('status', __('Format ajouté.'));
    }

    public function update(Request $request, GelFormat $gelFormat): RedirectResponse
    {
        $validated = $request->validate($this->rules($gelFormat));
        $validated['sort_order'] = $validated['sort_order'] ?? 0;
        $validated['active'] = $request->boolean('active');

        $gelFormat->update($validated);

        return redirect()->route('admin.gel-formats.index')->with('status', __('Format enregistré.'));
    }

    public function destroy(GelFormat $gelFormat): RedirectResponse
    {
        $gelFormat->delete();

        return redirect()->route('admin.gel-formats.index')->with('status', __('Format supprimé.'));
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(?GelFormat $format = null): array
    {
        return [
            'code' => ['required', 'string', 'max:40', Rule::unique('gel_formats', 'code')->ignore($format?->id)],
            'label' => ['required', 'string', 'max:80'],
            'kind' => ['required', Rule::in(['roll', 'sheet', 'projector'])],
            'size' => ['nullable', 'string', 'max:80'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
        ];
    }
}
