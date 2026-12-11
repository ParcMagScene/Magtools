<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Son') }} <span class="text-slate-400 dark:text-slate-600">/</span> {{ __('Rack Builder') }}
        </h2>
    </x-slot>

    <script type="application/json" data-role="rack-builder-data">@json(['devices' => $devices, 'categories' => $categories])</script>

    <div class="py-6 sm:py-8">
        {{-- Pleine largeur : le rack est l'élément principal de la page --}}
        <div class="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10">

                {{-- Colonne latérale : bibliothèque fixe et défilante, pour glisser les appareils sans quitter le rack des yeux --}}
                <aside id="bibliotheque" class="scroll-mt-4 order-2 lg:order-1 lg:col-span-4 xl:col-span-3 lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:pr-2">
                    <x-tools.section title="Bibliothèque">
                        <div class="flex flex-col sm:flex-row lg:flex-col gap-2">
                            <label for="library-search" class="sr-only">{{ __('Rechercher un appareil') }}</label>
                            <input type="search" id="library-search" data-field="library-search" placeholder="{{ __('Rechercher (ULXD4, Sennheiser…)') }}" autocomplete="off"
                                class="flex-1 min-w-0 py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                            <label for="library-category" class="sr-only">{{ __('Catégorie') }}</label>
                            <select id="library-category" data-field="library-category"
                                class="w-full sm:w-36 lg:w-full shrink-0 py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                <option value="">{{ __('Toutes') }}</option>
                                @foreach ($categories as $category)
                                    <option value="{{ $category['value'] }}">{{ $category['label'] }}</option>
                                @endforeach
                            </select>
                        </div>

                        <p class="text-xs text-slate-500 dark:text-slate-400">
                            {{ __('Glisse un appareil dans le rack, ou clique sur + pour le placer au premier U libre.') }}
                        </p>

                        <div class="max-h-[28rem] lg:max-h-none overflow-y-auto lg:overflow-visible -mx-1 px-1 space-y-4" data-role="library-list"></div>
                    </x-tools.section>

                    <x-tools.section>
                        <details class="group">
                            <summary class="flex items-center justify-between cursor-pointer list-none text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                {{ __('Appareil personnalisé') }}
                                <svg class="h-4 w-4 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                                </svg>
                            </summary>

                            <div class="mt-4 space-y-3">
                                <div class="grid grid-cols-2 gap-3">
                                    <div>
                                        <label for="custom-brand" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Marque') }}</label>
                                        <input type="text" id="custom-brand" data-field="custom-brand" maxlength="40" placeholder="Wisycom"
                                            class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                    </div>
                                    <div>
                                        <label for="custom-model" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Modèle') }}</label>
                                        <input type="text" id="custom-model" data-field="custom-model" maxlength="40" placeholder="MRK980"
                                            class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                    </div>
                                </div>
                                <div class="grid grid-cols-3 gap-3 items-end">
                                    <div>
                                        <label for="custom-units" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Hauteur (U)') }}</label>
                                        <input type="number" id="custom-units" data-field="custom-units" value="1" min="1" max="20"
                                            class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                    </div>
                                    <div>
                                        <label for="custom-category" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Type') }}</label>
                                        <select id="custom-category" data-field="custom-category"
                                            class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                            @foreach ($categories as $category)
                                                <option value="{{ $category['value'] }}">{{ $category['label'] }}</option>
                                            @endforeach
                                        </select>
                                    </div>
                                    <div>
                                        <label for="custom-color" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Couleur') }}</label>
                                        <input type="color" id="custom-color" data-field="custom-color" value="#1f2937"
                                            class="block h-[42px] w-full rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800">
                                    </div>
                                </div>
                                <label class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                                    <input type="checkbox" data-field="custom-half" class="rounded border-slate-300 text-orange-500 focus:ring-orange-500">
                                    {{ __('Demi-largeur (½ rack, 1U)') }}
                                </label>
                                <button type="button" data-action="custom-add"
                                    class="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 border border-orange-300 dark:border-orange-500/50 hover:bg-orange-50 dark:hover:bg-orange-500/10 transition">
                                    {{ __('+ Ajouter au rack') }}
                                </button>
                            </div>
                        </details>
                    </x-tools.section>
                </aside>

                <div class="order-1 lg:order-2 lg:col-span-8 xl:col-span-9 min-w-0 space-y-8">
                    {{-- Onglets des racks du projet + création (vide ou depuis un modèle) --}}
                    <div class="flex flex-wrap items-center gap-2">
                        <div class="flex flex-wrap gap-2" data-role="rack-tabs"></div>
                        <div class="relative">
                            <button type="button" data-action="rack-add-menu" aria-haspopup="true" aria-expanded="false"
                                class="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-dashed border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 transition">
                                {{ __('+ Rack') }}
                            </button>
                            <div class="hidden absolute left-0 top-full z-30 mt-2 w-64 rounded-xl bg-white dark:bg-slate-800 shadow-lg ring-1 ring-black/5 dark:ring-white/10 py-1" data-role="rack-add-options"></div>
                        </div>
                    </div>

                    <div class="hidden flex items-start gap-3 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300" data-role="warning-banner">
                        <svg class="h-5 w-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p data-role="warning-message"></p>
                    </div>

                    {{-- Vérifications (profondeur, surcharge électrique, fréquences) : visibles seulement s'il y a un problème --}}
                    <div class="hidden rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 p-4 text-sm text-red-800 dark:text-red-300" data-role="issues">
                        <div class="font-semibold mb-1">{{ __('Vérifications') }}</div>
                        <ul class="list-disc pl-5 space-y-1" data-role="issues-list"></ul>
                    </div>

                    <x-tools.section framed>
                        <div class="flex flex-wrap items-center justify-between gap-3">
                            <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" data-result="rack-title">{{ __('Rack HF') }}</h3>
                            <div class="flex gap-2" data-role="view-options">
                                <x-tools.option-button data-view="front" class="!px-3 !py-2 text-xs">{{ __('Avant') }}</x-tools.option-button>
                                <x-tools.option-button data-view="rear" class="!px-3 !py-2 text-xs">{{ __('Arrière') }}</x-tools.option-button>
                                <x-tools.option-button data-view="both" class="!px-3 !py-2 text-xs" active>{{ __('Les deux') }}</x-tools.option-button>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6" data-role="rack-views">
                            <div data-face-container="front"></div>
                            <div data-face-container="rear"></div>
                        </div>

                        <p class="text-xs text-slate-500 dark:text-slate-400">
                            {{ __('Glisse un appareil sur la vue arrière pour le fixer sur les rails arrière. Clique sur un appareil pour le sélectionner, glisse-le pour le déplacer ; Suppr le retire.') }}
                        </p>
                    </x-tools.section>


                    {{-- Sous le rack : réglages, appareil sélectionné, résultats --}}
                    <div class="grid grid-cols-1 xl:grid-cols-3 gap-8 xl:gap-10 items-start">
                        <div>
                            <x-tools.section title="Projet">
                                <div>
                                    <label for="project-name" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Nom du projet (facultatif)') }}</label>
                                    <input type="text" id="project-name" data-field="project-name" maxlength="60" placeholder="{{ __('Ex : Festival 2026 – Grande scène') }}" autocomplete="off"
                                        class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                </div>

                                <div>
                                    <label for="project-comment" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Commentaire (facultatif)') }}</label>
                                    <textarea id="project-comment" data-field="project-comment" rows="3" maxlength="1000" placeholder="{{ __('Ex : Prévoir 2 antennes actives en façade, alimentation sur ligne dédiée…') }}"
                                        class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500"></textarea>
                                    <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ __('Imprimé en haut de la première page du PDF.') }}</p>
                                </div>

                                <div class="flex gap-2">
                                    <select data-field="preset-select"
                                        class="flex-1 min-w-0 py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                        <option value="">{{ __('Choisir une configuration…') }}</option>
                                    </select>
                                    <button type="button" data-action="preset-save"
                                        class="shrink-0 inline-flex items-center justify-center px-4 py-3 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 border border-orange-300 dark:border-orange-500/50 hover:bg-orange-50 dark:hover:bg-orange-500/10 transition">
                                        {{ __('+ Sauvegarder') }}
                                    </button>
                                </div>

                                <div class="hidden mt-3 flex items-center gap-2" data-role="preset-save-form">
                                    <input type="text" data-field="preset-name" maxlength="60" placeholder="{{ __('Nom de la configuration') }}"
                                        class="flex-1 min-w-0 py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                    <button type="button" data-action="preset-save-confirm"
                                        class="shrink-0 px-3 py-2.5 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition">
                                        {{ __('Valider') }}
                                    </button>
                                    <button type="button" data-action="preset-save-cancel"
                                        class="shrink-0 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition">
                                        {{ __('Annuler') }}
                                    </button>
                                </div>

                                <div class="hidden mt-2 flex items-center gap-4 text-xs" data-role="preset-manage">
                                    <button type="button" data-action="preset-update" class="font-medium text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 transition">
                                        {{ __('Mettre à jour') }}
                                    </button>
                                    <button type="button" data-action="preset-delete" class="font-medium text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition">
                                        {{ __('Supprimer') }}
                                    </button>
                                </div>
                            </x-tools.section>
                            <x-tools.section title="Rack">
                                <div class="grid grid-cols-3 gap-3">
                                    <div class="col-span-2">
                                        <label for="rack-name" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Nom') }}</label>
                                        <input type="text" id="rack-name" data-field="rack-name" maxlength="60" value="Rack HF" autocomplete="off"
                                            class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                    </div>
                                    <div>
                                        <label for="rack-units" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Hauteur (U)') }}</label>
                                        <input type="number" id="rack-units" data-field="rack-units" value="12" min="1" max="48" step="1"
                                            class="w-full py-3 text-lg font-semibold rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                    </div>
                                </div>
                                <div class="flex flex-wrap gap-2" data-role="rack-size-options">
                                    @foreach ([4, 6, 8, 10, 12, 16, 20] as $size)
                                        <button type="button" data-rack-size="{{ $size }}"
                                            class="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 transition">
                                            {{ $size }}U
                                        </button>
                                    @endforeach
                                </div>

                                <details class="group rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3">
                                    <summary class="flex items-center justify-between cursor-pointer list-none text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {{ __('Options du rack') }}
                                        <svg class="h-4 w-4 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                            <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </summary>

                                    <div class="mt-4 space-y-4">
                                        <div class="grid grid-cols-2 gap-3">
                                            <div>
                                                <label for="rack-depth" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Profondeur utile (mm)') }}</label>
                                                <input type="number" id="rack-depth" data-field="rack-depth" min="0" max="2000" step="10" placeholder="{{ __('Ex : 450') }}"
                                                    class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                            </div>
                                            <div>
                                                <label for="rack-power-lines" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Lignes 16 A') }}</label>
                                                <input type="number" id="rack-power-lines" data-field="rack-power-lines" min="0" max="12" step="1" placeholder="0"
                                                    class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                            </div>
                                        </div>
                                        <p class="text-xs text-slate-500 dark:text-slate-400">
                                            {{ __('Profondeur : signale les appareils trop profonds (avant + arrière cumulés). Lignes : active le bilan électrique, chaque appareil est ensuite assigné à une ligne.') }}
                                        </p>
                                        <div class="flex flex-wrap gap-4 text-xs">
                                            <button type="button" data-action="rack-duplicate" class="font-medium text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 transition">
                                                {{ __('Dupliquer ce rack') }}
                                            </button>
                                            <button type="button" data-action="rack-delete" class="font-medium text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 disabled:cursor-not-allowed transition">
                                                {{ __('Supprimer ce rack') }}
                                            </button>
                                        </div>
                                    </div>
                                </details>
                            </x-tools.section>
                        </div>

                        <div>
                            <x-tools.section framed title="Appareil sélectionné">
                                <p class="text-sm text-slate-500 dark:text-slate-400" data-role="selection-empty">{{ __('Clique sur un appareil dans le rack pour le déplacer, l\'étiqueter ou le retirer.') }}</p>
                                <div class="hidden space-y-4" data-role="selection-panel">
                                    <div class="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <div class="text-lg font-semibold text-slate-900 dark:text-white" data-result="selection-name"></div>
                                            <div class="text-sm text-slate-500 dark:text-slate-400" data-result="selection-position"></div>
                                        </div>
                                        <div class="flex flex-wrap gap-2">
                                            <button type="button" data-action="selection-up" title="{{ __('Monter') }}" class="px-3 py-2 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 disabled:opacity-40 disabled:cursor-not-allowed transition">↑</button>
                                            <button type="button" data-action="selection-down" title="{{ __('Descendre') }}" class="px-3 py-2 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 disabled:opacity-40 disabled:cursor-not-allowed transition">↓</button>
                                            <button type="button" data-action="selection-side" title="{{ __('Changer de côté') }}" class="px-3 py-2 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 disabled:opacity-40 disabled:cursor-not-allowed transition">⇆</button>
                                            <button type="button" data-action="selection-mount" class="px-3 py-2 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 disabled:opacity-40 disabled:cursor-not-allowed transition">{{ __('Passer en face arrière') }}</button>
                                            <button type="button" data-action="selection-duplicate" class="px-3 py-2 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 transition">{{ __('Dupliquer') }}</button>
                                            <button type="button" data-action="selection-remove" class="px-3 py-2 rounded-lg text-sm font-semibold border border-red-200 dark:border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition">{{ __('Retirer') }}</button>
                                        </div>
                                    </div>
                                    <div>
                                        <label for="selection-label" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Étiquette (affichée en façade)') }}</label>
                                        <input type="text" id="selection-label" data-field="selection-label" maxlength="30" placeholder="{{ __('Ex : HF 1-4, Chant lead…') }}" autocomplete="off"
                                            class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                    </div>
                                    <div class="hidden" data-role="selection-line-field">
                                        <label for="selection-line" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Ligne électrique') }}</label>
                                        <select id="selection-line" data-field="selection-line"
                                            class="w-full sm:w-48 py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500"></select>
                                    </div>
                                </div>
                            </x-tools.section>
                        </div>

                        <div class="space-y-8">
                            <x-tools.section title="Résultats">
                                <div class="grid grid-cols-2 gap-px rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                    <x-tools.stat label="U occupés"><span data-result="used-units">–</span></x-tools.stat>
                                    <x-tools.stat label="U libres"><span data-result="free-units">–</span></x-tools.stat>
                                    <x-tools.stat label="Appareils"><span data-result="device-count">–</span></x-tools.stat>
                                    <x-tools.stat label="Poids"><span data-result="weight">–</span></x-tools.stat>
                                    <x-tools.stat label="Consommation"><span data-result="power">–</span></x-tools.stat>
                                    <x-tools.stat label="Profondeur max"><span data-result="depth">–</span></x-tools.stat>
                                </div>
                                <p class="text-xs text-slate-500 dark:text-slate-400 hidden" data-role="missing-data-note">
                                    {{ __('« ≥ » : certains appareils n\'ont pas de poids ou de consommation renseignés.') }}
                                </p>
                            </x-tools.section>

                            <x-tools.section title="Liste du matériel">
                                <div class="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                                    <table class="w-full text-sm">
                                        <thead class="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                            <tr>
                                                <th class="px-4 py-2.5 text-right w-14">{{ __('Qté') }}</th>
                                                <th class="px-4 py-2.5 text-left">{{ __('Appareil') }}</th>
                                                <th class="px-4 py-2.5 text-right">{{ __('Hauteur') }}</th>
                                            </tr>
                                        </thead>
                                        <tbody class="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100" data-role="material-list"></tbody>
                                    </table>
                                </div>
                            </x-tools.section>
                            <x-tools.section>
                                <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-3">
                                    <button type="button" data-action="generate-pdf" class="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition">
                                        {{ __('📄 PDF du projet') }}
                                    </button>
                                    <button type="button" data-action="export-png" class="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 border border-orange-300 dark:border-orange-500/50 hover:bg-orange-50 dark:hover:bg-orange-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition">
                                        {{ __('🖼 Image PNG du rack') }}
                                    </button>
                                    <button type="button" data-action="share-link" class="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 border border-orange-300 dark:border-orange-500/50 hover:bg-orange-50 dark:hover:bg-orange-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition">
                                        {{ __('🔗 Copier le lien de partage') }}
                                    </button>
                                    <button type="button" data-action="clear-rack" class="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:border-red-300 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 disabled:cursor-not-allowed transition">
                                        {{ __('Vider le rack') }}
                                    </button>
                                </div>
                                <p class="hidden text-sm text-emerald-600 dark:text-emerald-400" data-role="share-feedback"></p>
                            </x-tools.section>
                        </div>
                    </div>

                    <x-tools.section class="hidden" title="Bilan électrique (16 A / 230 V par ligne)" data-role="power-section">
                        <div class="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                            <table class="w-full text-sm">
                                <thead class="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    <tr>
                                        <th class="px-4 py-2.5 text-left">{{ __('Ligne') }}</th>
                                        <th class="px-4 py-2.5 text-right">{{ __('Appareils') }}</th>
                                        <th class="px-4 py-2.5 text-right">{{ __('Puissance') }}</th>
                                        <th class="px-4 py-2.5 text-right">{{ __('Courant') }}</th>
                                        <th class="px-4 py-2.5 text-left w-1/3">{{ __('Charge') }}</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100" data-role="power-list"></tbody>
                            </table>
                        </div>
                    </x-tools.section>

                    <x-tools.section class="hidden" title="Plan de fréquences" data-role="frequency-section">
                        <p class="text-xs text-slate-500 dark:text-slate-400">
                            {{ __('Facultatif. Tous les micros HF et ears du projet ; la fréquence et le nom s\'affichent sur l\'écran de l\'appareil.') }}
                        </p>
                        <div class="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
                            <table class="w-full text-sm min-w-[36rem]">
                                <thead class="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    <tr>
                                        <th class="px-3 py-2.5 text-left">{{ __('Appareil') }}</th>
                                        <th class="px-3 py-2.5 text-left">{{ __('Canal') }}</th>
                                        <th class="px-3 py-2.5 text-left">{{ __('Nom') }}</th>
                                        <th class="px-3 py-2.5 text-left">{{ __('Fréquence (MHz)') }}</th>
                                        <th class="px-3 py-2.5 text-left">{{ __('Groupe') }}</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100" data-role="frequency-list"></tbody>
                            </table>
                        </div>
                    </x-tools.section>

                    <x-tools.section>
                        <details class="group">
                            <summary class="flex items-center justify-between cursor-pointer list-none text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                {{ __('Câblage estimé') }}
                                <svg class="h-4 w-4 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                                </svg>
                            </summary>
                            <div class="mt-4 space-y-3">
                                <p class="text-xs text-slate-500 dark:text-slate-400">
                                    {{ __('Ordre de grandeur déduit du type de chaque appareil (sorties audio, antennes, réseau, alimentation) : à ajuster selon les modèles réels.') }}
                                </p>
                                <div class="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6 gap-px rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-700 overflow-hidden" data-role="cabling-list"></div>
                            </div>
                        </details>
                    </x-tools.section>

                </div>
            </div>
        </div>
    </div>

    {{-- Téléphone / tablette : la bibliothèque est sous le rack, ce bouton y mène directement --}}
    <a href="#bibliotheque" class="lg:hidden fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-500/30 hover:bg-orange-600 transition">
        {{ __('+ Appareil') }}
    </a>

    <dialog data-role="confirm-dialog" class="w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-xl ring-1 ring-black/10 dark:ring-white/10 backdrop:bg-slate-900/60">
        <div class="p-6">
            <div class="flex items-start gap-3">
                <svg class="h-6 w-6 shrink-0 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                <div>
                    <h3 class="text-base font-semibold text-slate-900 dark:text-white" data-result="confirm-title"></h3>
                    <p class="mt-1 text-sm text-slate-600 dark:text-slate-300" data-result="confirm-message"></p>
                </div>
            </div>
        </div>
        <div class="flex justify-end gap-2 px-6 pb-6">
            <button type="button" data-action="confirm-cancel" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                {{ __('Annuler') }}
            </button>
            <button type="button" data-action="confirm-continue" data-danger="false" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 data-[danger=true]:bg-red-600 data-[danger=true]:hover:bg-red-700 transition">
                {{ __('Continuer') }}
            </button>
        </div>
    </dialog>

    @push('scripts')
        @vite(['resources/js/tools/sound/rack-builder/ui.js'])
    @endpush
</x-app-layout>
