<?php

namespace App\Http\Controllers;

use App\Enums\PrepCableCategory;
use App\Enums\PrepLineType;
use App\Models\GelFilter;
use App\Models\GelFormat;
use App\Models\PrepConsoType;
use App\Models\PrepFamily;
use App\Models\PrepFolder;
use App\Models\PrepItem;
use App\Models\PrepList;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

/**
 * "Mes listes" : listes de préparation partagées (fonctionnement MagPrep), modifiables par
 * tout le monde, enregistrées au fil de la saisie et synchronisées entre les postes.
 */
class PrepListController extends Controller
{
    /** Valeur du filtre « dossier » pour les listes rangées nulle part. */
    public const WITHOUT_FOLDER = 'aucun';

    public function index(Request $request): View
    {
        $folderFilter = (string) $request->query('dossier', '');
        $search = trim((string) $request->query('q', ''));

        $lists = PrepList::query()
            ->with('folder')
            ->withCount('lines')
            ->withSum('lines as total_quantity', 'quantity')
            ->when($folderFilter === self::WITHOUT_FOLDER, fn (Builder $query) => $query->whereNull('prep_folder_id'))
            ->when(ctype_digit($folderFilter), fn (Builder $query) => $query->where('prep_folder_id', (int) $folderFilter))
            ->when($search !== '', fn (Builder $query) => $query->where(fn (Builder $inner) => $inner
                ->where('name', 'like', '%'.$search.'%')
                ->orWhere('venue', 'like', '%'.$search.'%')
                ->orWhere('dates', 'like', '%'.$search.'%')))
            ->latest('updated_at')
            ->get();

        return view('prep-lists.index', [
            'lists' => $lists,
            'folders' => PrepFolder::withCount('lists')->orderBy('name')->get(),
            'totalCount' => PrepList::count(),
            'withoutFolderCount' => PrepList::whereNull('prep_folder_id')->count(),
            'folderFilter' => $folderFilter,
            'search' => $search,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'dates' => ['nullable', 'string', 'max:60'],
            'prep_folder_id' => ['nullable', 'integer', 'exists:prep_folders,id'],
            'access_code' => ['required', 'digits:4'],
        ], attributes: ['access_code' => 'code de la liste']);

        $prepList = new PrepList(collect($validated)->except('access_code')->all());
        $prepList->access_code = $validated['access_code'];
        $prepList->save();
        $prepList->unlockIn($request->session());

        return redirect()->route('prep-lists.show', $prepList);
    }

    /**
     * Page de saisie du code d'une liste protégée.
     */
    public function unlockForm(Request $request, PrepList $prepList): View|RedirectResponse
    {
        if ($prepList->isUnlockedIn($request->session())) {
            return redirect()->route('prep-lists.show', $prepList);
        }

        return view('prep-lists.unlock', ['prepList' => $prepList]);
    }

    /**
     * Code de la liste (elle seule s'ouvre) ou code maître des admins (toutes les listes s'ouvrent).
     */
    public function unlock(Request $request, PrepList $prepList): RedirectResponse
    {
        $validated = $request->validate(['code' => ['required', 'digits:4']], attributes: ['code' => 'code']);
        $masterCode = (string) config('admin.prep_lists_master_code');

        if ($masterCode !== '' && hash_equals($masterCode, $validated['code'])) {
            $request->session()->put(PrepList::SESSION_MASTER, true);
        } elseif ($prepList->isProtected() && Hash::check($validated['code'], $prepList->access_code)) {
            $prepList->unlockIn($request->session());
        } else {
            return redirect()->route('prep-lists.unlock', $prepList)->withErrors(['code' => __('Code incorrect.')]);
        }

        return redirect()->route('prep-lists.show', $prepList);
    }

