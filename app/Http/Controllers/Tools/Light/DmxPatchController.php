<?php

namespace App\Http\Controllers\Tools\Light;

use App\Enums\DmxFixtureSource;
use App\Enums\DmxFixtureStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\DmxFixtureRequest;
use App\Models\DmxFixture;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class DmxPatchController extends Controller
{
    public function index(): View
    {
        return view('tools.light.dmx-patch.index', [
            'fixtureCount' => DmxFixture::approved()->count(),
        ]);
    }

    /**
     * Recherche dans la bibliothèque commune (machines validées uniquement).
     */
    public function search(Request $request): JsonResponse
    {
        $request->validate(['q' => ['nullable', 'string', 'max:100']]);

        $fixtures = DmxFixture::approved()
            ->search((string) $request->input('q', ''))
            ->with('modes')
            ->orderBy('manufacturer')
            ->orderBy('model')
            ->limit(30)
            ->get();

        return response()->json([
            'fixtures' => $fixtures->map(fn (DmxFixture $fixture): array => $fixture->toPatchArray())->values(),
        ]);
    }

    /**
     * Machine manquante proposée par un utilisateur : elle reste dans son navigateur et part
     * en attente de validation dans l'admin.
     */
    public function propose(DmxFixtureRequest $request): JsonResponse
    {
        $fixture = DmxFixture::create([
            'manufacturer' => trim($request->validated('manufacturer')),
            'model' => trim($request->validated('model')),
            'power_w' => $request->powerW(),
            'source' => DmxFixtureSource::Proposal,
            'status' => DmxFixtureStatus::Pending,
        ]);

        $fixture->replaceModes($request->modes());

        return response()->json(['id' => $fixture->id], 201);
    }
}
