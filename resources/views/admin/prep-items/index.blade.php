<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Matériel des listes') }}
        </h2>
    </x-slot>

    @php
        $inputClass = 'py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500';
    @endphp

    <div class="py-8 sm:py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8" data-keep-scroll>
            @if (session('status'))
                <div class="rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 text-green-700 dark:text-green-400 text-sm px-4 py-3">
                    {{ session('status') }}
                </div>
            @endif

            @if (session('import'))
                @php($report = session('import'))
                <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm px-4 py-3 space-y-1">
                    <p class="font-semibold text-emerald-700 dark:text-emerald-400">{{ trans_choice(':count référence ajoutée.|:count références ajoutées.', $report['added']) }}@if ($report['added'] > 0) {{ __('Elles sont « à classer » : donne-leur une famille, une catégorie et un type.') }}@endif</p>
                    @if (count($report['duplicates']))
                        <p class="text-amber-700 dark:text-amber-400">
                            {{ trans_choice(':count déjà dans la base, ignorée :|:count déjà dans la base, ignorées :', count($report['duplicates'])) }}
                            {{ collect($report['duplicates'])->take(30)->join(', ') }}{{ count($report['duplicates']) > 30 ? '…' : '' }}
                        </p>
                    @endif
                </div>
            @endif

            <div class="flex flex-wrap justify-between items-center gap-3">
                <a href="{{ route('admin.dashboard') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">&larr; {{ __('Administration') }}</a>
                <div class="flex flex-wrap gap-2">
                    <a href="{{ route('admin.prep-items.cables') }}" class="inline-flex items-center px-4 py-2 rounded-md text-sm font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-orange-400 transition">
                        {{ __('Tableau des câbles') }}
                    </a>
                    <a href="{{ route('admin.prep-items.create') }}" class="inline-flex items-center px-4 py-2 rounded-md text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition">
                        {{ __('+ Nouvelle référence') }}
                    </a>
                </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-px rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <x-tools.stat label="Références">{{ number_format($stats['total'], 0, ',', ' ') }}</x-tools.stat>
                <x-tools.stat label="Masquées · indispo">{{ $stats['hidden'] }} · {{ $stats['unavailable'] }}</x-tools.stat>
                <x-tools.stat label="Familles">{{ $stats['families'] }}</x-tools.stat>
                <x-tools.stat label="À classer"><a href="{{ route('admin.prep-items.index', ['a_classer' => 1]) }}" class="hover:text-orange-600">{{ $stats['unclassified'] }}</a></x-tools.stat>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {{-- Références --}}
                <div class="lg:col-span-8 min-w-0 space-y-4">
                    <form method="GET" class="flex flex-wrap gap-2">
                        <label for="q" class="sr-only">{{ __('Rechercher') }}</label>
                        <input type="search" id="q" name="q" value="{{ $filters['q'] }}" placeholder="{{ __('Code ou désignation') }}" class="{{ $inputClass }} flex-1 min-w-[12rem]">
                        <label for="famille" class="sr-only">{{ __('Famille') }}</label>
                        <select id="famille" name="famille" onchange="this.form.requestSubmit()" class="{{ $inputClass }}">
                            <option value="">{{ __('Toutes les familles') }}</option>
                            @foreach ($families as $family)
                                <option value="{{ $family }}" @selected($filters['family'] === $family)>{{ $family }}</option>
                            @endforeach
                        </select>
                        <label for="visibilite" class="sr-only">{{ __('Visibilité') }}</label>
                        <select id="visibilite" name="visibilite" onchange="this.form.requestSubmit()" class="{{ $inputClass }}">
                            <option value="">{{ __('Visibles et masquées') }}</option>
                            <option value="visibles" @selected($filters['visibility'] === 'visibles')>{{ __('Visibles') }}</option>
                            <option value="masquees" @selected($filters['visibility'] === 'masquees')>{{ __('Masquées') }}</option>
                            <option value="indisponibles" @selected($filters['visibility'] === 'indisponibles')>{{ __('Indisponibles') }}</option>
                        </select>
                        <label class="inline-flex items-center gap-2 px-2 text-sm text-slate-600 dark:text-slate-300">
                            <input type="checkbox" name="a_classer" value="1" @checked($filters['unclassified']) onchange="this.form.requestSubmit()" class="rounded border-slate-300 text-orange-500 focus:ring-orange-500">
                            {{ __('À classer') }}
                        </label>
                        <button type="submit" class="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200">{{ __('Rechercher') }}</button>
                    </form>

                    <div class="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                        <table class="min-w-full text-sm">
                            <thead class="text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                                <tr>
                                    <th class="px-4 py-2.5">{{ __('Réf.') }}</th>
                                    <th class="px-4 py-2.5">{{ __('Désignation') }}</th>
                                    <th class="px-4 py-2.5">{{ __('Classement') }}</th>
                                    <th class="px-4 py-2.5">{{ __('Visible') }}</th>
                                    <th class="px-4 py-2.5">{{ __('Dispo') }}</th>
                                    <th class="px-4 py-2.5"><span class="sr-only">{{ __('Actions') }}</span></th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
                                @forelse ($items as $item)
                                    <tr class="text-slate-800 dark:text-slate-100 {{ $item->hidden ? 'opacity-50' : '' }}">
                                        <td class="px-4 py-2 font-mono text-xs font-semibold whitespace-nowrap">{{ $item->reference }}</td>
                                        <td class="px-4 py-2 min-w-[14rem]">{{ $item->name }}@if ($item->unavailable) <span class="ms-1 rounded-full bg-amber-100 dark:bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">{{ __('⚠ indispo') }}</span>@endif</td>
                                        <td class="px-4 py-2 text-slate-500 dark:text-slate-400 min-w-[12rem]">
                                            @if ($item->family)
                                                {{ collect([$item->family, $item->category, $item->kind])->filter()->join(' › ') }}
                                            @else
                                                <span class="rounded-full bg-amber-100 dark:bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">{{ __('À classer') }}</span>
                                            @endif
                                        </td>
                                        <td class="px-4 py-2">
                                            <x-admin.switch :action="route('admin.prep-items.toggle-hidden', $item)" :on="! $item->hidden" :dim-row="true"
                                                :label="__('Visible dans les listes : :reference', ['reference' => $item->reference])" />
                                        </td>
                                        <td class="px-4 py-2">
                                            <x-admin.switch :action="route('admin.prep-items.toggle-unavailable', $item)" :on="! $item->unavailable" off-class="bg-amber-500"
                                                :label="__('Disponible : :reference', ['reference' => $item->reference])" />
                                        </td>
                                        <td class="px-4 py-2 whitespace-nowrap text-right">
                                            <div class="flex items-center justify-end gap-3 font-medium">
                                                <a href="{{ route('admin.prep-items.edit', $item) }}" class="text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400">{{ __('Modifier') }}</a>
                                                <form method="POST" action="{{ route('admin.prep-items.destroy', $item) }}" onsubmit="return confirm('{{ __('Supprimer définitivement cette référence ? Les listes qui l\'utilisent gardent leur ligne.') }}');">
                                                    @csrf
                                                    @method('DELETE')
                                                    <button type="submit" class="text-red-600 dark:text-red-400 hover:text-red-800">{{ __('Supprimer') }}</button>
                                                </form>
                                            </div>
                                        </td>
                                    </tr>
                                @empty
                                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-500 dark:text-slate-400">{{ __('Aucune référence ne correspond.') }}</td></tr>
                                @endforelse
                            </tbody>
                        </table>
                    </div>

                    {{ $items->links() }}
                </div>

                {{-- Import et arborescence --}}
                <div class="lg:col-span-4 space-y-8">
                    <x-tools.section framed title="Importer depuis le logiciel">
                        <form method="POST" action="{{ route('admin.prep-items.import') }}" enctype="multipart/form-data" class="space-y-3">
                            @csrf
                            <p class="text-sm text-slate-500 dark:text-slate-400">{{ __('Fichier .txt séparé par des tabulations, en UTF-8, avec les colonnes « Code Libre » et « Nom ». Les références déjà présentes sont ignorées.') }}</p>
                            <input type="file" name="file" accept=".txt,.tsv,.csv,text/plain" required aria-label="{{ __('Fichier à importer') }}"
                                class="block w-full text-sm text-slate-600 dark:text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 dark:file:bg-slate-700 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-slate-700 dark:file:text-slate-200">
                            <x-input-error :messages="$errors->get('file')" />
                            <button type="submit" class="w-full px-4 py-2.5 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Importer') }}</button>
                        </form>
                    </x-tools.section>

                    <x-tools.section framed title="Arborescence">
                        <p class="text-sm text-slate-500 dark:text-slate-400">{{ __('▲ ▼ : ordre des familles dans les listes. Renommer une branche déplace toutes ses références ; « Afficher » / « Masquer » agit sur tout ce qu\'elle contient.') }}</p>
                        <x-input-error :messages="$errors->get('name')" />
                        <div class="space-y-1 text-sm">
                            @foreach ($tree as $familyName => $familyNode)
                                <div x-data="{ open: false }">
                                    <div class="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700/40">
                                        <div class="flex shrink-0 flex-col leading-none">
                                            @foreach (['up' => '▲', 'down' => '▼'] as $direction => $arrow)
                                                <form method="POST" action="{{ route('admin.prep-items.move-family') }}">
                                                    @csrf
                                                    <input type="hidden" name="family" value="{{ $familyName }}">
                                                    <input type="hidden" name="direction" value="{{ $direction }}">
                                                    <button type="submit" @disabled(($direction === 'up' && $loop->parent->first) || ($direction === 'down' && $loop->parent->last))
                                                        class="px-1 text-[9px] text-slate-400 hover:text-orange-600 disabled:opacity-20" aria-label="{{ $direction === 'up' ? __('Monter :family', ['family' => $familyName]) : __('Descendre :family', ['family' => $familyName]) }}">{{ $arrow }}</button>
                                                </form>
                                            @endforeach
                                        </div>
                                        <button type="button" @click="open = ! open" :aria-expanded="open.toString()" class="flex min-w-0 flex-1 items-center gap-1.5 text-left font-semibold text-slate-900 dark:text-white">
                                            <span class="text-slate-400 inline-block transition" :class="open && 'rotate-90'">▸</span><span class="truncate">{{ $familyName }}</span>
                                        </button>
                                        @include('admin.prep-items.partials.node-actions', ['level' => 'family', 'family' => $familyName, 'category' => null, 'kind' => null, 'node' => $familyNode])
                                    </div>
                                    <div x-show="open" x-cloak class="ml-4 border-l border-slate-200 dark:border-slate-700 pl-2 space-y-0.5">
                                        @foreach ($familyNode['children'] as $categoryName => $categoryNode)
                                            <div x-data="{ open: false }">
                                                <div class="flex items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-slate-50 dark:hover:bg-slate-700/40">
                                                    <button type="button" @click="open = ! open" :aria-expanded="open.toString()" class="flex min-w-0 items-center gap-1.5 text-left font-medium text-slate-700 dark:text-slate-200">
                                                        <span class="text-slate-400 inline-block transition" :class="open && 'rotate-90'">▸</span><span class="truncate">{{ $categoryName }}</span>
                                                    </button>
                                                    @include('admin.prep-items.partials.node-actions', ['level' => 'category', 'family' => $familyName, 'category' => $categoryName, 'kind' => null, 'node' => $categoryNode])
                                                </div>
                                                <div x-show="open" x-cloak class="ml-4 border-l border-slate-200 dark:border-slate-700 pl-2">
                                                    @foreach ($categoryNode['children'] as $kindName => $kindNode)
                                                        <div class="flex items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-slate-50 dark:hover:bg-slate-700/40">
                                                            <span class="text-slate-600 dark:text-slate-300 truncate">{{ $kindName }}</span>
                                                            @include('admin.prep-items.partials.node-actions', ['level' => 'kind', 'family' => $familyName, 'category' => $categoryName, 'kind' => $kindName, 'node' => $kindNode])
                                                        </div>
                                                    @endforeach
                                                </div>
                                            </div>
                                        @endforeach
                                    </div>
                                </div>
                            @endforeach
                        </div>
                    </x-tools.section>
                </div>
            </div>
        </div>
    </div>
</x-app-layout>
