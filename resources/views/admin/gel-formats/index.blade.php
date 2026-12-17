<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            {{ __('Formats de gélatine') }}
        </h2>
    </x-slot>

    @php
        $inputClass = 'w-full rounded-md border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm py-1.5 focus:border-orange-500 focus:ring-orange-500';
    @endphp

    <div class="py-8 sm:py-12">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            @if (session('status'))
                <div class="rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 text-green-700 dark:text-green-400 text-sm px-4 py-3">
                    {{ session('status') }}
                </div>
            @endif
            @if ($errors->any())
                <div class="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-400 text-sm px-4 py-3">
                    {{ $errors->first() }}
                </div>
            @endif

            <a href="{{ route('admin.dashboard') }}" class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">&larr; {{ __('Administration') }}</a>

            <form method="POST" action="{{ route('admin.gel-formats.store') }}" class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
                @csrf
                <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{{ __('Ajouter un format') }}</h3>
                <div class="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <input type="text" name="code" required maxlength="40" placeholder="{{ __('Code') }}" class="{{ $inputClass }}">
                    <input type="text" name="label" required maxlength="80" placeholder="{{ __('Libellé') }}" class="{{ $inputClass }} sm:col-span-2">
                    <select name="kind" required class="{{ $inputClass }}">
                        @foreach ($kinds as $value => $label)
                            <option value="{{ $value }}">{{ $label }}</option>
                        @endforeach
                    </select>
                    <input type="text" name="size" maxlength="80" placeholder="{{ __('Dimensions (option)') }}" class="{{ $inputClass }}">
                    <input type="number" name="sort_order" min="0" max="9999" value="100" class="{{ $inputClass }}" aria-label="{{ __('Ordre') }}">
                </div>
                <div class="flex justify-end">
                    <button type="submit" class="px-4 py-2 rounded-md text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Ajouter') }}</button>
                </div>
            </form>

            <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                @foreach ($formats as $format)
                    <form method="POST" action="{{ route('admin.gel-formats.update', $format) }}" class="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center px-4 py-3">
                        @csrf
                        @method('PATCH')
                        <input type="text" name="code" value="{{ $format->code }}" required maxlength="40" class="{{ $inputClass }}">
                        <input type="text" name="label" value="{{ $format->label }}" required maxlength="80" class="{{ $inputClass }} sm:col-span-2">
                        <select name="kind" class="{{ $inputClass }}">
                            @foreach ($kinds as $value => $label)
                                <option value="{{ $value }}" @selected($format->kind === $value)>{{ $label }}</option>
                            @endforeach
                        </select>
                        <input type="text" name="size" value="{{ $format->size }}" maxlength="80" placeholder="{{ __('Dimensions') }}" class="{{ $inputClass }}">
                        <input type="number" name="sort_order" value="{{ $format->sort_order }}" min="0" max="9999" class="{{ $inputClass }}" aria-label="{{ __('Ordre') }}">
                        <label class="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                            <input type="checkbox" name="active" value="1" @checked($format->active) class="rounded border-slate-300 text-orange-500 focus:ring-orange-500">
                            {{ __('Actif') }}
                        </label>
                        <div class="flex items-center gap-3 sm:col-start-6 sm:justify-end">
                            <button type="submit" class="px-3 py-1.5 rounded-md text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Enregistrer') }}</button>
                        </div>
                    </form>
                    <form method="POST" action="{{ route('admin.gel-formats.destroy', $format) }}" class="px-4 pb-2 -mt-2 flex justify-end" onsubmit="return confirm('{{ __('Supprimer ce format ?') }}');">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="text-xs font-medium text-red-600 dark:text-red-400 hover:text-red-800">{{ __('Supprimer') }}</button>
                    </form>
                @endforeach
            </div>
        </div>
    </div>
</x-app-layout>
