<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Nouvelle catégorie') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-lg mx-auto px-4 sm:px-6 lg:px-8">
            <form method="POST" action="{{ route('admin.fixture-categories.store') }}" class="space-y-4">
                @csrf

                <div>
                    <x-input-label for="name" :value="__('Nom')" />
                    <x-text-input id="name" name="name" type="text" class="block mt-1 w-full" :value="old('name')" required autofocus />
                    <x-input-error :messages="$errors->get('name')" class="mt-2" />
                </div>

                <div class="flex items-center justify-between">
                    <a href="{{ route('admin.fixture-categories.index') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                        {{ __('Annuler') }}
                    </a>
                    <x-primary-button>{{ __('Créer') }}</x-primary-button>
                </div>
            </form>
        </div>
    </div>
</x-app-layout>
