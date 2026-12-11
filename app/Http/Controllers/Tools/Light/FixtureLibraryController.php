<?php

namespace App\Http\Controllers\Tools\Light;

use App\Http\Controllers\Controller;
use App\Models\Fixture;
use App\Models\FixtureCategory;
use App\Models\FixtureFile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\Response;

class FixtureLibraryController extends Controller
{
    public function index(Request $request): View
    {
        $selectedCategoryId = $request->integer('categorie') ?: null;

        return view('tools.light.fixture-library.index', [
            'categories' => FixtureCategory::with('fixtures')->orderBy('name')->get(),
            'selectedCategoryId' => $selectedCategoryId,
        ]);
    }

    public function show(Fixture $fixture): View
    {
        return view('tools.light.fixture-library.show', [
            'fixture' => $fixture->load('category', 'files'),
        ]);
    }

    public function download(Fixture $fixture, FixtureFile $file): Response
    {
        abort_unless($file->fixture_id === $fixture->id, 404);
        abort_unless(Storage::disk('public')->exists($file->file_path), 404);

        return Storage::disk('public')->download($file->file_path, $file->original_name);
    }
}
