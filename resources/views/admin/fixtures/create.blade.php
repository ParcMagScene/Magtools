<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Nouvelle fixture') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <form method="POST" action="{{ route('admin.fixtures.store') }}" enctype="multipart/form-data" class="space-y-4">
                @csrf

                <div>
                    <x-input-label for="fixture_category_id" :value="__('Catégorie')" />
                    <select id="fixture_category_id" name="fixture_category_id" required
                        class="block mt-1 w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm">
                        <option value="">{{ __('Choisir…') }}</option>
                        @foreach ($categories as $category)
                            <option value="{{ $category->id }}" @selected(old('fixture_category_id') == $category->id)>
                                {{ $category->name }}
                            </option>
                        @endforeach
                    </select>
                    <x-input-error :messages="$errors->get('fixture_category_id')" class="mt-2" />
                </div>

                <div>
                    <x-input-label for="name" :value="__('Nom')" />
                    <x-text-input id="name" name="name" type="text" class="block mt-1 w-full" :value="old('name')" required autofocus />
                    <x-input-error :messages="$errors->get('name')" class="mt-2" />
                </div>

                <div>
                    <x-input-label for="description" :value="__('Description (facultatif)')" />
                    <textarea id="description" name="description" rows="3"
                        class="block mt-1 w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm">{{ old('description') }}</textarea>
                    <x-input-error :messages="$errors->get('description')" class="mt-2" />
                </div>

                <div>
                    <x-input-label for="image" :value="__('Image (facultatif)')" />
                    <input id="image" name="image" type="file" accept="image/*" class="block mt-1 w-full text-sm" />
                    <x-input-error :messages="$errors->get('image')" class="mt-2" />
                </div>

                <div>
                    <x-input-label for="files" :value="__('Fichiers associés (facultatif, plusieurs possibles)')" />
                    <input id="files" name="files[]" type="file" multiple class="block mt-1 w-full text-sm" />
                    <x-input-error :messages="$errors->get('files')" class="mt-2" />
                    <x-input-error :messages="$errors->get('files.*')" class="mt-1" />
                </div>

                <div class="flex items-center justify-between">
                    <a href="{{ route('admin.fixtures.index') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                        {{ __('Annuler') }}
                    </a>
                    <x-primary-button>{{ __('Créer') }}</x-primary-button>
                </div>
            </form>
        </div>
    </div>
</x-app-layout>
