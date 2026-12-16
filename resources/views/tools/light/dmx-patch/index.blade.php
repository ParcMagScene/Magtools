<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Lumière') }} <span class="text-slate-400 dark:text-slate-600">/</span> {{ __('Patch DMX') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12" data-role="dmx-patch"
        data-search-url="{{ route('outils.lumiere.dmx-patch.search') }}"
        data-propose-url="{{ route('outils.lumiere.dmx-patch.propose') }}">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">

                {{-- Colonne Ajout de machines --}}
                <div class="lg:col-span-5">
                    <x-tools.section title="Patch">
                        <div>
                            <label for="patch-name" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Nom du patch') }}</label>
                            <input type="text" id="patch-name" data-field="patch-name" maxlength="120" placeholder="{{ __('Ex. Tournée 2026 – Zénith') }}"
                                class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                        </div>
                        <div class="flex flex-wrap gap-2 text-sm">
                            <select data-field="saves" class="basis-full min-w-0 py-2 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-base sm:text-sm focus:border-orange-500 focus:ring-orange-500" aria-label="{{ __('Patchs enregistrés') }}"></select>
                            <button type="button" data-action="save" class="flex-1 px-3 py-2 rounded-xl font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-orange-400">{{ __('Enregistrer') }}</button>
                            <button type="button" data-action="new-patch" class="flex-1 px-3 py-2 rounded-xl font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-orange-400">{{ __('Nouveau') }}</button>
                        </div>
                        <p class="text-xs text-slate-500 dark:text-slate-400" data-role="save-status">{{ __('Le patch en cours est gardé dans ce navigateur.') }}</p>
                    </x-tools.section>

                    <x-tools.section title="Ajouter des machines">
                        <div class="relative">
                            <label for="fixture-search" class="sr-only">{{ __('Rechercher une machine') }}</label>
                            <input type="search" id="fixture-search" data-field="fixture-search" autocomplete="off"
                                placeholder="{{ __('Marque ou modèle (ex. Robe Spiider, MAC Aura)') }}"
                                class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                            <div class="hidden absolute z-30 mt-1 w-full max-h-80 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg" data-role="search-results"></div>
                        </div>
                        <p class="text-xs text-slate-500 dark:text-slate-400">
                            {{ trans_choice(':count machine dans la bibliothèque commune.|:count machines dans la bibliothèque commune.', $fixtureCount) }}
                            <button type="button" data-action="open-fixture-form" class="font-semibold text-orange-600 hover:text-orange-700 dark:text-orange-400">{{ __('Machine introuvable ? L\'ajouter') }}</button>
                        </p>

                        <div class="hidden space-y-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5" data-role="selection">
                            <div class="flex items-start justify-between gap-3">
                                <div class="min-w-0">
                                    <div class="text-xs text-slate-500 dark:text-slate-400" data-result="selected-manufacturer"></div>
                                    <div class="font-semibold text-slate-900 dark:text-white" data-result="selected-model"></div>
                                </div>
                                <button type="button" data-action="clear-selection" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" aria-label="{{ __('Annuler la sélection') }}">✕</button>
                            </div>

                            <div>
                                <label for="fixture-mode" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Mode') }}</label>
                                <select id="fixture-mode" data-field="fixture-mode" class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500"></select>
                            </div>

                            <div class="grid grid-cols-3 gap-3">
                                <div>
                                    <label for="fixture-quantity" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Quantité') }}</label>
                                    <input type="number" id="fixture-quantity" data-field="fixture-quantity" value="1" min="1" max="500"
                                        class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                </div>
                                <div>
                                    <label for="fixture-number" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('1er N°') }}</label>
                                    <input type="number" id="fixture-number" data-field="fixture-number" min="1" max="99999"
                                        class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                </div>
                                <div>
                                    <label for="fixture-group" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Groupe') }}</label>
                                    <input type="text" id="fixture-group" data-field="fixture-group" maxlength="40" placeholder="{{ __('Contre') }}" list="patch-groups"
                                        class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                    <datalist id="patch-groups" data-role="group-list"></datalist>
                                </div>
                            </div>

                            <div class="space-y-3">
                                <div class="text-sm font-medium text-slate-700 dark:text-slate-300">{{ __('Adressage') }}</div>
                                <div class="grid grid-cols-3 gap-2" data-role="addressing-options">
                                    <x-tools.option-button data-addressing="auto" active class="!px-2">{{ __('Auto') }}</x-tools.option-button>
                                    <x-tools.option-button data-addressing="universe" class="!px-2">{{ __('Univers') }}</x-tools.option-button>
                                    <x-tools.option-button data-addressing="manual" class="!px-2">{{ __('Adresse') }}</x-tools.option-button>
                                </div>
                                <div class="hidden" data-role="universe-field">
                                    <label for="fixture-universe" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Univers') }}</label>
                                    <input type="number" id="fixture-universe" data-field="fixture-universe" value="1" min="1" max="1024"
                                        class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                </div>
                                <div class="hidden" data-role="address-field">
                                    <label for="fixture-address" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Adresse de départ (univers.adresse)') }}</label>
                                    <input type="text" id="fixture-address" data-field="fixture-address" value="1.001" inputmode="decimal" placeholder="1.001"
                                        class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                </div>
                                <p class="text-xs text-slate-500 dark:text-slate-400" data-result="addressing-preview"></p>
                            </div>

                            <button type="button" data-action="add-fixtures" class="w-full px-4 py-3 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition">
                                {{ __('Ajouter au patch') }}
                            </button>
                        </div>
                    </x-tools.section>

                    <x-tools.section title="Mes machines" data-role="custom-section" class="hidden">
                        <p class="text-xs text-slate-500 dark:text-slate-400">{{ __('Ajoutées dans ce navigateur. Elles restent utilisables ici en attendant leur validation dans la bibliothèque commune.') }}</p>
                        <ul class="divide-y divide-slate-200 dark:divide-slate-700 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" data-role="custom-list"></ul>
                    </x-tools.section>
                </div>

                {{-- Colonne Patch --}}
                <div class="lg:col-span-7 space-y-8">
                    <div class="hidden rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 p-4 text-sm text-red-800 dark:text-red-300" data-role="error-banner"></div>

                    <div class="grid grid-cols-3 gap-px rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <x-tools.stat label="Machines"><span data-result="fixture-count">0</span></x-tools.stat>
                        <x-tools.stat label="Canaux"><span data-result="channel-count">0</span></x-tools.stat>
                        <x-tools.stat label="Univers"><span data-result="universe-count">0</span></x-tools.stat>
                    </div>

                    <x-tools.section title="Remplissage des univers">
                        <div class="space-y-3" data-role="universes">
                            <p class="text-sm text-slate-500 dark:text-slate-400">{{ __('Aucune machine patchée pour l\'instant.') }}</p>
                        </div>
                    </x-tools.section>

                    <div class="hidden rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300" data-role="warnings"></div>

                    <x-tools.section title="Patch">
                        <div class="flex flex-wrap items-center justify-between gap-3">
                            <div class="flex items-center gap-2 text-sm" data-role="sort-options">
                                <span class="text-slate-500 dark:text-slate-400">{{ __('Trier par') }}</span>
                                <x-tools.option-button data-sort="address" active class="!px-3 !py-1.5">{{ __('Adresse') }}</x-tools.option-button>
                                <x-tools.option-button data-sort="number" class="!px-3 !py-1.5">{{ __('N°') }}</x-tools.option-button>
                            </div>
                            <button type="button" data-action="clear-patch" class="text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-800">{{ __('Vider le patch') }}</button>
                        </div>

                        <div class="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                            <table class="min-w-full text-sm">
                                <thead class="text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                                    <tr>
                                        <th class="px-3 py-2 w-16 sm:w-20">{{ __('N°') }}</th>
                                        <th class="px-3 py-2">{{ __('Machine') }}</th>
                                        <th class="hidden sm:table-cell px-3 py-2">{{ __('Mode') }}</th>
                                        <th class="px-3 py-2 w-20 sm:w-28">{{ __('Adresse') }}</th>
                                        <th class="px-3 py-2 w-24 sm:w-32">{{ __('Groupe') }}</th>
                                        <th class="px-2 py-2 w-8"><span class="sr-only">{{ __('Retirer') }}</span></th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60" data-role="patch-rows"></tbody>
                            </table>
                        </div>
                        <p class="text-xs text-slate-500 dark:text-slate-400">{{ __('N°, adresse et groupe se modifient directement dans le tableau. Adresse au format univers.adresse (1.001) ou absolue (513).') }}</p>
                    </x-tools.section>

                    <x-tools.section title="Exports">
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <x-tools.option-button data-action="export-pdf">{{ __('Feuille PDF') }}</x-tools.option-button>
                            <x-tools.option-button data-action="export-csv">{{ __('Tableur CSV') }}</x-tools.option-button>
                            <x-tools.option-button disabled title="{{ __('Bientôt disponible') }}">{{ __('grandMA3') }}</x-tools.option-button>
                            <x-tools.option-button disabled title="{{ __('Bientôt disponible') }}">{{ __('grandMA2') }}</x-tools.option-button>
                        </div>
                        <p class="text-xs text-slate-500 dark:text-slate-400">{{ __('Les exports grandMA2 et grandMA3 arrivent bientôt.') }}</p>
                    </x-tools.section>
                </div>
            </div>
        </div>

        {{-- Ajout d'une machine absente de la bibliothèque --}}
        <dialog data-role="fixture-dialog" class="w-[calc(100%-2rem)] max-w-lg rounded-2xl p-0 bg-white dark:bg-slate-800 text-slate-900 dark:text-white backdrop:bg-slate-900/60">
            <form class="space-y-4 p-6" data-role="fixture-form" novalidate>
                <h3 class="text-lg font-semibold">{{ __('Ajouter une machine') }}</h3>
                <p class="text-sm text-slate-500 dark:text-slate-400">{{ __('Elle est utilisable tout de suite dans ce navigateur, et proposée à MagScene pour la bibliothèque commune.') }}</p>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label for="new-fixture-manufacturer" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Marque') }}</label>
                        <input type="text" id="new-fixture-manufacturer" data-field="new-manufacturer" maxlength="100" placeholder="Robe"
                            class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                    </div>
                    <div>
                        <label for="new-fixture-model" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Modèle') }}</label>
                        <input type="text" id="new-fixture-model" data-field="new-model" maxlength="120" placeholder="MegaPointe"
                            class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                    </div>
                </div>

                <div class="space-y-2">
                    <div class="text-sm font-medium text-slate-700 dark:text-slate-300">{{ __('Modes (nom et nombre de canaux)') }}</div>
                    <div class="space-y-2" data-role="new-modes"></div>
                    <button type="button" data-action="add-mode" class="text-sm font-medium text-orange-600 hover:text-orange-700 dark:text-orange-400">{{ __('+ Ajouter un mode') }}</button>
                </div>

                <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <input type="checkbox" data-field="new-propose" checked class="rounded border-slate-300 text-orange-500 focus:ring-orange-500">
                    {{ __('Proposer cette machine pour la bibliothèque commune') }}
                </label>

                <p class="hidden text-sm text-red-600 dark:text-red-400" data-role="fixture-form-error"></p>

                <div class="flex justify-end gap-3">
                    <button type="button" data-action="close-fixture-form" class="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-600">{{ __('Annuler') }}</button>
                    <button type="submit" class="px-4 py-2 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Ajouter') }}</button>
                </div>
            </form>
        </dialog>
    </div>

    @push('scripts')
        @vite(['resources/js/tools/light/dmx-patch/ui.js'])
    @endpush
</x-app-layout>
