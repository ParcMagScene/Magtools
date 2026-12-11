<?php

namespace App\Http\Controllers\Admin;

use App\Enums\RackDeviceCategory;
use App\Http\Controllers\Controller;
use App\Models\RackDevice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class RackDeviceController extends Controller
{
    public function index(): View
    {
        return view('admin.rack-devices.index', [
            'devices' => RackDevice::orderBy('category')->orderBy('brand')->orderBy('model')->get(),
        ]);
    }

    public function create(): View
    {
        return view('admin.rack-devices.create', [
            'device' => new RackDevice(['rack_units' => 1, 'available' => true, 'color' => RackDeviceCategory::Wireless->defaultColor()]),
            'categories' => RackDeviceCategory::cases(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        RackDevice::create($this->validated($request));

        return redirect()->route('admin.rack-devices.index')
            ->with('status', __('Appareil créé.'));
    }

    public function edit(RackDevice $rackDevice): View
    {
        return view('admin.rack-devices.edit', [
            'device' => $rackDevice,
            'categories' => RackDeviceCategory::cases(),
        ]);
    }

    public function update(Request $request, RackDevice $rackDevice): RedirectResponse
    {
        $rackDevice->update($this->validated($request, $rackDevice));

        return redirect()->route('admin.rack-devices.index')
            ->with('status', __('Appareil mis à jour.'));
    }

    public function destroy(Request $request, RackDevice $rackDevice): RedirectResponse|JsonResponse
    {
        $rackDevice->delete();

        // Suppression depuis la liste : la ligne disparaît sans recharger la page.
        if ($request->expectsJson()) {
            return response()->json(['deleted' => true]);
        }

        return redirect()->route('admin.rack-devices.index')
            ->with('status', __('Appareil supprimé.'));
    }

    /**
     * Bascule Disponible / Indisponible depuis la liste, sans passer par le formulaire.
     */
    public function toggleAvailability(Request $request, RackDevice $rackDevice): RedirectResponse|JsonResponse
    {
        $rackDevice->update(['available' => ! $rackDevice->available]);

        if ($request->expectsJson()) {
            return response()->json(['on' => $rackDevice->available]);
        }

        return redirect()->route('admin.rack-devices.index')
            ->with('status', $rackDevice->available
                ? __(':device est maintenant disponible.', ['device' => "{$rackDevice->brand} {$rackDevice->model}"])
                : __(':device est maintenant indisponible.', ['device' => "{$rackDevice->brand} {$rackDevice->model}"]));
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?RackDevice $rackDevice = null): array
    {
        $validated = $request->validate([
            'category' => ['required', Rule::enum(RackDeviceCategory::class)],
            'brand' => ['required', 'string', 'max:100'],
            'model' => [
                'required', 'string', 'max:100',
                Rule::unique('rack_devices')->where('brand', $request->input('brand'))->ignore($rackDevice),
            ],
            'description' => ['nullable', 'string', 'max:255'],
            'rack_units' => ['required', 'integer', 'min:1', 'max:20'],
            'half_width' => ['boolean'],
            'channels' => ['nullable', 'integer', 'min:1', 'max:64'],
            'depth_mm' => ['nullable', 'integer', 'min:1', 'max:2000'],
            'weight_kg' => ['nullable', 'numeric', 'min:0', 'max:999'],
            'power_w' => ['nullable', 'integer', 'min:0', 'max:20000'],
            'color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'available' => ['boolean'],
        ]);

        // Un appareil demi-largeur ne fait qu'1U : c'est ce que gère le placement gauche/droite du Rack Builder.
        $validated['half_width'] = $request->boolean('half_width') && (int) $validated['rack_units'] === 1;
        $validated['available'] = $request->boolean('available');

        return $validated;
    }
}
