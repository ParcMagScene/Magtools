<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Fixture;
use App\Models\FixtureFile;
use Illuminate\Http\RedirectResponse;

class FixtureFileController extends Controller
{
    public function destroy(Fixture $fixture, FixtureFile $file): RedirectResponse
    {
        abort_unless($file->fixture_id === $fixture->id, 404);

        $file->delete();

        return redirect()->route('admin.fixtures.edit', ['fixture' => $fixture])->with('status', __('Fichier supprimé.'));
    }
}
