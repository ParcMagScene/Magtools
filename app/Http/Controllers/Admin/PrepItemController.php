<?php

namespace App\Http\Controllers\Admin;

use App\Console\Commands\ClassifyPrepCables;
use App\Enums\PrepCableCategory;
use App\Http\Controllers\Controller;
use App\Http\Requests\PrepItemRequest;
use App\Models\PrepFamily;
use App\Models\PrepItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

/**
 * Base matériel des listes de préparation : références, import du fichier du logiciel
 * de location et rangement de l'arborescence famille › catégorie › type.
 */
class PrepItemController extends Controller
{
    public function index(Request $request): View
    {
        $filters = [
            'q' => trim((string) $request->query('q', '')),
            'family' => (string) $request->query('famille', ''),
            'visibility' => (string) $request->query('visibilite', ''),
            'unclassified' => $request->boolean('a_classer'),
        ];

        $items = PrepItem::query()
            ->withoutConso()
            ->when($filters['q'] !== '', fn (Builder $query) => $query->search($filters['q']))
            ->when($filters['family'] !== '', fn (Builder $query) => $query->where('family', $filters['family']))
            ->when($filters['visibility'] === 'visibles', fn (Builder $query) => $query->where('hidden', false))
            ->when($filters['visibility'] === 'masquees', fn (Builder $query) => $query->where('hidden', true))
            ->when($filters['visibility'] === 'indisponibles', fn (Builder $query) => $query->where('unavailable', true))
            ->when($filters['unclassified'], fn (Builder $query) => $query->unclassified())
            ->ordered()
            ->paginate(50)
            ->withQueryString();

        return view('admin.prep-items.index', [
            'items' => $items,
            'filters' => $filters,
            'families' => PrepItem::withoutConso()->whereNotNull('family')->distinct()->orderBy('family')->pluck('family'),
            'tree' => $this->tree(),
            'stats' => [
                'total' => PrepItem::withoutConso()->count(),
                'hidden' => PrepItem::withoutConso()->where('hidden', true)->count(),
                'unavailable' => PrepItem::withoutConso()->where('unavailable', true)->count(),
                'families' => PrepItem::withoutConso()->whereNotNull('family')->distinct()->count('family'),
                'unclassified' => PrepItem::withoutConso()->unclassified()->count(),
            ],
        ]);
    }

    public function create(): View
    {
        return view('admin.prep-items.create', [
            'item' => new PrepItem,
            ...$this->suggestions(),
            'cableCategories' => PrepCableCategory::cableCases(),
        ]);
    }

    public function store(PrepItemRequest $request): RedirectResponse
    {
        $item = PrepItem::create($request->itemData());

        return redirect()->route('admin.prep-items.index', ['q' => $item->reference])
            ->with('status', __('Référence :reference ajoutée.', ['reference' => $item->reference]));
    }

    public function edit(PrepItem $prepItem): View
    {
        $this->ensureNotConso($prepItem);

        return view('admin.prep-items.edit', [
            'item' => $prepItem,
            ...$this->suggestions(),
            'cableCategories' => PrepCableCategory::cableCases(),
        ]);
    }

    public function update(PrepItemRequest $request, PrepItem $prepItem): RedirectResponse
    {
        $this->ensureNotConso($prepItem);
        $prepItem->update($request->itemData());

        return redirect()->route('admin.prep-items.index', ['q' => $prepItem->reference])
            ->with('status', __('Référence :reference mise à jour.', ['reference' => $prepItem->reference]));
    }

    /**
     * Supprime la référence de la base ; les listes qui l'utilisent gardent leur ligne
     * (code et désignation recopiés).
     */
    public function destroy(PrepItem $prepItem): RedirectResponse
    {
        $this->ensureNotConso($prepItem);
        $prepItem->delete();

        return redirect()->route('admin.prep-items.index')->with('status', __('Référence :reference supprimée.', ['reference' => $prepItem->reference]));
    }

    public function toggleHidden(Request $request, PrepItem $prepItem): RedirectResponse|JsonResponse
    {
        $this->ensureNotConso($prepItem);
        $prepItem->update(['hidden' => ! $prepItem->hidden]);

        // Interrupteur de la page : on répond sans recharger (« on » = visible).
        if ($request->expectsJson()) {
            return response()->json(['on' => ! $prepItem->hidden]);
        }

        return redirect()->route('admin.prep-items.index')->with('status', $prepItem->hidden
            ? __(':reference est masquée dans les listes.', ['reference' => $prepItem->reference])
            : __(':reference est de nouveau proposée dans les listes.', ['reference' => $prepItem->reference]));
    }

