<x-app-layout>
    <x-slot name="header">
        <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight min-w-0">
                <a href="{{ route('prep-lists.index') }}" class="hover:text-orange-600 dark:hover:text-orange-400">{{ __('Mes listes') }}</a>
                <span class="text-slate-400 dark:text-slate-600">/</span>
                <span data-result="title">{{ $prepList->name }}</span>
            </h2>
            <p class="text-sm text-slate-500 dark:text-slate-400" data-role="sync-status">{{ __('Enregistrement automatique') }}</p>
        </div>
    </x-slot>

    @php
        $inputClass = 'w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500';
        $segmentButton = 'rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 dark:text-slate-400 data-[selected=true]:bg-white data-[selected=true]:text-slate-900 data-[selected=true]:shadow-sm dark:data-[selected=true]:bg-slate-700 dark:data-[selected=true]:text-white';
    @endphp

    <script type="application/json" data-role="prep-list-data">@json($editorData)</script>

    <div class="py-6 sm:py-8">
        <div class="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

            {{-- En-tête de l'affaire : enregistré automatiquement --}}
            <x-tools.section framed title="Affaire">
                <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    <div class="sm:col-span-2">
                        <label for="header-name" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Nom d\'affaire *') }}</label>
                        <input type="text" id="header-name" data-header-field="name" value="{{ $prepList->name }}" required maxlength="120" autocomplete="off" class="{{ $inputClass }}">
                    </div>
                    <div>
                        <label for="header-dates" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Dates') }}</label>
                        <div class="relative" data-date-picker-wrap>
                            <input type="text" id="header-dates" data-header-field="dates" value="{{ $prepList->dates }}" maxlength="60" placeholder="{{ __('12-14/06/2026') }}" autocomplete="off" data-date-picker class="{{ $inputClass }} pr-9">
                            <button type="button" data-date-picker-toggle aria-label="{{ __('Choisir les dates dans le calendrier') }}" aria-haspopup="dialog" aria-expanded="false" class="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-orange-600 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-orange-400">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
                            </button>
                        </div>
                    </div>
                    <div>
                        <label for="header-venue" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Lieu') }}</label>
                        <input type="text" id="header-venue" data-header-field="venue" value="{{ $prepList->venue }}" maxlength="120" placeholder="{{ __('Salle, ville') }}" autocomplete="off" class="{{ $inputClass }}">
                    </div>
                    <div class="sm:col-span-2 xl:col-span-1">
                        <label for="header-prepared_by" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Préparé par') }}</label>
                        <div class="flex gap-2">
                            <input type="text" id="header-prepared_by" data-header-field="prepared_by" value="{{ $prepList->prepared_by }}" maxlength="120" placeholder="{{ __('Nom · téléphone') }}" autocomplete="off" class="{{ $inputClass }} min-w-0">
                            <button type="button" data-action="fill-prepared-by" class="shrink-0 px-3 rounded-xl border border-slate-300 dark:border-slate-600 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-orange-400" title="{{ __('Remplir avec mon profil') }}">{{ __('Moi') }}</button>
                        </div>
                    </div>
                    <div>
                        <label for="header-prep_folder_id" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Dossier') }}</label>
                        <select id="header-prep_folder_id" data-header-field="prep_folder_id" class="{{ $inputClass }}">
                            <option value="">{{ __('Sans dossier') }}</option>
                            @foreach ($folders as $folder)
                                <option value="{{ $folder->id }}" @selected($prepList->prep_folder_id === $folder->id)>{{ $folder->name }}</option>
                            @endforeach
                        </select>
                    </div>
                    <div class="sm:col-span-2">
                        <label for="header-comment" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __('Commentaire') }}</label>
                        <input type="text" id="header-comment" data-header-field="comment" value="{{ $prepList->comment }}" maxlength="1000" autocomplete="off" class="{{ $inputClass }}">
                    </div>
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                    <button type="button" data-action="open-profile" class="font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700">{{ __('Mon profil') }}</button>
                    · {{ __('nom, téléphone et e-mail gardés dans ce navigateur, pour « Préparé par » et le nom des fichiers exportés.') }}
                </p>
            </x-tools.section>

            {{-- Tableaux des câbles : une ligne par type, une colonne par longueur --}}
            <section class="space-y-4" data-panel="cables">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <div class="flex flex-wrap gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 p-1 max-w-full" data-role="cable-tabs"></div>
                    <div class="flex flex-wrap items-center gap-3">
                        <label class="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                            <input type="checkbox" data-field="hide-empty-cables" class="rounded border-slate-300 text-orange-500 focus:ring-orange-500">
                            {{ __('Masquer les lignes vides') }}
                        </label>
                        <div role="group" aria-label="{{ __('Export') }}" class="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 p-1 max-w-full">
                            <span class="px-2 text-sm font-semibold text-slate-500 dark:text-slate-400">{{ __('Export') }}</span>
                            <button type="button" data-action="export-cables-pdf" class="px-3 py-2 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-orange-400">{{ __('PDF') }}</button>
                            <button type="button" data-action="export-locmat" class="px-3 py-2 rounded-lg text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-40">{{ __('Locmat') }}</button>
                            <button type="button" data-action="export-both" class="px-3 py-2 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-orange-400 disabled:opacity-40">{{ __('PDF + Locmat') }}</button>
                        </div>
                    </div>
                </div>
                <div data-role="cable-tables"></div>
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <p class="text-xs text-slate-500 dark:text-slate-400">{{ __('Tape une quantité dans une case : elle est enregistrée toute seule et partagée avec les autres postes. Tiret : longueur absente du dépôt. ⚠ : référence indisponible en ce moment.') }}</p>
                    <button type="button" data-action="clear-lines" class="text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-800">{{ __('Tout vider') }}</button>
                </div>
            </section>
        </div>
    </div>

    {{-- Profil du préparateur (navigateur) --}}
    <dialog data-role="profile-dialog" class="w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 bg-white dark:bg-slate-800 text-slate-900 dark:text-white backdrop:bg-slate-900/60">
        <form class="space-y-4 p-6" data-role="profile-form" novalidate>
            <h3 class="text-lg font-semibold">{{ __('Mon profil') }}</h3>
            <p class="text-sm text-slate-500 dark:text-slate-400">{{ __('Gardé dans ce navigateur uniquement.') }}</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                @foreach (['prenom' => 'Prénom', 'nom' => 'Nom', 'telephone' => 'Téléphone', 'mail' => 'E-mail'] as $field => $label)
                    <div>
                        <label for="profile-{{ $field }}" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{{ __($label) }}</label>
                        <input type="{{ $field === 'mail' ? 'email' : ($field === 'telephone' ? 'tel' : 'text') }}" id="profile-{{ $field }}" data-profile-field="{{ $field }}" maxlength="80"
                            class="w-full py-2.5 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
                    </div>
                @endforeach
            </div>
            <div class="flex justify-end gap-3">
                <button type="button" data-action="close-profile" class="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-600">{{ __('Annuler') }}</button>
                <button type="submit" class="px-4 py-2 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Enregistrer') }}</button>
            </div>
        </form>
    </dialog>

    @push('scripts')
        @vite(['resources/js/tools/prep-lists/editor.js'])
    @endpush
</x-app-layout>
