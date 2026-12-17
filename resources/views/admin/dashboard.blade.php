<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Administration') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            @if (session('status'))
                <div class="rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 text-green-700 dark:text-green-400 text-sm px-4 py-3">
                    {{ session('status') }}
                </div>
            @endif

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <a href="{{ route('admin.fixture-categories.index') }}"
                    class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 hover:border-orange-400 dark:hover:border-orange-500 transition duration-150 ease-in-out">
                    <div class="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-1">
                        {{ __('Lumière / Librairie Fixture') }}
                    </div>
                    <h3 class="text-base font-semibold text-slate-900 dark:text-white">
                        {{ __('Catégories de Fixtures') }}
                    </h3>
                    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {{ trans_choice(':count catégorie|:count catégories', $categoriesCount) }}
                    </p>
                </a>

                <a href="{{ route('admin.fixtures.index') }}"
                    class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 hover:border-orange-400 dark:hover:border-orange-500 transition duration-150 ease-in-out">
                    <div class="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-1">
                        {{ __('Lumière / Librairie Fixture') }}
                    </div>
                    <h3 class="text-base font-semibold text-slate-900 dark:text-white">
                        {{ __('Fixtures') }}
                    </h3>
                    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {{ trans_choice(':count fixture|:count fixtures', $fixturesCount) }}
                    </p>
                </a>

                <a href="{{ route('admin.rack-devices.index') }}"
                    class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 hover:border-orange-400 dark:hover:border-orange-500 transition duration-150 ease-in-out">
                    <div class="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-1">
                        {{ __('Son / Rack Builder') }}
                    </div>
                    <h3 class="text-base font-semibold text-slate-900 dark:text-white">
                        {{ __('Appareils rack') }}
                    </h3>
                    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {{ trans_choice(':count appareil|:count appareils', $rackDevicesCount) }}
                    </p>
                </a>

                <a href="{{ route('admin.prep-items.index') }}"
                    class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 hover:border-orange-400 dark:hover:border-orange-500 transition duration-150 ease-in-out">
                    <div class="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-1">
                        {{ __('Mes listes') }}
                    </div>
                    <h3 class="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                        {{ __('Matériel des listes') }}
                        @if ($prepUnclassifiedCount > 0)
                            <span class="rounded-full bg-slate-200 dark:bg-slate-700 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">{{ trans_choice(':count à classer|:count à classer', $prepUnclassifiedCount) }}</span>
                        @endif
                    </h3>
                    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {{ trans_choice(':count référence|:count références', $prepItemsCount) }}
                    </p>
                </a>

                <a href="{{ route('admin.gel-formats.index') }}"
                    class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 hover:border-orange-400 dark:hover:border-orange-500 transition duration-150 ease-in-out">
                    <div class="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-1">
                        {{ __('Mes listes / Gelats') }}
                    </div>
                    <h3 class="text-base font-semibold text-slate-900 dark:text-white">
                        {{ __('Formats de gélatine') }}
                    </h3>
                    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {{ trans_choice(':count format|:count formats', $gelFormatsCount) }}
                    </p>
                </a>

                <a href="{{ route('admin.conso.index') }}"
                    class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 hover:border-orange-400 dark:hover:border-orange-500 transition duration-150 ease-in-out">
                    <div class="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-1">
                        {{ __('Mes listes / Conso') }}
                    </div>
                    <h3 class="text-base font-semibold text-slate-900 dark:text-white">
                        {{ __('Types et références Conso') }}
                    </h3>
                    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {{ trans_choice(':count type|:count types', $consoTypesCount) }} · {{ trans_choice(':count référence|:count références', $consoReferencesCount) }}
                    </p>
                </a>

                <a href="{{ route('admin.dmx-fixtures.index') }}"
                    class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 hover:border-orange-400 dark:hover:border-orange-500 transition duration-150 ease-in-out">
                    <div class="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-1">
                        {{ __('Lumière / Patch DMX') }}
                    </div>
                    <h3 class="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                        {{ __('Machines du patch') }}
                        @if ($dmxPendingCount > 0)
                            <span class="rounded-full bg-orange-500 px-2 py-0.5 text-xs font-semibold text-white">{{ trans_choice(':count à valider|:count à valider', $dmxPendingCount) }}</span>
                        @endif
                    </h3>
                    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {{ trans_choice(':count machine|:count machines', $dmxFixturesCount) }}
                    </p>
                </a>
            </div>
        </div>
    </div>
</x-app-layout>