    /**
     * Indisponible : la référence reste proposée dans les listes, avec une alerte.
     */
    public function toggleUnavailable(Request $request, PrepItem $prepItem): RedirectResponse|JsonResponse
    {
        $this->ensureNotConso($prepItem);
        $prepItem->update(['unavailable' => ! $prepItem->unavailable]);

        if ($request->expectsJson()) {
            return response()->json(['on' => ! $prepItem->unavailable]);
        }

        return redirect()->route('admin.prep-items.index')->with('status', $prepItem->unavailable
            ? __(':reference est marquée indisponible.', ['reference' => $prepItem->reference])
            : __(':reference est de nouveau disponible.', ['reference' => $prepItem->reference]));
    }

    /**
     * Tableau des câbles : rangement de chaque référence de câble (onglet, section, ligne, longueur).
     */
    public function cables(Request $request): View
    {
        $category = (string) $request->query('onglet', '');
        $toCheck = $request->boolean('a_verifier');
        $tab = PrepCableCategory::tryFrom($category);
        if ($tab && ! in_array($tab, PrepCableCategory::cableCases(), true)) {
            $tab = null;
            $category = '';
        }

        $items = PrepItem::query()
            ->withoutConso()
            ->where(fn (Builder $query) => $query->whereNotNull('cable_category')->orWhere(fn (Builder $candidates) => $candidates->cableCandidates()))
            ->when($category === 'aucun', fn (Builder $query) => $query->whereNull('cable_category'))
            ->when($tab, fn (Builder $query, PrepCableCategory $tab) => $query->where('cable_category', $tab))
            ->when($toCheck, fn (Builder $query) => $query->where('cable_checked', false))
            ->orderBy('cable_category')->orderBy('cable_section')->orderBy('cable_row')->orderBy('cable_length_m')->orderBy('reference')
            ->paginate(60)
            ->withQueryString();

        return view('admin.prep-items.cables', [
            'items' => $items,
            'categories' => PrepCableCategory::cableCases(),
            'filters' => ['category' => $category, 'toCheck' => $toCheck],
            'stats' => [
                'classified' => PrepItem::withoutConso()->whereNotNull('cable_category')->count(),
                'toCheck' => PrepItem::withoutConso()->whereNotNull('cable_category')->where('cable_checked', false)->count(),
                'unclassified' => PrepItem::withoutConso()->cableCandidates()->whereNull('cable_category')->count(),
                'visible' => PrepItem::withoutConso()->whereNotNull('cable_category')->where('hidden', false)->count(),
            ],
            'sections' => PrepItem::withoutConso()->whereNotNull('cable_section')->distinct()->orderBy('cable_section')->pluck('cable_section'),
        ]);
    }

    public function updateCable(Request $request, PrepItem $prepItem): RedirectResponse
    {
        $this->ensureNotConso($prepItem);
        $validated = $request->validate([
            'cable_category' => ['nullable', Rule::enum(PrepCableCategory::class)->except([PrepCableCategory::Other, PrepCableCategory::Consumables])],
            'cable_section' => ['nullable', 'string', 'max:120'],
            'cable_row' => ['nullable', 'required_with:cable_category', 'string', 'max:160'],
            'cable_length_m' => ['nullable', 'numeric', 'min:0.1', 'max:1000'],
        ], attributes: ['cable_row' => 'ligne du tableau', 'cable_length_m' => 'longueur']);

        $category = $validated['cable_category'] ?? null;
        $prepItem->update([
            'cable_category' => $category,
            'cable_section' => $category ? ($validated['cable_section'] ?? null) : null,
            'cable_row' => $category ? $validated['cable_row'] : null,
            'cable_length_m' => $category ? ($validated['cable_length_m'] ?? null) : null,
            'cable_checked' => true,
        ]);

        return redirect()->route('admin.prep-items.cables')->with('status', __(':reference rangée.', ['reference' => $prepItem->reference]));
    }

