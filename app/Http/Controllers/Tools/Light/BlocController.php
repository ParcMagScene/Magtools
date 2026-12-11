<?php

namespace App\Http\Controllers\Tools\Light;

use App\Http\Controllers\Controller;
use App\Models\DmxFixture;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

/**
 * Bloc : patch d'un spectacle et plan électrique (blocs, prises PC16, phases).
 * Les spectacles restent dans le navigateur ; les machines viennent de la bibliothèque
 * du Patch DMX, avec leur consommation.
 */
class BlocController extends Controller
{
    public function index(): View
    {
        return view('tools.light.bloc.index', [
            'fixtureCount' => DmxFixture::approved()->count(),
        ]);
    }

    /**
     * Données à jour (modes, conso) des machines d'un spectacle, à l'ouverture de la page.
     */
    public function machines(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'max:200'],
            'ids.*' => ['integer'],
        ]);

        $fixtures = DmxFixture::approved()->whereIn('id', $validated['ids'])->with('modes')->get();

        return response()->json([
            'fixtures' => $fixtures->map(fn (DmxFixture $fixture): array => $fixture->toPatchArray())->values(),
        ]);
    }

    /**
     * Conso saisie sur la page pour une machine de la bibliothèque qui n'en a pas :
     * elle part en « conso proposée », à valider dans l'admin.
     */
    public function suggestPower(Request $request, DmxFixture $dmxFixture): JsonResponse
    {
        $validated = $request->validate([
            'power_w' => ['required', 'integer', 'min:1', 'max:20000'],
        ]);

        if ($dmxFixture->power_w === null) {
            $dmxFixture->update(['suggested_power_w' => $validated['power_w']]);
        }

        return response()->json(['suggested' => $dmxFixture->power_w === null], 202);
    }
}
