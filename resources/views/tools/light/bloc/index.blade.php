<x-app-layout>
    <x-slot name="header">
        <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
                {{ __('Lumière') }} <span class="text-slate-400 dark:text-slate-600">/</span> {{ __('Bloc') }}
            </h2>
            <p class="text-sm text-slate-500 dark:text-slate-400" data-role="save-status">{{ __('Le spectacle en cours est gardé dans ce navigateur.') }}</p>
        </div>
    </x-slot>

    @php
        $inputClass = 'w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500';
        $segmentButton = 'rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 dark:text-slate-400 data-[selected=true]:bg-white data-[selected=true]:text-slate-900 data-[selected=true]:shadow-sm dark:data-[selected=true]:bg-slate-700 dark:data-[selected=true]:text-white';
        $secondaryButton = 'px-3 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-orange-400';
    @endphp

    <div class="py-6 sm:py-8" data-role="bloc"
        data-search-url="{{ route('outils.lumiere.dmx-patch.search') }}"
        data-propose-url="{{ route('outils.lumiere.dmx-patch.propose') }}"
        data-machines-url="{{ route('outils.lumiere.bloc.machines') }}"
        data-suggest-url="{{ route('outils.lumiere.bloc.suggest-power', '__ID__') }}">
        <div class="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

            {{-- Spectacle --}}
            <div class="flex flex-wrap items-end gap-3">
                <div class="flex-1 min-w-[14rem]">
                    <label for="show-name" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Spectacle') }}</label>
                    <input type="text" id="show-name" data-field="show-name" maxlength="120" placeholder="{{ __('Ex. Fréquence 2K26 · Grande scène') }}" class="{{ $inputClass }}">
                </div>
                <div class="flex flex-wrap gap-2">
                    <label for="show-saves" class="sr-only">{{ __('Spectacles enregistrés') }}</label>
                    <select id="show-saves" data-field="saves" class="{{ $inputClass }} !w-auto max-w-[16rem]"></select>
                    <button type="button" data-action="save-show" class="{{ $secondaryButton }}">{{ __('Enregistrer') }}</button>
                    <button type="button" data-action="new-show" class="{{ $secondaryButton }}">{{ __('Nouveau') }}</button>
                </div>
            </div>

            <div class="flex flex-wrap gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 p-1 w-fit max-w-full" data-role="tabs">
                <button type="button" data-tab="patch" data-selected="true" class="{{ $segmentButton }}">{{ __('Patch') }} · <span data-result="fixture-count">0</span></button>
                <button type="button" data-tab="places" data-selected="false" class="{{ $segmentButton }}">{{ __('Récap emplacements') }}</button>
                <button type="button" data-tab="blocks" data-selected="false" class="{{ $segmentButton }}">{{ __('Plan bloc') }} · <span data-result="block-count">0</span></button>
                <button type="button" data-tab="catalogue" data-selected="false" class="{{ $segmentButton }}">{{ __('Machines et conso') }}</button>
            </div>

            {{-- Patch --}}
            <section class="space-y-4" data-panel="patch">
                <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 sm:p-5 space-y-3">
                    <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{{ __('Ajouter des machines') }}</h3>
                    <div class="grid grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_5rem_7rem_auto] gap-3 items-end">
                        <div class="relative col-span-2 lg:col-span-1">
                            <label for="model-search" class="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">{{ __('Modèle (bibliothèque)') }}</label>
                            <input type="search" id="model-search" data-field="model-search" autocomplete="off" placeholder="{{ __('Marque ou modèle (ex. Robe Painte)') }}" class="{{ $inputClass }}">
                            <div class="hidden absolute z-30 mt-1 w-full max-h-80 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg" data-role="search-results"></div>
                        </div>
                        <div class="col-span-2 lg:col-span-1">
                            <label for="add-mode" class="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">{{ __('Mode DMX') }}</label>
                            <select id="add-mode" data-field="add-mode" class="{{ $inputClass }}" disabled><option>{{ __('Choisis d\'abord un modèle') }}</option></select>
                        </div>
                        <div>
                            <label for="add-quantity" class="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">{{ __('Quantité') }}</label>
                            <input type="number" id="add-quantity" data-field="add-quantity" value="1" min="1" max="200" class="{{ $inputClass }}">
                        </div>
                        <div>
                            <label for="add-place" class="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">{{ __('Emplacement') }}</label>
                            <select id="add-place" data-field="add-place" class="{{ $inputClass }}"></select>
                        </div>
                        <button type="button" data-action="add-fixtures" class="col-span-2 lg:col-span-1 px-5 py-2.5 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-40" disabled>{{ __('Ajouter') }}</button>
                    </div>
                    <p class="text-xs text-slate-500 dark:text-slate-400">
                        <span data-result="selected-model">{{ trans_choice(':count machine dans la bibliothèque.|:count machines dans la bibliothèque.', $fixtureCount) }}</span>
                        <button type="button" data-action="open-model-form" class="font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700">{{ __('Machine introuvable ? L\'ajouter') }}</button>
                    </p>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-3">
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" data-action="open-auto-address" class="{{ $secondaryButton }}">{{ __('Auto-adressage…') }}</button>
                        <div class="flex flex-wrap gap-2" data-role="patch-alerts"></div>
                    </div>
                    <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400" data-role="legend"></div>
                </div>

                <div class="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <table class="min-w-full text-sm">
                        <thead class="text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                            <tr>
                                <th class="px-2 py-2.5 w-16">{{ __('ID') }}</th>
                                <th class="px-2 py-2.5 min-w-[12rem]">{{ __('Modèle') }}</th>
                                <th class="px-2 py-2.5 min-w-[11rem]">{{ __('Mode DMX') }}</th>
                                <th class="px-2 py-2.5">{{ __('Canaux') }}</th>
                                <th class="px-2 py-2.5">{{ __('Empl.') }}</th>
                                <th class="px-2 py-2.5">{{ __('Univers') }}</th>
                                <th class="px-2 py-2.5">{{ __('Adresse') }}</th>
                                <th class="px-2 py-2.5">{{ __('Fin') }}</th>
                                <th class="px-2 py-2.5 min-w-[10rem]">{{ __('Notes') }}</th>
                                <th class="px-2 py-2.5 w-8"><span class="sr-only">{{ __('Retirer') }}</span></th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60" data-role="patch-rows"></tbody>
                    </table>
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400">{{ __('Tout se modifie dans le tableau. Changer de modèle vide le mode ; Fin = Adresse + Canaux − 1. Les lignes en conflit sont en rouge.') }}</p>
            </section>

            {{-- Récap par emplacement --}}
            <section class="hidden space-y-4" data-panel="places">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <p class="text-sm text-slate-500 dark:text-slate-400">{{ __('Un tableau par emplacement, trié par ID. Pour un PDF, choisis « Enregistrer au format PDF » dans la fenêtre d\'impression.') }}</p>
                    <button type="button" data-action="print-places" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Imprimer / PDF') }}</button>
                </div>
                <div class="overflow-x-auto rounded-2xl bg-white p-4 sm:p-6 text-slate-900" data-role="places-sheet"></div>
            </section>

            {{-- Plan bloc --}}
            <section class="hidden space-y-6" data-panel="blocks">
                <div class="flex flex-wrap items-end justify-between gap-3">
                    <div class="flex flex-wrap gap-2">
                        <button type="button" data-action="add-block" data-block-type="63" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('+ Bloc 63A tri') }}</button>
                        <button type="button" data-action="add-block" data-block-type="32" class="{{ $secondaryButton }}">{{ __('+ Bloc 32A tri') }}</button>
                        <button type="button" data-action="open-auto-bloc" class="px-4 py-2.5 rounded-xl text-sm font-semibold border border-orange-300 dark:border-orange-500/50 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-500/10">{{ __('⚡ Auto Bloc') }}</button>
                    </div>
                    <div class="flex flex-wrap items-end gap-3">
                        <div>
                            <label for="setting-voltage" class="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">{{ __('Tension (V)') }}</label>
                            <input type="number" id="setting-voltage" data-setting="voltage" min="100" max="400" step="1" class="{{ $inputClass }} !w-24">
                        </div>
                        <div>
                            <label for="setting-cosphi" class="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">{{ __('cos φ') }}</label>
                            <input type="number" id="setting-cosphi" data-setting="cosPhi" min="0.5" max="1" step="0.01" class="{{ $inputClass }} !w-24">
                        </div>
                        <div>
                            <label for="setting-margin" class="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1" title="{{ __('L\'Auto Bloc ne charge pas une prise au-delà de ce % de 16 A') }}">{{ __('Marge prise (%)') }}</label>
                            <input type="number" id="setting-margin" data-setting="socketMargin" min="10" max="100" step="5" class="{{ $inputClass }} !w-24">
                        </div>
                        <button type="button" data-action="print-blocks" class="{{ $secondaryButton }}">{{ __('Imprimer / PDF') }}</button>
                    </div>
                </div>

                <div class="hidden rounded-xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-sm text-slate-700 dark:text-slate-200" data-role="auto-report"></div>

                <p class="text-xs text-slate-500 dark:text-slate-400">{{ __('Sur une prise : des ID (« 3, 5 », « 3 5 12 », « 3-6 ») ou ce que tu veux, séparé par des virgules. Ajoute la conso d\'un élément externe en W ou kW : « Machine à fumée 1500W », « Console 1,2kW ». 🔒 : l\'Auto Bloc ne touche pas à la prise.') }}</p>

                <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start" data-role="blocks"></div>

                <x-tools.section framed title="Récap général">
                    <div data-role="summary"></div>
                </x-tools.section>
            </section>

            {{-- Machines et conso --}}
            <section class="hidden space-y-4" data-panel="catalogue">
                <p class="text-sm text-slate-500 dark:text-slate-400">{{ __('Les modèles du spectacle. Les modes et la conso viennent de la bibliothèque ; une conso manquante tapée ici sert tout de suite et est proposée à l\'admin. La couleur est propre au spectacle.') }}</p>
                <div class="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <table class="min-w-full text-sm">
                        <thead class="text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                            <tr>
                                <th class="px-3 py-2.5">{{ __('Couleur') }}</th>
                                <th class="px-3 py-2.5">{{ __('Modèle') }}</th>
                                <th class="px-3 py-2.5">{{ __('Modes (canaux)') }}</th>
                                <th class="px-3 py-2.5">{{ __('Conso') }}</th>
                                <th class="px-3 py-2.5">{{ __('Dans le patch') }}</th>
                                <th class="px-3 py-2.5"><span class="sr-only">{{ __('Actions') }}</span></th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60" data-role="catalogue-rows"></tbody>
                    </table>
                </div>
                <button type="button" data-action="open-model-form" class="text-sm font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700">{{ __('+ Machine absente de la bibliothèque') }}</button>
            </section>
        </div>

        {{-- Auto-adressage --}}
        <dialog data-role="auto-address-dialog" class="w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 bg-white dark:bg-slate-800 text-slate-900 dark:text-white backdrop:bg-slate-900/60">
            <form class="space-y-4 p-6" data-role="auto-address-form" novalidate>
                <h3 class="text-lg font-semibold">{{ __('Auto-adressage') }}</h3>
                <div>
                    <label for="start-universe" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Univers de départ') }}</label>
                    <input type="number" id="start-universe" data-field="start-universe" value="1" min="1" max="1024" class="w-28 py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                </div>
                <p class="text-sm text-slate-500 dark:text-slate-400" data-result="auto-address-message"></p>
                <div class="flex justify-end gap-3">
                    <button type="button" data-action="close-dialog" class="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-600">{{ __('Annuler') }}</button>
                    <button type="submit" class="px-4 py-2 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Remplacer les adresses') }}</button>
                </div>
            </form>
        </dialog>

        {{-- Auto Bloc --}}
        <dialog data-role="auto-bloc-dialog" class="w-[calc(100%-2rem)] max-w-lg rounded-2xl p-0 bg-white dark:bg-slate-800 text-slate-900 dark:text-white backdrop:bg-slate-900/60">
            <form class="space-y-4 p-6" data-role="auto-bloc-form" novalidate>
                <h3 class="text-lg font-semibold">{{ __('Auto Bloc') }}</h3>
                <p class="text-sm text-slate-500 dark:text-slate-400">{{ __('Branche les machines pas encore branchées, regroupées par emplacement puis par modèle, sur les phases les moins chargées. Un bloc qui a des emplacements cochés ne reçoit que ceux-là. Les machines sans conso ne sont pas placées.') }}</p>
                <div class="space-y-2 text-sm">
                    <label class="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3 cursor-pointer has-[:checked]:border-orange-500">
                        <input type="radio" name="auto-bloc-mode" value="complete" checked class="mt-0.5 text-orange-500 focus:ring-orange-500">
                        <span><b>{{ __('Compléter') }}</b><br><span class="text-slate-500 dark:text-slate-400">{{ __('Garde tout ce qui est déjà tapé, n\'utilise que les prises vides.') }}</span></span>
                    </label>
                    <label class="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3 cursor-pointer has-[:checked]:border-orange-500">
                        <input type="radio" name="auto-bloc-mode" value="redo" class="mt-0.5 text-orange-500 focus:ring-orange-500">
                        <span><b>{{ __('Tout refaire') }}</b><br><span class="text-slate-500 dark:text-slate-400">{{ __('Vide toutes les prises sauf les 🔒, puis répartit tout.') }}</span></span>
                    </label>
                </div>
                <div class="flex justify-end gap-3">
                    <button type="button" data-action="close-dialog" class="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-600">{{ __('Annuler') }}</button>
                    <button type="submit" class="px-4 py-2 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Répartir') }}</button>
                </div>
            </form>
        </dialog>

        {{-- Machine absente de la bibliothèque (ou modèle perso à modifier) --}}
        <dialog data-role="model-dialog" class="w-[calc(100%-2rem)] max-w-lg rounded-2xl p-0 bg-white dark:bg-slate-800 text-slate-900 dark:text-white backdrop:bg-slate-900/60">
            <form class="space-y-4 p-6" data-role="model-form" novalidate>
                <h3 class="text-lg font-semibold" data-result="model-dialog-title">{{ __('Ajouter une machine') }}</h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label for="custom-manufacturer" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Marque') }}</label>
                        <input type="text" id="custom-manufacturer" data-field="custom-manufacturer" maxlength="100" placeholder="Robe" class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                    </div>
                    <div>
                        <label for="custom-model" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Modèle') }}</label>
                        <input type="text" id="custom-model" data-field="custom-model" maxlength="120" placeholder="Painte" class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                    </div>
                    <div>
                        <label for="custom-power" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Conso (W)') }}</label>
                        <input type="number" id="custom-power" data-field="custom-power" min="1" max="20000" placeholder="370" class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                    </div>
                </div>
                <div class="space-y-2">
                    <div class="text-sm font-medium text-slate-700 dark:text-slate-300">{{ __('Modes (nom et nombre de canaux)') }}</div>
                    <div class="space-y-2" data-role="custom-modes"></div>
                    <button type="button" data-action="add-custom-mode" class="text-sm font-medium text-orange-600 hover:text-orange-700 dark:text-orange-400">{{ __('+ Ajouter un mode') }}</button>
                </div>
                <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300" data-role="custom-propose-row">
                    <input type="checkbox" data-field="custom-propose" checked class="rounded border-slate-300 text-orange-500 focus:ring-orange-500">
                    {{ __('Proposer cette machine pour la bibliothèque commune') }}
                </label>
                <p class="hidden text-sm text-red-600 dark:text-red-400" data-role="model-form-error"></p>
                <div class="flex justify-end gap-3">
                    <button type="button" data-action="close-dialog" class="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-600">{{ __('Annuler') }}</button>
                    <button type="submit" class="px-4 py-2 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Enregistrer') }}</button>
                </div>
            </form>
        </dialog>
    </div>

    @push('scripts')
        @vite(['resources/js/tools/light/bloc/ui.js'])
    @endpush
</x-app-layout>
