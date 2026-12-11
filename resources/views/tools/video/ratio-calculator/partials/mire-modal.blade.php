{{-- Générateur de Mire LED — modal (données reprises du Calcul Ratio, aucune ressaisie). --}}
@php
    $outlineColors = ['orange' => '#f97316', 'blue' => '#3b82f6', 'green' => '#22c55e', 'red' => '#ef4444', 'violet' => '#8b5cf6', 'white' => '#ffffff'];
    $zoneColors = $outlineColors + ['cyan' => '#22d3ee'];
    $backgroundColors = ['black' => '#000000', 'dark-grey' => '#262626', 'grey' => '#6b7280', 'white' => '#ffffff'];
@endphp

<x-modal name="mire-generator" maxWidth="5xl" focusable>
    <div data-role="mire-modal" class="max-h-[85vh] overflow-y-auto p-4 sm:p-6">
        <div class="flex items-center justify-between mb-6">
            <h3 class="text-lg font-semibold text-slate-800 dark:text-slate-100">
                {{ __('Générateur de mire LED') }}
            </h3>
            <button type="button" x-on:click="$dispatch('close')" aria-label="{{ __('Fermer') }}"
                class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">

            {{-- COLONNE CONFIGURATION --}}
            <div class="space-y-6">

                <div>
                    <div class="text-xs font-semibold uppercase tracking-wide text-orange-500 mb-2">
                        {{ __("Format d'export") }}
                    </div>
                    <div class="grid grid-cols-2 gap-3" data-role="mire-export-mode">
                        <button type="button" data-value="wall" data-selected="true" class="option-button flex-col leading-tight">
                            <span>{{ __('Mur complet') }}</span>
                            <span class="text-xs font-normal opacity-80" data-result="mire-mode-wall-dims">–</span>
                        </button>
                        <button type="button" data-value="video-zone" data-selected="false" class="option-button flex-col leading-tight">
                            <span>{{ __('Zone vidéo uniquement') }}</span>
                            <span class="text-xs font-normal opacity-80" data-result="mire-mode-zone-dims">–</span>
                        </button>
                    </div>
                </div>

                <div class="pt-6 border-t border-slate-200 dark:border-slate-700">
                    <div class="text-xs font-semibold uppercase tracking-wide text-orange-500 mb-2">
                        {{ __('Format & zone vidéo') }}
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mb-4">
                        <div>
                            <div class="text-xs text-slate-500 dark:text-slate-400">{{ __('Mur') }}</div>
                            <div class="font-semibold text-slate-800 dark:text-slate-100" data-result="mire-info-wall">–</div>
                        </div>
                        <div>
                            <div class="text-xs text-slate-500 dark:text-slate-400">{{ __('Ratio') }}</div>
                            <div class="font-semibold text-slate-800 dark:text-slate-100" data-result="mire-info-ratio">–</div>
                        </div>
                        <div>
                            <div class="text-xs text-slate-500 dark:text-slate-400">{{ __('Zone vidéo') }}</div>
                            <div class="font-semibold text-slate-800 dark:text-slate-100" data-result="mire-info-zone">–</div>
                        </div>
                        <div>
                            <div class="text-xs text-slate-500 dark:text-slate-400">{{ __('Position') }}</div>
                            <div class="font-semibold text-slate-800 dark:text-slate-100" data-result="mire-info-position">–</div>
                        </div>
                    </div>

                    <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 mb-2">
                        <input type="checkbox" data-field="mire-show-zone" checked class="rounded border-slate-300 dark:border-slate-600 text-orange-500 focus:ring-orange-500 dark:bg-slate-700">
                        {{ __('Afficher la zone vidéo') }}
                    </label>
                    <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200" data-role="mire-crop-row">
                        <input type="checkbox" data-field="mire-show-crop" checked class="rounded border-slate-300 dark:border-slate-600 text-orange-500 focus:ring-orange-500 dark:bg-slate-700">
                        {{ __('Afficher les zones de crop') }}
                    </label>
                </div>

                <div class="pt-6 border-t border-slate-200 dark:border-slate-700">
                    <div class="text-xs font-semibold uppercase tracking-wide text-orange-500 mb-2">{{ __('Dalles') }}</div>

                    <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 mb-3">
                        <input type="checkbox" data-field="mire-numbering-enabled" checked class="rounded border-slate-300 dark:border-slate-600 text-orange-500 focus:ring-orange-500 dark:bg-slate-700">
                        {{ __('Afficher la numérotation') }}
                    </label>

                    <div class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ __('Style') }}</div>
                    <div class="grid grid-cols-3 gap-2 mb-4" data-role="mire-numbering-style">
                        <button type="button" data-value="numeric" data-selected="true" class="option-button !py-2 !text-xs">1, 2, 3</button>
                        <button type="button" data-value="coords" data-selected="false" class="option-button !py-2 !text-xs">A1, A2</button>
                        <button type="button" data-value="none" data-selected="false" class="option-button !py-2 !text-xs">{{ __('Désactivée') }}</button>
                    </div>

                    <div class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ __('Ordre') }}</div>
                    <div class="grid grid-cols-2 gap-2" data-role="mire-numbering-direction">
                        <button type="button" data-value="ltr-ttb" data-selected="true" class="option-button !py-2 !text-xs leading-tight">↳ {{ __('G→D, Haut→Bas') }}</button>
                        <button type="button" data-value="rtl-ttb" data-selected="false" class="option-button !py-2 !text-xs leading-tight">↲ {{ __('D→G, Haut→Bas') }}</button>
                        <button type="button" data-value="ltr-btt" data-selected="false" class="option-button !py-2 !text-xs leading-tight">{{ __('G→D, Bas→Haut') }}</button>
                        <button type="button" data-value="rtl-btt" data-selected="false" class="option-button !py-2 !text-xs leading-tight">{{ __('D→G, Bas→Haut') }}</button>
                    </div>
                </div>

                <div class="pt-6 border-t border-slate-200 dark:border-slate-700">
                    <div class="text-xs font-semibold uppercase tracking-wide text-orange-500 mb-2">
                        {{ __('Contours des dalles') }}
                    </div>

                    <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 mb-3">
                        <input type="checkbox" data-field="mire-outline-enabled" checked class="rounded border-slate-300 dark:border-slate-600 text-orange-500 focus:ring-orange-500 dark:bg-slate-700">
                        {{ __('Afficher les contours') }}
                    </label>

                    <div class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ __('Couleur') }}</div>
                    <div class="flex flex-wrap gap-2 mb-4" data-role="mire-outline-color">
                        @foreach ($outlineColors as $key => $hex)
                            <button type="button" data-value="{{ $key }}" data-selected="{{ $key === 'orange' ? 'true' : 'false' }}"
                                class="color-swatch border border-slate-300 dark:border-slate-600" style="background-color: {{ $hex }}"
                                aria-label="{{ ucfirst($key) }}"></button>
                        @endforeach
                    </div>

                    <div class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ __('Épaisseur') }}</div>
                    <div class="grid grid-cols-3 gap-2" data-role="mire-outline-width">
                        <button type="button" data-value="1" data-selected="true" class="option-button !py-2 !text-xs">1 px</button>
                        <button type="button" data-value="2" data-selected="false" class="option-button !py-2 !text-xs">2 px</button>
                        <button type="button" data-value="3" data-selected="false" class="option-button !py-2 !text-xs">3 px</button>
                    </div>
                </div>

                <div class="pt-6 border-t border-slate-200 dark:border-slate-700">
                    <div class="text-xs font-semibold uppercase tracking-wide text-orange-500 mb-2">
                        {{ __('Style de la mire') }}
                    </div>

                    <div class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ __('Couleur de fond') }}</div>
                    <div class="flex flex-wrap gap-2 mb-4" data-role="mire-background">
                        @foreach ($backgroundColors as $key => $hex)
                            <button type="button" data-value="{{ $key }}" data-selected="{{ $key === 'black' ? 'true' : 'false' }}"
                                class="color-swatch border border-slate-300 dark:border-slate-600" style="background-color: {{ $hex }}"
                                aria-label="{{ ucfirst($key) }}"></button>
                        @endforeach
                    </div>

                    <div class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ __('Couleur de la zone vidéo') }}</div>
                    <div class="flex flex-wrap gap-2" data-role="mire-zone-color">
                        @foreach ($zoneColors as $key => $hex)
                            <button type="button" data-value="{{ $key }}" data-selected="{{ $key === 'cyan' ? 'true' : 'false' }}"
                                class="color-swatch border border-slate-300 dark:border-slate-600" style="background-color: {{ $hex }}"
                                aria-label="{{ ucfirst($key) }}"></button>
                        @endforeach
                    </div>
                </div>

                <div class="pt-6 border-t border-slate-200 dark:border-slate-700">
                    <div class="text-xs font-semibold uppercase tracking-wide text-orange-500 mb-2">
                        {{ __('Informations techniques') }}
                    </div>

                    <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 mb-3">
                        <input type="checkbox" data-field="mire-info-show" checked class="rounded border-slate-300 dark:border-slate-600 text-orange-500 focus:ring-orange-500 dark:bg-slate-700">
                        {{ __('Afficher les informations') }}
                    </label>

                    <div class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ __('Position') }}</div>
                    <div class="grid grid-cols-2 gap-2 mb-4" data-role="mire-info-position">
                        <button type="button" data-value="top-left" data-selected="true" class="option-button !py-2 !text-xs">↖ {{ __('Haut gauche') }}</button>
                        <button type="button" data-value="top-right" data-selected="false" class="option-button !py-2 !text-xs">↗ {{ __('Haut droite') }}</button>
                        <button type="button" data-value="bottom-left" data-selected="false" class="option-button !py-2 !text-xs">↙ {{ __('Bas gauche') }}</button>
                        <button type="button" data-value="bottom-right" data-selected="false" class="option-button !py-2 !text-xs">↘ {{ __('Bas droite') }}</button>
                    </div>

                    <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                        <input type="checkbox" data-field="mire-center-marks" class="rounded border-slate-300 dark:border-slate-600 text-orange-500 focus:ring-orange-500 dark:bg-slate-700">
                        {{ __('Repères du centre') }}
                    </label>
                </div>

            </div>

            {{-- COLONNE APERÇU / INFORMATIONS / ACTIONS --}}
            <div class="space-y-4">

                <div class="rounded-xl overflow-hidden bg-black min-h-[180px] flex items-center justify-center" data-role="mire-preview"></div>

                <button type="button" data-action="mire-fullscreen"
                    class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 transition">
                    {{ __('👁 Aperçu en plein écran') }}
                </button>

                <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                    <div class="text-xs font-semibold uppercase tracking-wide text-orange-500">
                        {{ __("Informations de l'image générée") }}
                    </div>
                    <div class="flex items-center justify-between text-sm">
                        <span class="text-slate-500 dark:text-slate-400">{{ __('Résolution exacte') }}</span>
                        <span class="font-semibold text-slate-800 dark:text-slate-100" data-result="mire-resolution">–</span>
                    </div>
                    <div class="flex items-center justify-between text-sm">
                        <span class="text-slate-500 dark:text-slate-400">{{ __('Format') }}</span>
                        <span class="font-semibold text-slate-800 dark:text-slate-100">PNG</span>
                    </div>
                    <p class="text-xs text-emerald-600 dark:text-emerald-400 pt-1">
                        {{ __("✓ L'image sera générée exactement à la résolution sélectionnée, au pixel près.") }}
                    </p>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button type="button" data-action="mire-reset"
                        class="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 transition">
                        {{ __('↻ Réinitialiser') }}
                    </button>
                    <button type="button" data-action="mire-generate"
                        class="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition">
                        {{ __('⬇ Générer la mire') }}
                    </button>
                </div>

            </div>

        </div>
    </div>
</x-modal>

{{-- Aperçu plein écran : visuel uniquement, ne modifie jamais les dimensions exportées. --}}
<div data-role="mire-fullscreen-overlay" class="hidden fixed inset-0 z-[60] bg-black/90 p-6 flex items-center justify-center">
    <button type="button" data-role="mire-fullscreen-close" class="absolute top-4 right-4 text-white/70 hover:text-white transition" aria-label="{{ __('Fermer') }}">
        <svg class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
    </button>
    <div class="max-w-full max-h-full" data-role="mire-fullscreen-preview"></div>
</div>
