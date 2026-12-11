<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Tableau des câbles') }}
        </h2>
    </x-slot>

    @php
        $chipClass = 'inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium transition';
        $chipOff = 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-orange-400';
        $chipOn = 'border-orange-500 bg-orange-50 dark:bg-orange-500/10 text-orange-700 dark:text-orange-300';
        $cellInput = 'w-full min-w-0 rounded-md border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm py-1.5 focus:border-orange-500 focus:ring-orange-500';
    @endphp

    <div class="py-8 sm:py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6" data-keep-scroll>
            @if (session('status'))
                <div class="rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 text-green-700 dark:text-green-400 text-sm px-4 py-3">
                    {{ session('status') }}
                </div>
            @endif
            @if ($errors->any())
                <div class="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-400 text-sm px-4 py-3">
                    {{ $errors->first() }}
                </div>
            @endif

            <div class="flex flex-wrap justify-between items-center gap-3">
                <a href="{{ route('admin.prep-items.index') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">&larr; {{ __('Matériel des listes') }}</a>
                <form method="POST" action="{{ route('admin.prep-items.classify-cables') }}">
                    @csrf
                    <button type="submit" class="inline-flex items-center px-4 py-2 rounded-md text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition">{{ __('Ranger automatiquement les nouvelles') }}</button>
                </form>
            </div>

            <p class="text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
                {{ __('Chaque référence de câble est rangée dans un onglet, une section, une ligne et une longueur. Les références qui ont la même ligne forment une ligne du tableau dans « Mes listes », avec une colonne par longueur. Sans longueur, elles vont dans les accessoires. Une référence enregistrée ici est considérée comme vérifiée et le rangement automatique n\'y touche plus.') }}
            </p>

            <div class="flex flex-wrap items-center gap-2">
                <span class="rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-3 py-1 text-sm font-semibold text-emerald-700 dark:text-emerald-300">{{ trans_choice(':count rangée|:count rangées', $stats['classified']) }} · {{ trans_choice(':count visible|:count visibles', $stats['visible']) }}</span>
                <a href="{{ route('admin.prep-items.cables', ['a_verifier' => 1]) }}" class="rounded-full bg-amber-100 dark:bg-amber-500/15 px-3 py-1 text-sm font-semibold text-amber-700 dark:text-amber-300">{{ trans_choice(':count à vérifier|:count à vérifier', $stats['toCheck']) }}</a>
                @if ($stats['unclassified'])
                    <a href="{{ route('admin.prep-items.cables', ['onglet' => 'aucun']) }}" class="rounded-full bg-slate-200 dark:bg-slate-700 px-3 py-1 text-sm font-semibold text-slate-600 dark:text-slate-300">{{ trans_choice(':count non rangée|:count non rangées', $stats['unclassified']) }}</a>
                @endif
            </div>

            <div class="flex flex-wrap items-center gap-2">
                <a href="{{ route('admin.prep-items.cables') }}" class="{{ $chipClass }} {{ $filters['category'] === '' && ! $filters['toCheck'] ? $chipOn : $chipOff }}">{{ __('Tous') }}</a>
                @foreach ($categories as $category)
                    <a href="{{ route('admin.prep-items.cables', ['onglet' => $category->value]) }}" class="{{ $chipClass }} {{ $filters['category'] === $category->value ? $chipOn : $chipOff }}">{{ $category->label() }}</a>
                @endforeach
                <a href="{{ route('admin.prep-items.cables', ['onglet' => 'aucun']) }}" class="{{ $chipClass }} {{ $filters['category'] === 'aucun' ? $chipOn : $chipOff }}">{{ __('Hors tableaux') }}</a>
            </div>

            @php($currentTab = collect($categories)->first(fn ($category) => $category->value === $filters['category']))
            @if ($filters['category'] !== 'aucun')
                <div class="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm">
                    <span class="text-slate-600 dark:text-slate-300">{{ $currentTab ? __('Tous les câbles de l\'onglet :tab :', ['tab' => $currentTab->label()]) : __('Tous les câbles de tous les onglets :') }}</span>
                    @foreach ([1 => __('Masquer tout'), 0 => __('Afficher tout')] as $hidden => $label)
                        <form method="POST" action="{{ route('admin.prep-items.cables-visibility') }}" onsubmit="return confirm('{{ $hidden ? __('Masquer tous ces câbles dans les listes ? Tu pourras ensuite activer ceux que tu utilises.') : __('Afficher tous ces câbles dans les listes ?') }}');">
                            @csrf
                            @if ($currentTab)
                                <input type="hidden" name="onglet" value="{{ $currentTab->value }}">
                            @endif
                            <input type="hidden" name="hidden" value="{{ $hidden }}">
                            <button type="submit" class="px-3 py-1.5 rounded-md text-sm font-semibold border {{ $hidden ? 'border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200' : 'border-emerald-300 text-emerald-700 dark:text-emerald-400' }}">{{ $label }}</button>
                        </form>
                    @endforeach
                    <span class="text-xs text-slate-500 dark:text-slate-400">{{ __('Un câble masqué n\'apparaît plus dans les tableaux des listes.') }}</span>
                </div>
            @endif

            <datalist id="cable-sections">
                @foreach ($sections as $section)
                    <option value="{{ $section }}"></option>
                @endforeach
            </datalist>

            <div class="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <table class="min-w-[56rem] w-full text-sm">
                    <thead class="text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                        <tr>
                            <th class="px-3 py-2.5 w-16">{{ __('Visible') }}</th>
                            <th class="px-3 py-2.5">{{ __('Réf.') }}</th>
                            <th class="px-3 py-2.5">{{ __('Désignation') }}</th>
                            <th class="px-3 py-2.5 w-36">{{ __('Onglet') }}</th>
                            <th class="px-3 py-2.5 w-44">{{ __('Section') }}</th>
                            <th class="px-3 py-2.5">{{ __('Ligne du tableau') }}</th>
                            <th class="px-3 py-2.5 w-24">{{ __('Longueur') }}</th>
                            <th class="px-3 py-2.5 w-28"><span class="sr-only">{{ __('Enregistrer') }}</span></th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
                        @forelse ($items as $item)
                            @php($formId = 'cable-'.$item->id)
                            <tr class="{{ $item->cable_category && ! $item->cable_checked ? 'bg-amber-50/70 dark:bg-amber-500/5' : '' }} {{ $item->hidden ? 'opacity-50' : '' }}">
                                <td class="px-3 py-1.5">
                                    <x-admin.switch :action="route('admin.prep-items.toggle-hidden', $item)" :on="! $item->hidden" :dim-row="true"
                                        :label="__('Visible dans les listes : :reference', ['reference' => $item->reference])" />
                                </td>
                                <td class="px-3 py-1.5 font-mono text-xs font-semibold whitespace-nowrap text-slate-900 dark:text-white">{{ $item->reference }}</td>
                                <td class="px-3 py-1.5 text-slate-600 dark:text-slate-300 min-w-[14rem]">
                                    {{ $item->name }}
                                    @if ($item->unavailable)<span class="ms-1 text-xs font-semibold text-amber-600">{{ __('⚠ indispo') }}</span>@endif
                                </td>
                                <td class="px-3 py-1.5">
                                    <select name="cable_category" form="{{ $formId }}" class="{{ $cellInput }}" aria-label="{{ __('Onglet de :reference', ['reference' => $item->reference]) }}">
                                        <option value="">{{ __('Hors tableaux') }}</option>
                                        @foreach ($categories as $category)
                                            <option value="{{ $category->value }}" @selected($item->cable_category === $category)>{{ $category->label() }}</option>
                                        @endforeach
                                    </select>
                                </td>
                                <td class="px-3 py-1.5"><input type="text" name="cable_section" form="{{ $formId }}" value="{{ $item->cable_section }}" list="cable-sections" maxlength="120" class="{{ $cellInput }}" aria-label="{{ __('Section') }}"></td>
                                <td class="px-3 py-1.5"><input type="text" name="cable_row" form="{{ $formId }}" value="{{ $item->cable_row }}" maxlength="160" class="{{ $cellInput }}" aria-label="{{ __('Ligne du tableau') }}"></td>
                                <td class="px-3 py-1.5"><input type="number" name="cable_length_m" form="{{ $formId }}" value="{{ $item->cable_length_m }}" step="0.1" min="0.1" placeholder="{{ __('sans') }}" class="{{ $cellInput }}" aria-label="{{ __('Longueur en mètres') }}"></td>
                                <td class="px-3 py-1.5 text-right">
                                    <form id="{{ $formId }}" method="POST" action="{{ route('admin.prep-items.update-cable', $item) }}">
                                        @csrf
                                        @method('PATCH')
                                        <button type="submit" class="px-3 py-1.5 rounded-md text-xs font-semibold {{ $item->cable_checked ? 'border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300' : 'bg-orange-500 text-white hover:bg-orange-600' }}">
                                            {{ $item->cable_checked ? __('Enregistrer') : __('Valider') }}
                                        </button>
                                    </form>
                                </td>
                            </tr>
                        @empty
                            <tr><td colspan="8" class="px-3 py-8 text-center text-slate-500 dark:text-slate-400">{{ __('Aucune référence ici.') }}</td></tr>
                        @endforelse
                    </tbody>
                </table>
            </div>

            {{ $items->links() }}
        </div>
    </div>
</x-app-layout>
