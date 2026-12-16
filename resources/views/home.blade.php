<x-app-layout>
    <div class="py-10 sm:py-14">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

            {{-- Présentation --}}
            <section>
                <div class="max-w-2xl">
                    <p class="text-xs font-semibold uppercase tracking-widest text-orange-500">{{ __('MagScene') }}</p>
                    <h1 class="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">{{ __('Magscene Tools') }}</h1>
                    <p class="mt-3 text-base sm:text-lg text-slate-600 dark:text-slate-300">
                        {{ __('Les outils de l\'équipe technique : listes de prépa, plans de rack, calculs lumière, son et vidéo.') }}
                    </p>
                </div>
            </section>

            {{-- Outils par métier --}}
            <section class="space-y-4">
                <h2 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{{ __('Outils') }}</h2>

                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    @foreach ($departments as $department)
                        <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5">
                            <h3 class="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                                <span class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-500/10 text-orange-500">
                                    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                                        @switch($department['icon'])
                                            @case('light')
                                                <path stroke-linecap="round" stroke-linejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18" />
                                                @break
                                            @case('sound')
                                                <path stroke-linecap="round" stroke-linejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
                                                @break
                                            @case('prep')
                                                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                @break
                                            @default
                                                <path stroke-linecap="round" stroke-linejoin="round" d="M6 20.25h12m-7.5-3v3m3-3v3m-10.125-3h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125z" />
                                        @endswitch
                                    </svg>
                                </span>
                                {{ __($department['label']) }}
                            </h3>

                            <ul class="mt-4 divide-y divide-slate-200 dark:divide-slate-700">
                                @foreach ($department['tools'] as $tool)
                                    <li>
                                        <a href="{{ $tool['url'] }}" class="group flex items-center justify-between gap-3 py-3">
                                            <span>
                                                <span class="block text-sm font-medium text-slate-800 dark:text-slate-100 group-hover:text-orange-600 dark:group-hover:text-orange-400">{{ __($tool['name']) }}</span>
                                                <span class="block text-xs text-slate-500 dark:text-slate-400">{{ __($tool['description']) }}</span>
                                            </span>
                                            <span class="text-slate-300 dark:text-slate-600 group-hover:text-orange-500" aria-hidden="true">→</span>
                                        </a>
                                    </li>
                                @endforeach
                            </ul>
                        </div>
                    @endforeach
                </div>
            </section>
        </div>
    </div>
</x-app-layout>
