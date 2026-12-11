<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Lumière') }} <span class="text-slate-400 dark:text-slate-600">/</span> {{ __('Répartition sur pont') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">

                {{-- Colonne Configuration --}}
                <div class="lg:col-span-5">
                    <x-tools.section title="Pont">
                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label for="truss-length" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Longueur (m)') }}</label>
                                <input type="number" id="truss-length" data-field="truss-length" value="10" min="0" step="0.5" inputmode="decimal"
                                    class="w-full py-3 text-lg font-semibold rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                            </div>
                            <div>
                                <label for="fixture-count" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Machines') }}</label>
                                <input type="number" id="fixture-count" data-field="fixture-count" value="6" min="1" max="60" step="1"
                                    class="w-full py-3 text-lg font-semibold rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                            </div>
                        </div>
                    </x-tools.section>

                    <x-tools.section title="Marges">
                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label for="margin-jardin" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Jardin (m)') }}</label>
                                <input type="number" id="margin-jardin" data-field="margin-jardin" value="0.5" min="0" step="0.05" inputmode="decimal"
                                    class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                            </div>
                            <div>
                                <label for="margin-cour" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Cour (m)') }}</label>
                                <input type="number" id="margin-cour" data-field="margin-cour" value="0.5" min="0" step="0.05" inputmode="decimal"
                                    class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500">
                            </div>
                        </div>
                        <p class="text-xs text-slate-500 dark:text-slate-400">
                            {{ __('Distance entre le bout du pont et la première / dernière machine. La marge cour suit la marge jardin ; modifie-la ensuite pour une marge différente.') }}
                        </p>
                    </x-tools.section>

                    <x-tools.section title="Cotes depuis">
                        <div class="grid grid-cols-3 gap-2" data-role="reference-options">
                            <x-tools.option-button data-reference="jardin" active>{{ __('Jardin') }}</x-tools.option-button>
                            <x-tools.option-button data-reference="center">{{ __('Centre') }}</x-tools.option-button>
                            <x-tools.option-button data-reference="cour">{{ __('Cour') }}</x-tools.option-button>
                        </div>
                    </x-tools.section>
                </div>

                {{-- Colonne Résultats / Visualisation --}}
                <div class="lg:col-span-7 space-y-8">
                    <div class="hidden flex items-start gap-3 rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 p-4 text-sm text-red-800 dark:text-red-300" data-role="error-banner">
                        <svg class="h-5 w-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                        </svg>
                        <p data-role="error-message"></p>
                    </div>

                    <x-tools.section framed title="Visualisation (vu de la salle)">
                        <div class="w-full rounded-lg bg-slate-100 dark:bg-slate-900/60 px-2 py-4" data-role="visualization"></div>
                    </x-tools.section>

                    <x-tools.section title="Résultats">
                        <div class="grid grid-cols-2 gap-px rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <x-tools.stat label="Écartement entre machines"><span data-result="gap">–</span></x-tools.stat>
                            <x-tools.stat label="Longueur utile"><span data-result="usable">–</span></x-tools.stat>
                        </div>
                    </x-tools.section>

                    <x-tools.section title="Cotes des machines">
                        <p class="text-sm text-slate-500 dark:text-slate-400" data-result="reference-note"></p>
                        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2" data-role="positions"></div>
                    </x-tools.section>
                </div>
            </div>
        </div>
    </div>

    @push('scripts')
        @vite(['resources/js/tools/light/truss-spacing/ui.js'])
    @endpush
</x-app-layout>
