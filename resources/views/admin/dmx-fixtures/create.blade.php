<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Nouvelle machine du patch') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <form method="POST" action="{{ route('admin.dmx-fixtures.store') }}" class="space-y-6">
                @include('admin.dmx-fixtures.partials.form')

                <div class="flex items-center justify-between">
                    <a href="{{ route('admin.dmx-fixtures.index') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">{{ __('Annuler') }}</a>
                    <x-primary-button>{{ __('Ajouter à la bibliothèque') }}</x-primary-button>
                </div>
            </form>
        </div>
    </div>
</x-app-layout>
