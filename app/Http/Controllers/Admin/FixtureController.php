<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Fixture;
use App\Models\FixtureCategory;
use App\Models\FixtureFile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;

class FixtureController extends Controller
{
    public function index(): View
    {
        return view('admin.fixtures.index', [
            'fixtures' => Fixture::with('category')->orderBy('name')->get(),
        ]);
    }

    public function create(): View
    {
        return view('admin.fixtures.create', [
            'categories' => FixtureCategory::orderBy('name')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'fixture_category_id' => ['required', 'exists:fixture_categories,id'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'image', 'max:5120'],
            'files' => ['nullable', 'array'],
            'files.*' => ['file', 'max:51200'],
        ]);

        if ($request->hasFile('image')) {
            $validated['image'] = $request->file('image')->store('fixtures/images', 'public');
        }

        $fixture = Fixture::create([
            'fixture_category_id' => $validated['fixture_category_id'],
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'image' => $validated['image'] ?? null,
        ]);

        $this->storeUploadedFiles($fixture, $request);

        return redirect()->route('admin.fixtures.index')
            ->with('status', __('Fixture créée.'));
    }

    public function edit(Fixture $fixture): View
    {
        return view('admin.fixtures.edit', [
            'fixture' => $fixture->load('files'),
            'categories' => FixtureCategory::orderBy('name')->get(),
        ]);
    }

    public function update(Request $request, Fixture $fixture): RedirectResponse
    {
        $validated = $request->validate([
            'fixture_category_id' => ['required', 'exists:fixture_categories,id'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'image', 'max:5120'],
            'files' => ['nullable', 'array'],
            'files.*' => ['file', 'max:51200'],
        ]);

        if ($request->hasFile('image')) {
            if ($fixture->image) {
                Storage::disk('public')->delete($fixture->image);
            }

            $validated['image'] = $request->file('image')->store('fixtures/images', 'public');
        } else {
            unset($validated['image']);
        }

        $fixture->update([
            'fixture_category_id' => $validated['fixture_category_id'],
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            ...(array_key_exists('image', $validated) ? ['image' => $validated['image']] : []),
        ]);

        $this->storeUploadedFiles($fixture, $request);

        return redirect()->route('admin.fixtures.index')
            ->with('status', __('Fixture mise à jour.'));
    }

    public function destroy(Fixture $fixture): RedirectResponse
    {
        $fixture->delete();

        return redirect()->route('admin.fixtures.index')
            ->with('status', __('Fixture supprimée.'));
    }

    private function storeUploadedFiles(Fixture $fixture, Request $request): void
    {
        foreach ($request->file('files', []) as $uploadedFile) {
            if (! $uploadedFile) {
                continue;
            }

            $path = $uploadedFile->store('fixtures/'.$fixture->id.'/files', 'public');

            FixtureFile::create([
                'fixture_id' => $fixture->id,
                'original_name' => $uploadedFile->getClientOriginalName(),
                'file_path' => $path,
            ]);
        }
    }
}
