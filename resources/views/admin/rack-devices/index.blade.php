<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Appareils rack') }}
        </h2>
    </x-slot>

    <div class="py-8 sm:py-12">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6" data-keep-scroll>
            @if (session('status'))
                <div class="rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 text-green-700 dark:text-green-400 text-sm px-4 py-3">
                    {{ session('status') }}
                </div>
            @endif

            <div class="flex justify-between items-center">
                <a href="{{ route('admin.dashboard') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">&larr; {{ __('Administration') }}</a>
                <a href="{{ route('admin.rack-devices.create') }}" class="inline-flex items-center px-4 py-2 rounded-md text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition duration-150 ease-in-out">
                    {{ __('+ Nouvel appareil') }}
                </a>
            </div>

            <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                @forelse ($devices as $device)
                    <div data-admin-row class="flex items-center justify-between gap-4 px-6 py-4 transition-opacity {{ $device->available ? '' : 'opacity-50' }}">
                        <div class="flex items-center gap-3 min-w-0">
                            <span class="h-8 w-3 shrink-0 rounded-sm ring-1 ring-black/10" style="background-color: {{ $device->color }}"></span>
                            <div class="min-w-0">
                                <div class="flex items-center gap-2 min-w-0">
                                    <span class="font-medium text-slate-900 dark:text-white truncate">{{ $device->brand }} {{ $device->model }}</span>
                                </div>
                                <div class="text-sm text-slate-500 dark:text-slate-400">
                                    {{ $device->category->label() }} · {{ $device->rack_units }}U{{ $device->half_width ? ' ½' : '' }}
                                </div>
                            </div>
                        </div>

                        <div class="flex items-center gap-3 shrink-0">
                            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">{{ __('Dispo') }}</span>
                            <x-admin.switch :action="route('admin.rack-devices.availability', $device)" :on="$device->available" off-class="bg-amber-500" :dim-row="true"
                                :label="__('Disponible : :device', ['device' => $device->brand.' '.$device->model])" />

                            <a href="{{ route('admin.rack-devices.edit', $device) }}" class="text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400">
                                {{ __('Modifier') }}
                            </a>

                            <form method="POST" action="{{ route('admin.rack-devices.destroy', $device) }}" x-data="adminDelete(@js(__('Supprimer cet appareil ?')))" @submit.prevent="remove($el)">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300">
                                    {{ __('Supprimer') }}
                                </button>
                            </form>
                        </div>
                    </div>
                @empty
                    <div class="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        {{ __('Aucun appareil pour le moment.') }}
                    </div>
                @endforelse
            </div>
        </div>
    </div>
</x-app-layout>
