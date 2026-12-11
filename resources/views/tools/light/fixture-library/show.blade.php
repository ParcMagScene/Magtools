<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            <a href="{{ route('outils.lumiere.fixture-library.index') }}" class="hover:text-orange-600 dark:hover:text-orange-400">{{ __('Librairie Fixture') }}</a>
            <span class="text-slate-400 dark:text-slate-600">/</span> {{ $fixture->name }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 space-y-4">
                <div class="flex items-start gap-4">
                    @if ($fixture->image)
                        <img src="{{ $fixture->imageUrl() }}" alt="{{ $fixture->name }}" class="h-24 w-24 object-cover rounded-xl shrink-0">
                    @endif
                    <div>
                        <div class="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-1">
                            {{ $fixture->category->name }}
                        </div>
                        <h1 class="text-xl font-bold text-slate-900 dark:text-white">{{ $fixture->name }}</h1>
                    </div>
                </div>

                @if ($fixture->description)
                    <p class="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">{{ $fixture->description }}</p>
                @endif
            </div>

            <div>
                <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
                    {{ __('Fichiers associés') }}
                </h3>

                <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                    @forelse ($fixture->files as $file)
                        <div class="flex items-center justify-between px-4 py-3">
                            {{-- Extension masquée à l'affichage uniquement : le nom/chemin réel stocké n'est pas modifié --}}
                            <span class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ pathinfo($file->original_name, PATHINFO_FILENAME) }}</span>
                            <a href="{{ route('outils.lumiere.fixture-library.download', [$fixture, $file]) }}"
                                class="shrink-0 inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600 transition duration-150 ease-in-out">
                                {{ __('Télécharger') }}
                            </a>
                        </div>
                    @empty
                        <div class="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                            {{ __('Aucun fichier disponible pour cette fixture.') }}
                        </div>
                    @endforelse
                </div>
            </div>
        </div>
    </div>
</x-app-layout>
