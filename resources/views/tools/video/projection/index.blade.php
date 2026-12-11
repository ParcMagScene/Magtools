<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Vidéo') }} <span class="text-slate-400 dark:text-slate-600">/</span> {{ __('Calcul de projection') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">

                {{-- Colonne Configuration --}}
                <div class="lg:col-span-5">
                    <x-tools.section title="Je connais">
                        <div class="grid grid-cols-2 gap-2" data-role="mode-options">
                            <x-tools.option-button data-mode="size" active>{{ __('La largeur d\'image') }}</x-tools.option-button>
                            <x-tools.option-button data-mode="distance">{{ __('La distance') }}</x-tools.option-button>
                        </div>

                        <div data-role="size-field">
                            <label for="image-width" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Largeur d\'image (m)') }}</label>
                            <input type="number" id="image-width" data-field="image-width" value="6" min="0" step="0.1" inputmode="decimal"
                                class="w-full py-3 text-lg font-semibold rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                        </div>
                        <div class="hidden" data-role="distance-field">
                            <label for="throw-distance" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Distance projecteur – écran (m)') }}</label>
                            <input type="number" id="throw-distance" data-field="throw-distance" value="12" min="0" step="0.5" inputmode="decimal"
                                class="w-full py-3 text-lg font-semibold rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                        </div>
                    </x-tools.section>

                    <x-tools.section title="Format de l'image">
                        <div class="grid grid-cols-3 gap-2" data-role="aspect-options">
                            <x-tools.option-button data-aspect="1.7778" active>16:9</x-tools.option-button>
                            <x-tools.option-button data-aspect="1.6">16:10</x-tools.option-button>
                            <x-tools.option-button data-aspect="1.3333">4:3</x-tools.option-button>
                        </div>
                    </x-tools.section>

                    <x-tools.section title="Optique">
                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label for="throw-min" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Ratio min') }}</label>
                                <input type="number" id="throw-min" data-field="throw-min" value="1.5" min="0" step="0.05" inputmode="decimal"
                                    class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                            </div>
                            <div>
                                <label for="throw-max" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Ratio max') }}</label>
                                <input type="number" id="throw-max" data-field="throw-max" value="2" min="0" step="0.05" inputmode="decimal"
                                    class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                            </div>
                        </div>
                        <p class="text-xs text-slate-500 dark:text-slate-400">
                            {{ __('Ratio de projection = distance ÷ largeur d\'image (indiqué sur la fiche de l\'optique). Optique fixe : même valeur en min et max.') }}
                        </p>
                    </x-tools.section>

                    <x-tools.section title="Luminosité">
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div class="sm:col-span-2">
                                <label for="ambient" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Ambiance') }}</label>
                                <select id="ambient" data-field="ambient"
                                    class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                                    <option value="100">{{ __('Salle noire (100 lux)') }}</option>
                                    <option value="250" selected>{{ __('Spectacle, peu de lumière parasite (250 lux)') }}</option>
                                    <option value="500">{{ __('Conférence, salle éclairée (500 lux)') }}</option>
                                    <option value="1000">{{ __('Extérieur de nuit / forte lumière (1 000 lux)') }}</option>
                                </select>
                            </div>
                            <div>
                                <label for="screen-gain" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Gain écran') }}</label>
                                <input type="number" id="screen-gain" data-field="screen-gain" value="1" min="0" step="0.1" inputmode="decimal"
                                    class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                            </div>
                        </div>
                    </x-tools.section>
                </div>

                {{-- Colonne Résultats --}}
                <div class="lg:col-span-7 space-y-8">
                    <div class="hidden flex items-start gap-3 rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 p-4 text-sm text-red-800 dark:text-red-300" data-role="error-banner">
                        <p data-role="error-message"></p>
                    </div>

                    <x-tools.section framed title="Vue de dessus">
                        <div class="w-full rounded-lg bg-slate-100 dark:bg-slate-900/60 p-2" data-role="visualization"></div>
                    </x-tools.section>

                    <x-tools.section title="Résultats">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-px rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <x-tools.stat label="Distance" data-role="range-stat"><span data-result="range">–</span></x-tools.stat>
                            <x-tools.stat label="Taille d'image (L × H)"><span data-result="size">–</span></x-tools.stat>
                            <x-tools.stat label="Diagonale"><span data-result="diagonal">–</span></x-tools.stat>
                            <x-tools.stat label="Lumens conseillés"><span data-result="lumens">–</span></x-tools.stat>
                        </div>
                        <p class="text-xs text-slate-500 dark:text-slate-400">
                            {{ __('Lumens ≈ surface de l\'image × éclairement visé ÷ gain de l\'écran : une estimation, à ajuster selon le contenu et la lumière de scène.') }}
                        </p>
                    </x-tools.section>
                </div>
            </div>
        </div>
    </div>

    @push('scripts')
        @vite(['resources/js/tools/video/projection/ui.js'])
    @endpush
</x-app-layout>
