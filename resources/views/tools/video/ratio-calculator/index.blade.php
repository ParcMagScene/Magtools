<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Vidéo') }} <span class="text-slate-400 dark:text-slate-600">/</span> {{ __('Calcul Ratio') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">

                {{-- Colonne Configuration --}}
                <div class="lg:col-span-5">

                    <x-tools.section title="Configurations enregistrées">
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

                    <x-tools.section title="Dimensions du mur">
                        <label for="wall-dimensions" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            {{ __('Largeur x Hauteur (m)') }}
                        </label>
                        <input type="text" inputmode="text" autocomplete="off" id="wall-dimensions" data-field="wall-dimensions" value="6x3" placeholder="{{ __('Ex : 4x3') }}"
                            class="w-full py-3 text-lg font-semibold rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                        <p class="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                            {{ __('Exemples : 4x3 • 5x2,5 • 6x3') }}
                        </p>
                    </x-tools.section>

                    <x-tools.section>
                        <details class="group">
                            <summary class="flex items-center justify-between cursor-pointer list-none text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                {{ __('Paramètres avancés') }}
                                <svg class="h-4 w-4 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                                </svg>
                            </summary>

                            <div class="mt-4 space-y-5">
                                <div>
                                    <span class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        {{ __('Taille d\'une dalle (m)') }}
                                    </span>
                                    <div class="flex items-center gap-2">
                                        <label for="panel-width" class="sr-only">{{ __('Largeur dalle') }}</label>
                                        <input type="number" id="panel-width" data-field="panel-width" value="0.5" step="0.05" min="0" placeholder="{{ __('Largeur') }}"
                                            class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                        <span class="shrink-0 text-slate-400 dark:text-slate-500 font-semibold" aria-hidden="true">×</span>
                                        <label for="panel-height" class="sr-only">{{ __('Hauteur dalle') }}</label>
                                        <input type="number" id="panel-height" data-field="panel-height" value="0.5" step="0.05" min="0" placeholder="{{ __('Hauteur') }}"
                                            class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                    </div>
                                </div>

                                <div>
                                    <span class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        {{ __('Résolution d\'une dalle (px)') }}
                                    </span>
                                    <div class="flex items-center gap-2">
                                        <label for="panel-resolution-width" class="sr-only">{{ __('Résolution horizontale dalle') }}</label>
                                        <input type="number" id="panel-resolution-width" data-field="panel-res-width" value="128" step="1" min="1" placeholder="{{ __('Largeur') }}"
                                            class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                        <span class="shrink-0 text-slate-400 dark:text-slate-500 font-semibold" aria-hidden="true">×</span>
                                        <label for="panel-resolution-height" class="sr-only">{{ __('Résolution verticale dalle') }}</label>
                                        <input type="number" id="panel-resolution-height" data-field="panel-res-height" value="128" step="1" min="1" placeholder="{{ __('Hauteur') }}"
                                            class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                                    </div>
                                </div>
                            </div>
                        </details>
                    </x-tools.section>

                    <x-tools.section title="Ratio cible">
                        <div class="grid grid-cols-3 gap-3" data-role="ratio-options">
                            <x-tools.option-button data-ratio="16:9" active>16:9</x-tools.option-button>
                            <x-tools.option-button data-ratio="4:3">4:3</x-tools.option-button>
                            <x-tools.option-button data-ratio="21:9">21:9</x-tools.option-button>
                            <x-tools.option-button data-ratio="1:1">1:1</x-tools.option-button>
                            <x-tools.option-button data-ratio="9:16">9:16</x-tools.option-button>
                            <x-tools.option-button data-ratio="custom">{{ __('Personnalisé') }}</x-tools.option-button>
                        </div>

                        <div class="hidden flex items-center gap-2" data-role="ratio-custom-fields">
                            <label for="ratio-custom-width" class="sr-only">{{ __('Largeur du ratio') }}</label>
                            <input type="number" id="ratio-custom-width" data-field="ratio-custom-width" step="0.01" min="0.01" placeholder="{{ __('Largeur') }}"
                                class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                            <span class="shrink-0 text-slate-400 dark:text-slate-500 font-semibold" aria-hidden="true">:</span>
                            <label for="ratio-custom-height" class="sr-only">{{ __('Hauteur du ratio') }}</label>
                            <input type="number" id="ratio-custom-height" data-field="ratio-custom-height" step="0.01" min="0.01" placeholder="{{ __('Hauteur') }}"
                                class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                        </div>
                    </x-tools.section>

                    <x-tools.section title="Base de calcul">
                        <div class="grid grid-cols-2 gap-3" data-role="base-options">
                            <x-tools.option-button data-base="width">
                                <span aria-hidden="true">↔</span> {{ __('Largeur') }}
                            </x-tools.option-button>
                            <x-tools.option-button data-base="height" active>
                                <span aria-hidden="true">↕</span> {{ __('Hauteur') }}
                            </x-tools.option-button>
                        </div>
                    </x-tools.section>

                    <x-tools.section title="Mode de crop">
                        <div class="grid grid-cols-2 gap-3" data-role="crop-mode-options">
                            <x-tools.option-button data-crop-mode="fit" active>{{ __('Zone dans le mur') }}</x-tools.option-button>
                            <x-tools.option-button data-crop-mode="fill">{{ __('Remplir le mur') }}</x-tools.option-button>
                        </div>
                        <p class="text-xs text-slate-500 dark:text-slate-400" data-role="crop-mode-help">
                            {{ __('Zone dans le mur : toute l\'image est visible, une partie du mur reste noire. Remplir le mur : tous les pixels du mur sont utilisés, l\'image est rognée dans l\'autre sens.') }}
                        </p>
                    </x-tools.section>

                    <x-tools.section title="Position de la zone vidéo">
                        <div class="grid grid-cols-3 gap-3" data-role="position-group" data-axis="width">
                            <x-tools.option-button data-position="gauche" data-position-role="start">
                                <span aria-hidden="true">←</span> {{ __('Gauche') }}
                            </x-tools.option-button>
                            <x-tools.option-button data-position="centre" data-position-role="center" active>
                                <span aria-hidden="true">⊙</span> {{ __('Centrée') }}
                            </x-tools.option-button>
                            <x-tools.option-button data-position="droite" data-position-role="end">
                                {{ __('Droite') }} <span aria-hidden="true">→</span>
                            </x-tools.option-button>
                        </div>

                        <div class="hidden grid grid-cols-3 gap-3" data-role="position-group" data-axis="height">
                            <x-tools.option-button data-position="haut" data-position-role="start">
                                <span aria-hidden="true">↑</span> {{ __('Haut') }}
                            </x-tools.option-button>
                            <x-tools.option-button data-position="centre" data-position-role="center" active>
                                <span aria-hidden="true">⊙</span> {{ __('Centrée') }}
                            </x-tools.option-button>
                            <x-tools.option-button data-position="bas" data-position-role="end">
                                {{ __('Bas') }} <span aria-hidden="true">↓</span>
                            </x-tools.option-button>
                        </div>
                    </x-tools.section>

                </div>

                {{-- Colonne Résultats / Visualisation --}}
                <div class="lg:col-span-7 space-y-8">

                    {{-- Avertissement non bloquant : dimension ajustée au nombre entier de dalles --}}
                    <div class="hidden flex items-start gap-3 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300" data-role="warning-banner">
                        <svg class="h-5 w-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p data-role="warning-message"></p>
                    </div>

                    {{-- Erreur bloquante : ratio incompatible avec la base, ratio personnalisé invalide, etc. --}}
                    <div class="hidden flex items-start gap-3 rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 p-4 text-sm text-red-800 dark:text-red-300" data-role="error-banner">
                        <svg class="h-5 w-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                        </svg>
                        <p data-role="error-message"></p>
                    </div>

                    <x-tools.section framed title="Visualisation" data-role="visualization">
                        <div class="w-full rounded-lg bg-slate-100 dark:bg-slate-900/60 p-2" data-role="visualization-canvas"></div>
                    </x-tools.section>

                    <x-tools.section title="Résultats" data-role="results">
                        <div class="grid grid-cols-2 sm:grid-cols-3 rounded-2xl border border-slate-200 dark:border-slate-700 divide-x divide-y sm:divide-y-0 divide-slate-200 dark:divide-slate-700 overflow-hidden">
                            <x-tools.stat label="Dalles (H × V)"><span data-result="grid">–</span></x-tools.stat>
                            <x-tools.stat label="Total dalles"><span data-result="grid-total">–</span></x-tools.stat>
                            <x-tools.stat label="Mur réel"><span data-result="wall-used">–</span></x-tools.stat>
                            <x-tools.stat label="Mur LED complet"><span data-result="native">–</span></x-tools.stat>
                            <x-tools.stat label="Zone vidéo"><span data-result="canvas">–</span></x-tools.stat>
                            <x-tools.stat label="Pixels retirés"><span data-result="crop-total">–</span></x-tools.stat>
                        </div>

                        <p class="text-sm font-medium text-slate-600 dark:text-slate-300" data-role="crop-detail"></p>
                    </x-tools.section>

                    <x-tools.section data-role="export-actions">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button type="button" data-action="generate-pdf" class="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition">
                                {{ __('📄 Générer le PDF') }}
                            </button>
                            <button type="button" data-action="generate-mire" class="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 border border-orange-300 dark:border-orange-500/50 hover:bg-orange-50 dark:hover:bg-orange-500/10 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition">
                                {{ __('🟧 Générer une mire') }}
                            </button>
                        </div>
                    </x-tools.section>

                </div>
            </div>
        </div>
    </div>

    @include('tools.video.ratio-calculator.partials.mire-modal')

    @push('scripts')
        @vite(['resources/js/tools/video/ratio-calculator/ui.js'])
    @endpush
</x-app-layout>


