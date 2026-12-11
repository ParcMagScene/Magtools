<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Catégories de Fixtures') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            @if (session('status'))
                <div class="rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 text-green-700 dark:text-green-400 text-sm px-4 py-3">
                    {{ session('status') }}
                </div>
            @endif

            @if (session('error'))
                <div class="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-400 text-sm px-4 py-3">
                    {{ session('error') }}
                </div>
            @endif

            <div class="flex justify-between items-center">
                <a href="{{ route('admin.dashboard') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">&larr; {{ __('Administration') }}</a>
                <a href="{{ route('admin.fixture-categories.create') }}" class="inline-flex items-center px-4 py-2 rounded-md text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition duration-150 ease-in-out">
                    {{ __('+ Nouvelle catégorie') }}
                </a>
            </div>

            <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                @forelse ($categories as $category)
                    <div class="flex items-center justify-between px-6 py-4">
                        <div>
                            <div class="font-medium text-slate-900 dark:text-white">{{ $category->name }}</div>
                            <div class="text-sm text-slate-500 dark:text-slate-400">
                                {{ trans_choice(':count fixture|:count fixtures', $category->fixtures_count) }}
                            </div>
                        </div>

                        <div class="flex items-center gap-3">
                            <a href="{{ route('admin.fixture-categories.edit', $category) }}" class="text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400">
                                {{ __('Modifier') }}
                            </a>

                            <form method="POST" action="{{ route('admin.fixture-categories.destroy', $category) }}" onsubmit="return confirm('{{ __('Supprimer cette catégorie ?') }}');">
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
                        {{ __('Aucune catégorie pour le moment.') }}
                    </div>
                @endforelse
            </div>
        </div>
    </div>
</x-app-layout>
