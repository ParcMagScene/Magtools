<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Vidéo') }} <span class="text-slate-400 dark:text-slate-600">/</span> {{ __('Débit des signaux') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">

                {{-- Colonne Configuration (options remplies par le JS depuis logic.js) --}}
                <div class="lg:col-span-5">
                    <x-tools.section title="Signal">
                        @foreach ([
                            'resolution' => 'Résolution',
                            'frame-rate' => 'Images par seconde',
                            'color-format' => 'Couleur',
                        ] as $field => $label)
                            <div>
                                <label for="{{ $field }}" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __($label) }}</label>
                                <select id="{{ $field }}" data-field="{{ $field }}"
                                    class="w-full py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-orange-500 focus:ring-orange-500"></select>
                            </div>
                        @endforeach
                    </x-tools.section>
                </div>

                {{-- Colonne Résultats --}}
                <div class="lg:col-span-7 space-y-8">
                    <x-tools.section title="Débit">
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-px rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <x-tools.stat label="En SDI"><span data-result="sdi">–</span></x-tools.stat>
                            <x-tools.stat label="En HDMI"><span data-result="hdmi">–</span></x-tools.stat>
                            <x-tools.stat label="Horloge pixel"><span data-result="clock">–</span></x-tools.stat>
                        </div>
                    </x-tools.section>

                    <x-tools.section title="Liaisons">
                        <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700" data-role="links"></div>
                        <p class="text-xs text-slate-500 dark:text-slate-400">
                            {{ __('Longueurs indicatives : elles dépendent beaucoup du câble, des connecteurs et du matériel. En SDI, le 4:4:4 demande deux fois le débit (double lien).') }}
                        </p>
                    </x-tools.section>
                </div>
            </div>
        </div>
    </div>

    @push('scripts')
        @vite(['resources/js/tools/video/signal-bandwidth/ui.js'])
    @endpush
</x-app-layout>