    /**
     * Masque ou affiche d'un coup tous les câbles d'un onglet (ou de tous les onglets).
     */
    public function cablesVisibility(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'onglet' => ['nullable', Rule::enum(PrepCableCategory::class)->except([PrepCableCategory::Other, PrepCableCategory::Consumables])],
            'hidden' => ['required', 'boolean'],
        ]);

        $hidden = (bool) $validated['hidden'];
        $count = PrepItem::withoutConso()->whereNotNull('cable_category')
            ->when($validated['onglet'] ?? null, fn (Builder $query, string $tab) => $query->where('cable_category', $tab))
            ->update(['hidden' => $hidden]);

        return redirect()->route('admin.prep-items.cables')->with('status', $hidden
            ? trans_choice(':count câble masqué : active ceux que tu utilises.|:count câbles masqués : active ceux que tu utilises.', $count)
            : trans_choice(':count câble affiché.|:count câbles affichés.', $count));
    }

    public function classifyCables(): RedirectResponse
    {
        $count = ClassifyPrepCables::classifyNew();

        return redirect()->route('admin.prep-items.cables')->with('status', trans_choice(':count référence rangée automatiquement.|:count références rangées automatiquement.', $count));
    }

    /**
     * Import du fichier tabulé exporté du logiciel de location (colonnes « Code Libre » et « Nom »),
     * comme dans MagPrep : les références déjà présentes et les répétitions sont ignorées, les
     * nouvelles arrivent « à classer ».
     */
    public function import(Request $request): RedirectResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'max:5120', 'mimetypes:text/plain,text/csv,text/tab-separated-values,application/octet-stream'],
        ], attributes: ['file' => 'fichier']);

        $content = (string) file_get_contents($request->file('file')->getRealPath());
        $content = preg_replace('/^\x{FEFF}/u', '', $content) ?? '';

        if (! mb_check_encoding($content, 'UTF-8')) {
            throw ValidationException::withMessages(['file' => __('Le fichier doit être enregistré en UTF-8.')]);
        }

        $rows = array_values(array_filter(preg_split('/\r\n|\r|\n/', $content), fn (string $row): bool => trim($row) !== ''));
        $headers = array_map(fn (string $header): string => mb_strtolower(trim($header)), str_getcsv(array_shift($rows) ?? '', "\t", '"', ''));
        $referenceColumn = array_search('code libre', $headers, true);
        $nameColumn = array_search('nom', $headers, true);

        if ($referenceColumn === false || $nameColumn === false) {
            throw ValidationException::withMessages(['file' => __('En-têtes attendus introuvables : « Code Libre » et « Nom » (fichier séparé par des tabulations).')]);
        }

        $known = PrepItem::pluck('reference')->mapWithKeys(fn (string $reference): array => [mb_strtolower($reference) => true]);
        $added = [];
        $duplicates = [];

        DB::transaction(function () use ($rows, $referenceColumn, $nameColumn, &$known, &$added, &$duplicates): void {
            foreach ($rows as $row) {
                $cells = str_getcsv($row, "\t", '"', '');
                $reference = mb_substr(trim($cells[$referenceColumn] ?? ''), 0, 60);
                $name = mb_substr(trim($cells[$nameColumn] ?? ''), 0, 255);

                if ($reference === '') {
                    continue;
                }

                if ($known->has(mb_strtolower($reference))) {
                    $duplicates[] = $reference;

                    continue;
                }

                // Masquée par défaut : « Mes listes » sert au câblage, l'admin active ce qu'il veut.
                PrepItem::create(['reference' => $reference, 'name' => $name !== '' ? $name : $reference, 'hidden' => true]);
                $known->put(mb_strtolower($reference), true);
                $added[] = $reference;
            }
        });

        return redirect()->route('admin.prep-items.index', count($added) ? ['a_classer' => 1] : [])
            ->with('import', ['added' => count($added), 'duplicates' => $duplicates]);
    }

    /**
     * Renomme une famille, une catégorie ou un type : toutes ses références suivent.
     */
    public function renameNode(Request $request): RedirectResponse
    {
        $validated = $this->validatedNode($request, ['name' => ['required', 'string', 'max:120']]);
        $level = $validated['level'];

        $count = $this->nodeQuery($validated)->update([$level => $validated['name']]);

        // La famille renommée garde sa place dans l'ordre choisi.
        if ($level === 'family' && $validated['family'] !== $validated['name']) {
            if (PrepFamily::where('name', $validated['name'])->exists()) {
                PrepFamily::where('name', $validated['family'])->delete();
            } else {
                PrepFamily::where('name', $validated['family'])->update(['name' => $validated['name']]);
            }
        }

        return redirect()->route('admin.prep-items.index')->with('status', trans_choice(':count référence déplacée dans « :name ».|:count références déplacées dans « :name ».', $count, ['name' => $validated['name']]));
    }

    /**
     * Masque (ou réaffiche) toute une branche de l'arborescence.
     */
    public function hideNode(Request $request): RedirectResponse
    {
        $validated = $this->validatedNode($request, ['hidden' => ['required', 'boolean']]);
        $hidden = (bool) $validated['hidden'];

        $count = $this->nodeQuery($validated)->update(['hidden' => $hidden]);

        return redirect()->route('admin.prep-items.index')->with('status', $hidden
            ? trans_choice(':count référence masquée.|:count références masquées.', $count)
            : trans_choice(':count référence de nouveau proposée.|:count références de nouveau proposées.', $count));
    }

    /**
     * @param  array<string, mixed>  $extraRules
     * @return array<string, mixed>
     */
    private function validatedNode(Request $request, array $extraRules): array
    {
        return $request->validate([
            'level' => ['required', Rule::in(PrepItem::TREE_LEVELS)],
            'family' => ['required', 'string', 'max:120'],
            'category' => ['required_if:level,category,kind', 'nullable', 'string', 'max:120'],
            'kind' => ['required_if:level,kind', 'nullable', 'string', 'max:120'],
            ...$extraRules,
        ]);
    }

    /**
     * Références d'un nœud de l'arborescence (famille, famille › catégorie ou famille › catégorie › type).
     *
     * @param  array<string, mixed>  $node
     * @return Builder<PrepItem>
     */
    private function nodeQuery(array $node): Builder
    {
        $levels = array_slice(PrepItem::TREE_LEVELS, 0, array_search($node['level'], PrepItem::TREE_LEVELS, true) + 1);

        return PrepItem::query()->withoutConso()->where(function (Builder $query) use ($levels, $node): void {
            foreach ($levels as $level) {
                $query->where($level, $node[$level]);
            }
        });
    }

    /**
     * Familles › catégories › types avec leur nombre de références (et de masquées).
     *
     * @return Collection<string, array{count: int, hidden: int, children: Collection<string, mixed>}>
     */
    private function tree(): Collection
    {
        $rows = PrepItem::query()
            ->withoutConso()
            ->whereNotNull('family')
            ->select('family', 'category', 'kind', DB::raw('count(*) as total'), DB::raw('sum(case when hidden then 1 else 0 end) as hidden_total'))
            ->groupBy('family', 'category', 'kind')
            ->orderBy('family')->orderBy('category')->orderBy('kind')
            ->get();

        $tree = collect();
        foreach ($rows as $row) {
            $family = $tree->get($row->family, ['count' => 0, 'hidden' => 0, 'children' => collect()]);
            $family['count'] += $row->total;
            $family['hidden'] += $row->hidden_total;

            if ($row->category !== null) {
                $category = $family['children']->get($row->category, ['count' => 0, 'hidden' => 0, 'children' => collect()]);
                $category['count'] += $row->total;
                $category['hidden'] += $row->hidden_total;

                if ($row->kind !== null) {
                    $category['children']->put($row->kind, ['count' => (int) $row->total, 'hidden' => (int) $row->hidden_total, 'children' => collect()]);
                }

                $family['children']->put($row->category, $category);
            }

            $tree->put($row->family, $family);
        }

        // Familles dans l'ordre choisi par l'admin.
        return PrepFamily::orderedNames()
            ->filter(fn (string $family): bool => $tree->has($family))
            ->mapWithKeys(fn (string $family): array => [$family => $tree->get($family)]);
    }

    /**
     * Monte ou descend une famille dans l'ordre de l'arborescence.
     */
    public function moveFamily(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'family' => ['required', 'string', 'max:120'],
            'direction' => ['required', Rule::in(['up', 'down'])],
        ]);

        PrepFamily::move($validated['family'], $validated['direction'] === 'up' ? -1 : 1);

        return redirect()->route('admin.prep-items.index');
    }

    /**
     * Familles, catégories et types existants, proposés dans le formulaire.
     *
     * @return array{families: Collection<int, string>, categories: Collection<int, string>, kinds: Collection<int, string>}
     */
    private function suggestions(): array
    {
        return [
            'families' => PrepItem::withoutConso()->whereNotNull('family')->distinct()->orderBy('family')->pluck('family'),
            'categories' => PrepItem::withoutConso()->whereNotNull('category')->distinct()->orderBy('category')->pluck('category'),
            'kinds' => PrepItem::withoutConso()->whereNotNull('kind')->distinct()->orderBy('kind')->pluck('kind'),
        ];
    }

    /**
     * Les références Conso se gèrent uniquement dans la page admin Conso.
     */
    private function ensureNotConso(PrepItem $prepItem): void
    {
        abort_if($prepItem->cable_category === PrepCableCategory::Consumables, 404);
    }
}
