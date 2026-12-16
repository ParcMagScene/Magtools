<?php

namespace App\Http\Controllers;

use App\Models\PrepFolder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Dossiers partagés de « Mes listes ».
 */
class PrepFolderController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'folder_name' => ['required', 'string', 'max:80', 'unique:prep_folders,name'],
        ], attributes: ['folder_name' => 'nom du dossier']);

        $folder = PrepFolder::create(['name' => $validated['folder_name']]);

        return redirect()->route('prep-lists.index', ['dossier' => $folder->id])
            ->with('status', __('Dossier « :name » créé.', ['name' => $folder->name]));
    }

    public function update(Request $request, PrepFolder $prepFolder): RedirectResponse
    {
        $validated = $request->validate([
            'folder_name' => ['required', 'string', 'max:80', Rule::unique('prep_folders', 'name')->ignore($prepFolder)],
        ], attributes: ['folder_name' => 'nom du dossier']);

        $prepFolder->update(['name' => $validated['folder_name']]);

        return redirect()->route('prep-lists.index', ['dossier' => $prepFolder->id])->with('status', __('Dossier renommé en « :name ».', ['name' => $prepFolder->name]));
    }

    /**
     * Supprime le dossier ; ses listes ne sont pas supprimées, elles passent « sans dossier ».
     */
    public function destroy(PrepFolder $prepFolder): RedirectResponse
    {
        $name = $prepFolder->name;
        $prepFolder->delete();

        return redirect()->route('prep-lists.index')
            ->with('status', __('Dossier « :name » supprimé. Ses listes sont maintenant sans dossier.', ['name' => $name]));
    }
}
