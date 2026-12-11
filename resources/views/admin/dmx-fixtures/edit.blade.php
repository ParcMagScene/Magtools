<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ $fixture->status === \App\Enums\DmxFixtureStatus::Pending ? __('Proposition à valider') : __('Modifier la machine') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <p class="mb-6 text-sm text-slate-500 dark:text-slate-400">
                {{ __('Source : :source', ['source' => $fixture->source->label()]) }}
                @if ($fixture->source === \App\Enums\DmxFixtureSource::OpenFixtureLibrary)
                    · {{ __('une fois modifiée, elle ne sera plus remplacée par les mises à jour d\'Open Fixture Library.') }}
                @endif
            </p>

            <form method="POST" action="{{ route('admin.dmx-fixtures.update', $fixture) }}" class="space-y-6">
                @method('PUT')
                @include('admin.dmx-fixtures.partials.form')

                <div class="flex flex-wrap items-center justify-between gap-3">
                    <a href="{{ route('admin.dmx-fixtures.index') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">{{ __('Annuler') }}</a>
                    <div class="flex flex-wrap gap-3">
                        @if ($fixture->status === \App\Enums\DmxFixtureStatus::Pending)
                            <x-secondary-button type="submit">{{ __('Enregistrer sans valider') }}</x-secondary-button>
                            <x-primary-button name="approve" value="1">{{ __('Enregistrer et valider') }}</x-primary-button>
                        @else
                            <x-primary-button>{{ __('Enregistrer') }}</x-primary-button>
                        @endif
                    </div>
                </div>
            </form>
        </div>
    </div>
</x-app-layout>
