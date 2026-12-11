<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Modifier la fixture') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            @if (session('status'))
                <div class="rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 text-green-700 dark:text-green-400 text-sm px-4 py-3">
                    {{ session('status') }}
                </div>
            @endif

            <form method="POST" action="{{ route('admin.fixtures.update', $fixture) }}" enctype="multipart/form-data" class="space-y-4">
                @csrf
                @method('PUT')

                <div>
                    <x-input-label for="fixture_category_id" :value="__('Catégorie')" />
                    <select id="fixture_category_id" name="fixture_category_id" required
                        class="block mt-1 w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm">
                        @foreach ($categories as $category)
                            <option value="{{ $category->id }}" @selected(old('fixture_category_id', $fixture->fixture_category_id) == $category->id)>
                                {{ $category->name }}
                            </option>
                        @endforeach
                    </select>
                    <x-input-error :messages="$errors->get('fixture_category_id')" class="mt-2" />
                </div>

                <div>
                    <x-input-label for="name" :value="__('Nom')" />
                    <x-text-input id="name" name="name" type="text" class="block mt-1 w-full" :value="old('name', $fixture->name)" required autofocus />
                    <x-input-error :messages="$errors->get('name')" class="mt-2" />
                </div>

                <div>
                    <x-input-label for="description" :value="__('Description (facultatif)')" />
                    <textarea id="description" name="description" rows="3"
                        class="block mt-1 w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm">{{ old('description', $fixture->description) }}</textarea>
                    <x-input-error :messages="$errors->get('description')" class="mt-2" />
                </div>

                <div>
                    <x-input-label for="image" :value="__('Image (facultatif)')" />
                    @if ($fixture->image)
                        <img src="{{ $fixture->imageUrl() }}" alt="{{ $fixture->name }}" class="mt-2 mb-2 h-20 w-20 object-cover rounded-lg border border-slate-200 dark:border-slate-700">
                    @endif
                    <input id="image" name="image" type="file" accept="image/*" class="block mt-1 w-full text-sm" />
                    <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ __("Laisser vide pour conserver l'image actuelle.") }}</p>
                    <x-input-error :messages="$errors->get('image')" class="mt-2" />
                </div>

                <div>
                    <x-input-label for="files" :value="__('Ajouter des fichiers (facultatif, plusieurs possibles)')" />
                    <input id="files" name="files[]" type="file" multiple class="block mt-1 w-full text-sm" />
                    <x-input-error :messages="$errors->get('files')" class="mt-2" />
                    <x-input-error :messages="$errors->get('files.*')" class="mt-1" />
                </div>

                <div class="flex items-center justify-between">
                    <a href="{{ route('admin.fixtures.index') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                        {{ __('Annuler') }}
                    </a>
                    <x-primary-button>{{ __('Enregistrer') }}</x-primary-button>
                </div>
            </form>

            <div>
                <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
                    {{ __('Fichiers associés') }}
                </h3>

                <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                    @forelse ($fixture->files as $file)
                        <div class="flex items-center justify-between px-4 py-3">
                            <span class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ $file->original_name }}</span>

                            <div class="flex items-center gap-3 shrink-0">
                                <a href="{{ route('outils.lumiere.fixture-library.download', [$fixture, $file]) }}" class="text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400">
                                    {{ __('Télécharger') }}
                                </a>

                                <form method="POST" action="{{ route('admin.fixtures.files.destroy', [$fixture, $file]) }}" onsubmit="return confirm('{{ __('Supprimer ce fichier ?') }}');">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300">
                                        {{ __('Supprimer') }}
                                    </button>
                                </form>
                            </div>
                        </div>
                    @empty
                        <div class="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                            {{ __('Aucun fichier pour le moment.') }}
                        </div>
                    @endforelse
                </div>
            </div>
        </div>
    </div>
</x-app-layout>
