<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Conso') }}
        </h2>
    </x-slot>

    @php
        $inputClass = 'w-full rounded-md border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm py-1.5 focus:border-orange-500 focus:ring-orange-500';
    @endphp

    <div class="py-8 sm:py-12">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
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
                <a href="{{ route('admin.dashboard') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">&larr; {{ __('Administration') }}</a>
            </div>

            <p class="text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
                {{ __('Définis les types de consommables (gaffer, piles, colles…) puis les références rangées dans chaque type. Elles apparaissent dans l\'onglet Conso des listes, avec une case de quantité, et dans le PDF. Elles ne partent jamais dans l\'export Locmat.') }}
            </p>

            <x-tools.section framed title="Types de conso">
                <form method="POST" action="{{ route('admin.conso.types.store') }}" class="grid grid-cols-1 sm:grid-cols-[1fr_7rem_auto] gap-2 items-end">
                    @csrf
                    <div>
                        <label for="type-name" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Nom du type') }}</label>
                        <input type="text" id="type-name" name="name" value="{{ old('name') }}" required maxlength="80" placeholder="{{ __('Gaffer, Piles, Colles…') }}" class="{{ $inputClass }}">
                    </div>
                    <div>
                        <label for="type-order" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Ordre') }}</label>
                        <input type="number" id="type-order" name="sort_order" value="{{ old('sort_order', 0) }}" min="0" max="9999" class="{{ $inputClass }}">
                    </div>
                    <button type="submit" class="px-4 py-2 rounded-md text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Ajouter') }}</button>
                </form>

                <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                    @forelse ($types as $type)
                        <div class="flex flex-wrap items-center gap-2 px-4 py-2">
                            <form method="POST" action="{{ route('admin.conso.types.update', $type) }}" class="grid flex-1 grid-cols-1 sm:grid-cols-[1fr_7rem_auto] gap-2 items-center">
                                @csrf
                                @method('PATCH')
                                <input type="text" name="name" value="{{ $type->name }}" required maxlength="80" class="{{ $inputClass }}" aria-label="{{ __('Nom du type') }}">
                                <input type="number" name="sort_order" value="{{ $type->sort_order }}" min="0" max="9999" class="{{ $inputClass }}" aria-label="{{ __('Ordre') }}">
                                <button type="submit" class="px-3 py-1.5 rounded-md text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Enregistrer') }}</button>
                            </form>
                            <span class="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{{ trans_choice(':count référence|:count références', $type->references_count) }}</span>
                            <form method="POST" action="{{ route('admin.conso.types.destroy', $type) }}" onsubmit="return confirm('{{ __('Supprimer ce type ?') }}');">
                                @csrf
                                @method('DELETE')
                                <button type="submit" @disabled($type->references_count > 0) class="text-xs font-medium text-red-600 dark:text-red-400 hover:text-red-800 disabled:opacity-40 disabled:cursor-not-allowed" title="{{ $type->references_count > 0 ? __('Supprime ou change d\'abord ses références.') : __('Supprimer ce type') }}">{{ __('Supprimer') }}</button>
                            </form>
                        </div>
                    @empty
                        <p class="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">{{ __('Aucun type pour l\'instant : ajoute le premier ci-dessus.') }}</p>
                    @endforelse
                </div>
            </x-tools.section>

            <x-tools.section framed title="Références de conso">
                @if ($types->isNotEmpty())
                    <form method="POST" action="{{ route('admin.conso.references.store') }}" class="grid grid-cols-1 sm:grid-cols-[10rem_8rem_1fr_auto_auto] gap-2 items-end">
                        @csrf
                        <div>
                            <label for="ref-type" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Type') }}</label>
                            <select id="ref-type" name="prep_conso_type_id" required class="{{ $inputClass }}">
                                @foreach ($types as $type)
                                    <option value="{{ $type->id }}">{{ $type->name }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div>
                            <label for="ref-code" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Code (optionnel)') }}</label>
                            <input type="text" id="ref-code" name="reference" maxlength="60" placeholder="{{ __('Auto') }}" class="{{ $inputClass }} font-mono text-xs">
                        </div>
                        <div>
                            <label for="ref-name" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Désignation') }}</label>
                            <input type="text" id="ref-name" name="name" required maxlength="255" placeholder="{{ __('Gaffer noir 50 mm') }}" class="{{ $inputClass }}">
                        </div>
                        <label class="inline-flex items-center gap-2 pb-2 text-sm text-slate-600 dark:text-slate-300">
                            <input type="hidden" name="visible" value="0">
                            <input type="checkbox" name="visible" value="1" checked class="rounded border-slate-300 text-orange-500 focus:ring-orange-500">
                            {{ __('Visible') }}
                        </label>
                        <button type="submit" class="px-4 py-2 rounded-md text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Ajouter') }}</button>
                    </form>
                @else
                    <p class="text-sm text-slate-500 dark:text-slate-400">{{ __('Ajoute d\'abord un type pour pouvoir créer des références.') }}</p>
                @endif

                <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                    @forelse ($references as $item)
                        <div class="flex flex-wrap items-center gap-2 px-4 py-2">
                            <form method="POST" action="{{ route('admin.conso.references.update', $item) }}" class="grid flex-1 grid-cols-1 sm:grid-cols-[10rem_8rem_1fr_auto_auto] gap-2 items-center">
                                @csrf
                                @method('PATCH')
                                <select name="prep_conso_type_id" required class="{{ $inputClass }}" aria-label="{{ __('Type') }}">
                                    @foreach ($types as $type)
                                        <option value="{{ $type->id }}" @selected($item->cable_section === $type->name)>{{ $type->name }}</option>
                                    @endforeach
                                </select>
                                <input type="text" name="reference" value="{{ $item->reference }}" maxlength="60" class="{{ $inputClass }} font-mono text-xs" aria-label="{{ __('Code') }}">
                                <input type="text" name="name" value="{{ $item->name }}" required maxlength="255" class="{{ $inputClass }}" aria-label="{{ __('Désignation') }}">
                                <label class="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                                    <input type="hidden" name="visible" value="0">
                                    <input type="checkbox" name="visible" value="1" @checked(! $item->hidden) class="rounded border-slate-300 text-orange-500 focus:ring-orange-500">
                                    {{ __('Visible') }}
                                </label>
                                <button type="submit" class="px-3 py-1.5 rounded-md text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Enregistrer') }}</button>
                            </form>
                            <form method="POST" action="{{ route('admin.conso.references.destroy', $item) }}" onsubmit="return confirm('{{ __('Supprimer cette référence ? Les listes qui l\'utilisent gardent leur ligne.') }}');">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="text-xs font-medium text-red-600 dark:text-red-400 hover:text-red-800">{{ __('Supprimer') }}</button>
                            </form>
                        </div>
                    @empty
                        <p class="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">{{ __('Aucune référence Conso pour l\'instant.') }}</p>
                    @endforelse
                </div>
            </x-tools.section>
        </div>
    </div>
</x-app-layout>
