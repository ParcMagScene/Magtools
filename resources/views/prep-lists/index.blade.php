<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Mes listes') }}
        </h2>
    </x-slot>

    @php
        $inputClass = 'w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-base sm:text-sm focus:border-orange-500 focus:ring-orange-500';
        $chipClass = 'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm font-medium transition';
        $chipOff = 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-orange-400';
        $chipOn = 'border-orange-500 bg-orange-50 dark:bg-orange-500/10 text-orange-700 dark:text-orange-300';
        $currentFolder = ctype_digit($folderFilter) ? $folders->firstWhere('id', (int) $folderFilter) : null;
    @endphp

    <div class="py-8 sm:py-12">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            @if (session('status'))
                <div class="rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 text-green-700 dark:text-green-400 text-sm px-4 py-3">
                    {{ session('status') }}
                </div>
            @endif

            <x-tools.section framed title="Nouvelle liste de préparation" id="nouvelle-liste" class="scroll-mt-6">
                <form method="POST" action="{{ route('prep-lists.store') }}" class="grid grid-cols-1 sm:grid-cols-[1fr_11rem_10rem_7rem_auto] gap-3 items-end">
                    @csrf
                    <div>
                        <label for="name" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Nom d\'affaire') }}</label>
                        <input type="text" id="name" name="name" value="{{ old('name') }}" required maxlength="120" placeholder="{{ __('Ex : Fréquence 2K26 · Grande scène') }}" class="{{ $inputClass }}">
                        <x-input-error :messages="$errors->get('name')" class="mt-2" />
                        <x-input-error :messages="$errors->get('access_code')" class="mt-2" />
                    </div>
                    <div>
                        <label for="dates" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Dates') }}</label>
                        <div class="relative" data-date-picker-wrap>
                            <input type="text" id="dates" name="dates" value="{{ old('dates') }}" maxlength="60" placeholder="{{ __('12-14/06/2026') }}" autocomplete="off" data-date-picker class="{{ $inputClass }} pr-9">
                            <button type="button" data-date-picker-toggle aria-label="{{ __('Choisir les dates dans le calendrier') }}" aria-haspopup="dialog" aria-expanded="false" class="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-orange-600 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-orange-400">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
                            </button>
                        </div>
                    </div>
                    <div>
                        <label for="prep_folder_id" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Dossier') }}</label>
                        <select id="prep_folder_id" name="prep_folder_id" class="{{ $inputClass }}">
                            <option value="">{{ __('Sans dossier') }}</option>
                            @foreach ($folders as $folder)
                                <option value="{{ $folder->id }}" @selected(old('prep_folder_id', $currentFolder?->id) == $folder->id)>{{ $folder->name }}</option>
                            @endforeach
                        </select>
                    </div>
                    <div>
                        <label for="access_code" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Code (4 chiffres)') }}</label>
                        <input type="password" id="access_code" name="access_code" required inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="new-password" placeholder="••••" class="{{ $inputClass }} text-center tracking-[0.4em] font-bold">
                    </div>
                    <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition">
                        {{ __('Créer la liste') }}
                    </button>
                </form>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                    {{ __('Chaque liste est protégée par son code à 4 chiffres : à donner à ceux qui doivent la remplir. Plusieurs personnes peuvent la compléter en même temps, chaque saisie est enregistrée immédiatement.') }}
                </p>
            </x-tools.section>

            <x-tools.section title="Listes enregistrées">
                {{-- Dossiers --}}
                <div class="relative flex flex-wrap items-center gap-2">
                    <a href="{{ route('prep-lists.index') }}" class="{{ $chipClass }} {{ $folderFilter === '' ? $chipOn : $chipOff }}">{{ __('Toutes') }} · {{ $totalCount }}</a>
                    @foreach ($folders as $folder)
                        <a href="{{ route('prep-lists.index', ['dossier' => $folder->id]) }}" class="{{ $chipClass }} {{ $currentFolder?->is($folder) ? $chipOn : $chipOff }}">{{ $folder->name }} · {{ $folder->lists_count }}</a>
                    @endforeach
                    @if ($withoutFolderCount > 0 && $folders->isNotEmpty())
                        <a href="{{ route('prep-lists.index', ['dossier' => \App\Http\Controllers\PrepListController::WITHOUT_FOLDER]) }}" class="{{ $chipClass }} {{ $folderFilter === \App\Http\Controllers\PrepListController::WITHOUT_FOLDER ? $chipOn : $chipOff }}">{{ __('Sans dossier') }} · {{ $withoutFolderCount }}</a>
                    @endif

                    <details class="sm:relative" @if ($errors->has('folder_name')) open @endif>
                        <summary class="list-none cursor-pointer text-sm font-semibold text-orange-600 dark:text-orange-400 px-2 py-1">{{ __('+ Dossier') }}</summary>
                        <form method="POST" action="{{ route('prep-lists.folders.store') }}" class="absolute left-0 right-0 z-20 mt-2 w-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 shadow-lg space-y-2 sm:left-auto sm:right-auto sm:w-72">
                            @csrf
                            <label for="folder_name" class="block text-sm font-medium text-slate-700 dark:text-slate-300">{{ __('Nom du dossier') }}</label>
                            <input type="text" id="folder_name" name="folder_name" required maxlength="80" placeholder="{{ __('Festivals') }}" class="{{ $inputClass }}">
                            <x-input-error :messages="$errors->get('folder_name')" />
                            <button type="submit" class="w-full px-4 py-2 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Créer le dossier') }}</button>
                        </form>
                    </details>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-3">
                    <form method="GET" class="flex-1 min-w-[14rem] max-w-sm">
                        @if ($folderFilter !== '')
                            <input type="hidden" name="dossier" value="{{ $folderFilter }}">
                        @endif
                        <label for="q" class="sr-only">{{ __('Rechercher une liste') }}</label>
                        <input type="search" id="q" name="q" value="{{ $search }}" placeholder="{{ __('Rechercher une affaire, un lieu, une date') }}" class="{{ $inputClass }}">
                    </form>

                    @if ($currentFolder)
                        <div class="relative flex flex-wrap items-center gap-3 text-sm">
                            <details class="sm:relative">
                                <summary class="list-none cursor-pointer font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">{{ __('Renommer le dossier') }}</summary>
                                <form method="POST" action="{{ route('prep-lists.folders.update', $currentFolder) }}" class="absolute left-0 right-0 z-20 mt-2 w-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 shadow-lg space-y-2 sm:left-auto sm:right-auto sm:w-72">
                                    @csrf
                                    @method('PATCH')
                                    <label for="rename_folder" class="sr-only">{{ __('Nouveau nom') }}</label>
                                    <input type="text" id="rename_folder" name="folder_name" required maxlength="80" value="{{ $currentFolder->name }}" class="{{ $inputClass }}">
                                    <button type="submit" class="w-full px-4 py-2 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Renommer') }}</button>
                                </form>
                            </details>
                            <form method="POST" action="{{ route('prep-lists.folders.destroy', $currentFolder) }}" onsubmit="return confirm('{{ __('Supprimer ce dossier ? Ses listes ne sont pas supprimées, elles passent sans dossier.') }}');">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="font-medium text-red-600 dark:text-red-400 hover:text-red-800">{{ __('Supprimer le dossier') }}</button>
                            </form>
                        </div>
                    @endif
                </div>

                <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                    @forelse ($lists as $list)
                        <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                            <a href="{{ route('prep-lists.show', $list) }}" class="min-w-0 group">
                                <div class="font-semibold text-slate-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 truncate">@if ($list->isProtected() && ! $list->isUnlockedIn(request()->session()))<span class="me-1" title="{{ __('Code requis') }}">🔒</span>@endif{{ $list->name }}</div>
                                <div class="text-sm text-slate-500 dark:text-slate-400">
                                    {{ collect([$list->folder?->name, $list->dates, $list->venue])->filter()->join(' · ') }}{{ $list->folder || $list->dates || $list->venue ? ' · ' : '' }}{{ trans_choice(':count ligne|:count lignes', $list->lines_count) }}, {{ trans_choice(':count pièce|:count pièces', (int) $list->total_quantity) }}
                                    · {{ __('modifiée le :date', ['date' => $list->updated_at->format('d/m/Y à H:i')]) }}
                                </div>
                            </a>

                            <div class="flex flex-wrap items-center gap-4 shrink-0 text-sm font-medium">
                                <a href="{{ route('prep-lists.show', $list) }}" class="text-orange-600 dark:text-orange-400 hover:text-orange-700">{{ __('Ouvrir') }}</a>
                                <form method="POST" action="{{ route('prep-lists.duplicate', $list) }}">
                                    @csrf
                                    <button type="submit" class="text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">{{ __('Dupliquer') }}</button>
                                </form>
                                @if ($folders->isNotEmpty())
                                    <form method="POST" action="{{ route('prep-lists.move', $list) }}" class="flex items-center gap-1">
                                        @csrf
                                        @method('PATCH')
                                        <label for="move-{{ $list->id }}" class="sr-only">{{ __('Déplacer vers') }}</label>
                                        <select id="move-{{ $list->id }}" name="prep_folder_id" onchange="this.form.submit()"
                                            class="py-1 pl-2 pr-7 rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 text-base sm:text-sm text-slate-500 focus:border-orange-500 focus:ring-orange-500">
                                            <option value="" @selected(! $list->prep_folder_id)>{{ __('Sans dossier') }}</option>
                                            @foreach ($folders as $folder)
                                                <option value="{{ $folder->id }}" @selected($list->prep_folder_id === $folder->id)>{{ $folder->name }}</option>
                                            @endforeach
                                        </select>
                                        <noscript><button type="submit">{{ __('Déplacer') }}</button></noscript>
                                    </form>
                                @endif
                                <form method="POST" action="{{ route('prep-lists.destroy', $list) }}" onsubmit="return confirm('{{ __('Supprimer définitivement cette liste ? Elle disparaîtra pour tout le monde.') }}');">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300">{{ __('Supprimer') }}</button>
                                </form>
                            </div>
                        </div>
                    @empty
                        <div class="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                            {{ $search !== '' || $folderFilter !== '' ? __('Aucune liste ne correspond.') : __('Aucune liste pour le moment : crée la première ci-dessus.') }}
                        </div>
                    @endforelse
                </div>
            </x-tools.section>
        </div>
    </div>
</x-app-layout>
