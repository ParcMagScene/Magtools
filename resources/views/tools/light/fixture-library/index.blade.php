<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Lumière') }} <span class="text-slate-400 dark:text-slate-600">/</span> {{ __('Librairie Fixture') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

            {{-- Filtre par catégorie --}}
            <div class="flex flex-wrap gap-2">
                <a href="{{ route('outils.lumiere.fixture-library.index') }}"
                    class="px-3 py-1.5 rounded-full text-sm font-medium transition duration-150 ease-in-out {{ is_null($selectedCategoryId) ? 'bg-orange-500 text-white' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-orange-400' }}">
                    {{ __('Toutes') }}
                </a>
                @foreach ($categories as $category)
                    <a href="{{ route('outils.lumiere.fixture-library.index', ['categorie' => $category->id]) }}"
                        class="px-3 py-1.5 rounded-full text-sm font-medium transition duration-150 ease-in-out {{ $selectedCategoryId === $category->id ? 'bg-orange-500 text-white' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-orange-400' }}">
                        {{ $category->name }}
                    </a>
                @endforeach
            </div>

            @foreach ($categories as $category)
                @continue($selectedCategoryId && $selectedCategoryId !== $category->id)

                <div>
                    <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
                        {{ $category->name }}
                    </h3>

                    @if ($category->fixtures->isEmpty())
                        <p class="text-sm text-slate-400 dark:text-slate-500 italic">
                            {{ __('Aucune fixture dans cette catégorie pour le moment.') }}
                        </p>
                    @else
                        <div class="flex flex-wrap gap-2">
                            @foreach ($category->fixtures as $fixture)
                                <a href="{{ route('outils.lumiere.fixture-library.show', $fixture) }}"
                                    class="group inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-1.5 pr-3 py-1.5 hover:border-orange-400 dark:hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-slate-700/60 transition duration-150 ease-in-out">
                                    @if ($fixture->image)
                                        <img src="{{ $fixture->imageUrl() }}" alt="" class="h-6 w-6 object-cover rounded shrink-0">
                                    @else
                                        <span class="h-6 w-6 rounded bg-slate-100 dark:bg-slate-700 shrink-0"></span>
                                    @endif
                                    <span class="text-sm font-medium text-slate-700 dark:text-slate-200 group-hover:text-orange-600 dark:group-hover:text-orange-400 whitespace-nowrap">{{ $fixture->name }}</span>
                                </a>
                            @endforeach
                        </div>
                    @endif
                </div>
            @endforeach
        </div>
    </div>
</x-app-layout>