    public function show(PrepList $prepList): View
    {
        return view('prep-lists.show', [
            'prepList' => $prepList,
            'folders' => PrepFolder::orderBy('name')->get(['id', 'name']),
            'editorData' => [
                'list' => ['id' => $prepList->id],
                'state' => $prepList->editorState(),
                'items' => PrepItem::visible()->ordered()->get()->map->toEditorArray()->values(),
                'lineTypes' => PrepLineType::options(),
                'cableCategories' => PrepCableCategory::options(),
                'familyOrder' => PrepFamily::orderedNames(),
                'gelFilters' => GelFilter::active()->get()
                    ->sort(function (GelFilter $a, GelFilter $b): int {
                        $manufacturers = ['LEE' => 0, 'Rosco' => 1];
                        $ranges = ['LEE' => 0, 'Roscolux' => 1, 'e-colour+' => 2];
                        return ($manufacturers[$a->manufacturer] ?? 9) <=> ($manufacturers[$b->manufacturer] ?? 9)
                            ?: ($ranges[$a->range] ?? 9) <=> ($ranges[$b->range] ?? 9)
                            ?: ($a->range <=> $b->range)
                            ?: strnatcasecmp($a->code, $b->code);
                    })->map->toEditorArray()->values(),
                'gelFormats' => GelFormat::active()->ordered()->get()->map->toEditorArray()->values(),
                'consoTypes' => PrepConsoType::ordered()->get(['id', 'name'])->map(fn (PrepConsoType $type): array => ['id' => $type->id, 'name' => $type->name])->values(),
                'urls' => [
                    'update' => route('prep-lists.update', $prepList),
                    'state' => route('prep-lists.state', $prepList),
                    'lines' => route('prep-lists.lines.store', $prepList),
                    'line' => route('prep-lists.lines.update', [$prepList, '__LINE__']),
                    'clear' => route('prep-lists.lines.clear', $prepList),
                    'gels' => route('prep-lists.gels.store', $prepList),
                    'gel' => route('prep-lists.gels.update', [$prepList, '__GEL__']),
                ],
            ],
        ]);
    }

    /**
     * Mise à jour d'un ou plusieurs champs d'en-tête (enregistrement automatique).
     */
    public function update(Request $request, PrepList $prepList): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'dates' => ['sometimes', 'nullable', 'string', 'max:60'],
            'venue' => ['sometimes', 'nullable', 'string', 'max:120'],
            'prepared_by' => ['sometimes', 'nullable', 'string', 'max:120'],
            'comment' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'prep_folder_id' => ['sometimes', 'nullable', 'integer', 'exists:prep_folders,id'],
        ]);

        $prepList->update($validated);
        $prepList->bumpRevision();

        return response()->json(['revision' => $prepList->revision]);
    }

    /**
     * Synchronisation entre postes : rien si la liste n'a pas changé depuis `revision`,
     * sinon son état complet.
     */
    public function state(Request $request, PrepList $prepList): JsonResponse
    {
        $request->validate(['revision' => ['nullable', 'integer']]);

        if ($request->filled('revision') && (int) $request->query('revision') === $prepList->revision) {
            return response()->json(['unchanged' => true, 'revision' => $prepList->revision]);
        }

        return response()->json($prepList->editorState());
    }

    /**
     * Range la liste dans un dossier (depuis la page « Mes listes »).
     */
    public function move(Request $request, PrepList $prepList): RedirectResponse
    {
        $validated = $request->validate([
            'prep_folder_id' => ['nullable', 'integer', Rule::exists('prep_folders', 'id')],
        ]);

        $prepList->update(['prep_folder_id' => $validated['prep_folder_id'] ?? null]);
        $prepList->bumpRevision();

        return redirect()->route('prep-lists.index')->with('status', __('« :name » a été déplacée.', ['name' => $prepList->name]));
    }

    /**
     * La copie garde le code de la liste d'origine (déjà haché) et reste ouverte dans la session.
     */
    public function duplicate(Request $request, PrepList $prepList): RedirectResponse
    {
        $copy = DB::transaction(function () use ($prepList): PrepList {
            $copy = new PrepList([
                ...$prepList->headerArray(),
                'name' => mb_substr($prepList->name.' (copie)', 0, 120),
            ]);
            $copy->access_code = $prepList->access_code;
            $copy->save();

            $prepList->lines()->get()->each(fn ($line) => $copy->lines()->create(
                $line->only(['prep_item_id', 'reference', 'name', 'family', 'line_type', 'quantity', 'comment']),
            ));
            $prepList->gels()->get()->each(fn ($gel) => $copy->gels()->create(
                $gel->only(['gel_filter_id', 'gel_format_id', 'manufacturer', 'range', 'code', 'name', 'hex', 'format_label', 'format_size', 'format_note', 'quantity', 'comment', 'position']),
            ));

            return $copy;
        });
        $copy->unlockIn($request->session());

        return redirect()->route('prep-lists.show', $copy);
    }

    public function destroy(PrepList $prepList): RedirectResponse
    {
        $name = $prepList->name;
        $prepList->delete();

        return redirect()->route('prep-lists.index')->with('status', __('La liste « :name » a été supprimée.', ['name' => $name]));
    }
}
