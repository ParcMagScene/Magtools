<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Machines du patch DMX') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            @if (session('status'))
                <div class="rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 text-green-700 dark:text-green-400 text-sm px-4 py-3">
                    {{ session('status') }}
                </div>
            @endif

            <div class="flex flex-wrap justify-between items-center gap-3">
                <a href="{{ route('admin.dashboard') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">&larr; {{ __('Administration') }}</a>
                <a href="{{ route('admin.dmx-fixtures.create') }}" class="inline-flex items-center px-4 py-2 rounded-md text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition">
                    {{ __('+ Nouvelle machine') }}
                </a>
            </div>

            {{-- Propositions des utilisateurs --}}
            <x-tools.section title="Machines proposées">
                <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                    @forelse ($pending as $fixture)
                        <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                            <div class="min-w-0">
                                <div class="font-medium text-slate-900 dark:text-white">{{ $fixture->manufacturer }} · {{ $fixture->model }}</div>
                                <div class="text-sm text-slate-500 dark:text-slate-400">
                                    {{ $fixture->modes->map(fn ($mode) => $mode->name.' ('.$mode->channels.' ch)')->join(', ') }}
                                    · {{ __('proposée le :date', ['date' => $fixture->created_at->format('d/m/Y')]) }}
                                </div>
                                @if ($duplicates[$fixture->id]->isNotEmpty())
                                    <div class="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                                        {{ __('Doublon possible : :fixtures', ['fixtures' => $duplicates[$fixture->id]->map(fn ($duplicate) => $duplicate->manufacturer.' '.$duplicate->model)->join(', ')]) }}
                                    </div>
                                @endif
                            </div>

                            <div class="flex items-center gap-3 shrink-0 text-sm font-medium">
                                <a href="{{ route('admin.dmx-fixtures.edit', $fixture) }}" class="text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400">{{ __('Modifier') }}</a>
                                <form method="POST" action="{{ route('admin.dmx-fixtures.approve', $fixture) }}">
                                    @csrf
                                    @method('PATCH')
                                    <button type="submit" class="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800">{{ __('Valider') }}</button>
                                </form>
                                <form method="POST" action="{{ route('admin.dmx-fixtures.destroy', $fixture) }}" onsubmit="return confirm('{{ __('Refuser cette proposition ?') }}');">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="text-red-600 dark:text-red-400 hover:text-red-800">{{ __('Refuser') }}</button>
                                </form>
                            </div>
                        </div>
                    @empty
                        <div class="px-5 py-6 text-center text-sm text-slate-500 dark:text-slate-400">{{ __('Aucune proposition en attente.') }}</div>
                    @endforelse
                </div>
            </x-tools.section>

            {{-- Consommations saisies sur la page Bloc pour des machines qui n'en avaient pas --}}
            @if ($powerSuggestions->isNotEmpty())
                <x-tools.section title="Consos proposées">
                    <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                        @foreach ($powerSuggestions as $fixture)
                            <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                                <div class="min-w-0">
                                    <span class="font-medium text-slate-900 dark:text-white">{{ $fixture->manufacturer }} · {{ $fixture->model }}</span>
                                    <span class="text-sm text-slate-500 dark:text-slate-400">· {{ __('proposée : :power W', ['power' => $fixture->suggested_power_w]) }}</span>
                                </div>
                                <div class="flex items-center gap-3 shrink-0 text-sm font-medium">
                                    <a href="{{ route('admin.dmx-fixtures.edit', $fixture) }}" class="text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400">{{ __('Modifier') }}</a>
                                    <form method="POST" action="{{ route('admin.dmx-fixtures.approve-power', $fixture) }}">
                                        @csrf
                                        @method('PATCH')
                                        <button type="submit" class="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800">{{ __('Valider') }}</button>
                                    </form>
                                    <form method="POST" action="{{ route('admin.dmx-fixtures.reject-power', $fixture) }}">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="text-red-600 dark:text-red-400 hover:text-red-800">{{ __('Refuser') }}</button>
                                    </form>
                                </div>
                            </div>
                        @endforeach
                    </div>
                </x-tools.section>
            @endif

            {{-- Bibliothèque commune --}}
            <x-tools.section title="Bibliothèque">
                <form method="GET" class="flex gap-2">
                    <input type="search" name="q" value="{{ $search }}" placeholder="{{ __('Rechercher une marque ou un modèle') }}"
                        class="flex-1 min-w-0 py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                    <button type="submit" class="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200">{{ __('Rechercher') }}</button>
                </form>

                <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                    @forelse ($library as $fixture)
                        <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                            <div class="min-w-0">
                                <div class="font-medium text-slate-900 dark:text-white">{{ $fixture->manufacturer }} · {{ $fixture->model }}</div>
                                <div class="text-xs text-slate-500 dark:text-slate-400">
                                    {{ trans_choice(':count mode|:count modes', $fixture->modes_count) }}{{ $fixture->power_w ? ' · '.$fixture->power_w.' W' : '' }} · {{ $fixture->source->label() }}{{ $fixture->edited_by_admin ? ' · '.__('modifiée') : '' }}
                                </div>
                            </div>
                            <div class="flex items-center gap-3 shrink-0 text-sm font-medium">
                                <a href="{{ route('admin.dmx-fixtures.edit', $fixture) }}" class="text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400">{{ __('Modifier') }}</a>
                                <form method="POST" action="{{ route('admin.dmx-fixtures.destroy', $fixture) }}" onsubmit="return confirm('{{ __('Supprimer cette machine de la bibliothèque ?') }}');">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="text-red-600 dark:text-red-400 hover:text-red-800">{{ __('Supprimer') }}</button>
                                </form>
                            </div>
                        </div>
                    @empty
                        <div class="px-5 py-6 text-center text-sm text-slate-500 dark:text-slate-400">{{ __('Aucune machine trouvée.') }}</div>
                    @endforelse
                </div>

                {{ $library->links() }}
            </x-tools.section>
        </div>
    </div>
</x-app-layout>
