<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Fixtures') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            @if (session('status'))
                <div class="rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 text-green-700 dark:text-green-400 text-sm px-4 py-3">
                    {{ session('status') }}
                </div>
            @endif

            <div class="flex justify-between items-center">
                <a href="{{ route('admin.dashboard') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">&larr; {{ __('Administration') }}</a>
                <a href="{{ route('admin.fixtures.create') }}" class="inline-flex items-center px-4 py-2 rounded-md text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition duration-150 ease-in-out">
                    {{ __('+ Nouvelle fixture') }}
                </a>
            </div>

            <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                @forelse ($fixtures as $fixture)
                    <div class="flex items-center justify-between px-6 py-4">
                        <div>
                            <div class="font-medium text-slate-900 dark:text-white">{{ $fixture->name }}</div>
                            <div class="text-sm text-slate-500 dark:text-slate-400">{{ $fixture->category->name }}</div>
                        </div>

                        <div class="flex items-center gap-3">
                            <a href="{{ route('outils.lumiere.fixture-library.show', $fixture) }}" target="_blank" class="text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                                {{ __('Voir') }}
                            </a>

                            <a href="{{ route('admin.fixtures.edit', $fixture) }}" class="text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400">
                                {{ __('Modifier') }}
                            </a>

                            <form method="POST" action="{{ route('admin.fixtures.destroy', $fixture) }}" onsubmit="return confirm('{{ __('Supprimer cette fixture et tous ses fichiers ?') }}');">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300">
                                    {{ __('Supprimer') }}
                                </button>
                            </form>
                        </div>
                    </div>
                @empty
                    <div class="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        {{ __('Aucune fixture pour le moment.') }}
                    </div>
                @endforelse
            </div>
        </div>
    </div>
</x-app-layout>
