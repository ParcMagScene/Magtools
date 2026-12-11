<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Modifier l\'appareil') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <form method="POST" action="{{ route('admin.rack-devices.update', $device) }}" class="space-y-4">
                @method('PUT')
                @include('admin.rack-devices.partials.form')

                <div class="flex items-center justify-between">
                    <a href="{{ route('admin.rack-devices.index') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                        {{ __('Annuler') }}
                    </a>
                    <x-primary-button>{{ __('Enregistrer') }}</x-primary-button>
                </div>
            </form>
        </div>
    </div>
</x-app-layout>
