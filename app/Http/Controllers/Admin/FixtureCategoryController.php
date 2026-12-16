<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\FixtureCategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class FixtureCategoryController extends Controller
{
    public function index(): View
    {
        return view('admin.fixture-categories.index', [
            'categories' => FixtureCategory::withCount('fixtures')->orderBy('name')->get(),
        ]);
    }

    public function create(): View
    {
        return view('admin.fixture-categories.create');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:fixture_categories,name'],
        ]);

        FixtureCategory::create($validated);

        return redirect()->route('admin.fixture-categories.index')
            ->with('status', __('Catégorie créée.'));
    }

    public function edit(FixtureCategory $fixtureCategory): View
    {
        return view('admin.fixture-categories.edit', [
            'category' => $fixtureCategory,
        ]);
    }

    public function update(Request $request, FixtureCategory $fixtureCategory): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:fixture_categories,name,'.$fixtureCategory->id],
        ]);

        $fixtureCategory->update($validated);

        return redirect()->route('admin.fixture-categories.index')
            ->with('status', __('Catégorie mise à jour.'));
    }

    public function destroy(FixtureCategory $fixtureCategory): RedirectResponse
    {
        if ($fixtureCategory->fixtures()->exists()) {
            return redirect()->route('admin.fixture-categories.index')->with('error', __('Impossible de supprimer cette catégorie : des fixtures y sont encore associées.'));
        }

        $fixtureCategory->delete();

        return redirect()->route('admin.fixture-categories.index')
            ->with('status', __('Catégorie supprimée.'));
    }
}
