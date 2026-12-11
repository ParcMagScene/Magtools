<?php

namespace App\Http\Controllers\Admin;

use App\Enums\DmxFixtureSource;
use App\Enums\DmxFixtureStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\DmxFixtureRequest;
use App\Models\DmxFixture;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\View\View;

/**
 * Bibliothèque du patch DMX : validation des machines proposées et gestion de la base.
 */
class DmxFixtureController extends Controller
{
    public function index(Request $request): View
    {
        $search = (string) $request->input('q', '');

        $pending = DmxFixture::where('status', DmxFixtureStatus::Pending)->with('modes')->latest()->get();

        return view('admin.dmx-fixtures.index', [
            'pending' => $pending,
            'powerSuggestions' => DmxFixture::approved()->whereNotNull('suggested_power_w')->orderBy('manufacturer')->orderBy('model')->get(),
            'duplicates' => $pending->mapWithKeys(fn (DmxFixture $fixture): array => [$fixture->id => $this->possibleDuplicates($fixture)]),
            'library' => DmxFixture::approved()
                ->search($search)
                ->withCount('modes')
                ->orderBy('manufacturer')
                ->orderBy('model')
                ->paginate(50)
                ->withQueryString(),
            'search' => $search,
        ]);
    }

    public function create(): View
    {
        return view('admin.dmx-fixtures.create', [
            'fixture' => new DmxFixture,
            'modes' => [['name' => 'Standard', 'channels' => '']],
        ]);
    }

    /**
     * Ajout direct par l'admin : disponible tout de suite pour tout le monde.
     */
    public function store(DmxFixtureRequest $request): RedirectResponse
    {
        $fixture = DmxFixture::create([
            'manufacturer' => trim($request->validated('manufacturer')),
            'model' => trim($request->validated('model')),
            'power_w' => $request->powerW(),
            'source' => DmxFixtureSource::Admin,
            'status' => DmxFixtureStatus::Approved,
            'edited_by_admin' => true,
        ]);
        $fixture->replaceModes($request->modes());

        return redirect()->route('admin.dmx-fixtures.index')
            ->with('status', __(':fixture ajoutée à la bibliothèque.', ['fixture' => "{$fixture->manufacturer} {$fixture->model}"]));
    }

    public function edit(DmxFixture $dmxFixture): View
    {
        return view('admin.dmx-fixtures.edit', [
            'fixture' => $dmxFixture,
            'modes' => $dmxFixture->modes->map(fn ($mode): array => ['name' => $mode->name, 'channels' => $mode->channels])->all(),
        ]);
    }

    /**
     * Correction d'une machine (proposée ou de la base). Une machine corrigée n'est plus
     * écrasée par les mises à jour d'Open Fixture Library.
     */
    public function update(DmxFixtureRequest $request, DmxFixture $dmxFixture): RedirectResponse
    {
        $dmxFixture->update([
            'manufacturer' => trim($request->validated('manufacturer')),
            'model' => trim($request->validated('model')),
            'power_w' => $request->powerW(),
            'suggested_power_w' => $request->powerW() === null ? $dmxFixture->suggested_power_w : null,
            'edited_by_admin' => true,
        ]);
        $dmxFixture->replaceModes($request->modes());

        if ($request->boolean('approve')) {
            $dmxFixture->update(['status' => DmxFixtureStatus::Approved]);
        }

        return redirect()->route('admin.dmx-fixtures.index')
            ->with('status', __(':fixture enregistrée.', ['fixture' => "{$dmxFixture->manufacturer} {$dmxFixture->model}"]));
    }

    public function approve(DmxFixture $dmxFixture): RedirectResponse
    {
        $dmxFixture->update(['status' => DmxFixtureStatus::Approved]);

        return redirect()->route('admin.dmx-fixtures.index')
            ->with('status', __(':fixture est maintenant disponible pour tout le monde.', ['fixture' => "{$dmxFixture->manufacturer} {$dmxFixture->model}"]));
    }

    /**
     * Valide la conso proposée depuis la page Bloc.
     */
    public function approvePower(DmxFixture $dmxFixture): RedirectResponse
    {
        $dmxFixture->update(['power_w' => $dmxFixture->suggested_power_w ?? $dmxFixture->power_w, 'suggested_power_w' => null]);

        return redirect()->route('admin.dmx-fixtures.index')
            ->with('status', __('Conso de :fixture enregistrée : :power W.', ['fixture' => "{$dmxFixture->manufacturer} {$dmxFixture->model}", 'power' => $dmxFixture->power_w]));
    }

    public function rejectPower(DmxFixture $dmxFixture): RedirectResponse
    {
        $dmxFixture->update(['suggested_power_w' => null]);

        return redirect()->route('admin.dmx-fixtures.index')
            ->with('status', __('Conso proposée pour :fixture refusée.', ['fixture' => "{$dmxFixture->manufacturer} {$dmxFixture->model}"]));
    }

    /**
     * Supprime une machine de la base, ou refuse une proposition.
     */
    public function destroy(DmxFixture $dmxFixture): RedirectResponse
    {
        $label = "{$dmxFixture->manufacturer} {$dmxFixture->model}";
        $wasPending = $dmxFixture->status === DmxFixtureStatus::Pending;
        $dmxFixture->delete();

        return redirect()->route('admin.dmx-fixtures.index')
            ->with('status', $wasPending ? __('Proposition « :fixture » refusée.', ['fixture' => $label]) : __(':fixture supprimée.', ['fixture' => $label]));
    }

    /**
     * Machines déjà validées qui ressemblent à la proposition (même marque, modèle proche).
     *
     * @return Collection<int, DmxFixture>
     */
    private function possibleDuplicates(DmxFixture $fixture)
    {
        $firstWord = strtok($fixture->model, ' -') ?: $fixture->model;

        return DmxFixture::approved()
            ->where(fn ($query) => $query
                ->where('match_key', $fixture->match_key)
                ->orWhere(fn ($query) => $query->where('manufacturer', 'like', $fixture->manufacturer)->where('model', 'like', '%'.$firstWord.'%')))
            ->limit(3)
            ->get();
    }
}
