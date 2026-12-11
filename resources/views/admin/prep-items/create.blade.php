<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Nouvelle référence') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <form method="POST" action="{{ route('admin.prep-items.store') }}" class="space-y-6">
                @include('admin.prep-items.partials.form')

                <div class="flex items-center justify-between">
                    <a href="{{ route('admin.prep-items.index') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">{{ __('Annuler') }}</a>
                    <x-primary-button>{{ __('Ajouter à la base') }}</x-primary-button>
                </div>
            </form>
        </div>
    </div>
</x-app-layout>
