<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Modifier :reference', ['reference' => $item->reference]) }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <form method="POST" action="{{ route('admin.prep-items.update', $item) }}" class="space-y-6">
                @method('PUT')
                @include('admin.prep-items.partials.form')

                <div class="flex items-center justify-between">
                    <a href="{{ route('admin.prep-items.index') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">{{ __('Annuler') }}</a>
                    <x-primary-button>{{ __('Enregistrer') }}</x-primary-button>
                </div>
            </form>

            <p class="text-xs text-slate-500 dark:text-slate-400">{{ __('Les listes qui utilisent cette référence affichent et exportent automatiquement le nouveau code et la nouvelle désignation.') }}</p>
        </div>
    </div>
</x-app-layout>
