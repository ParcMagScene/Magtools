<x-app-layout>
    <x-slot name="header">
        <h2 class="font-semibold text-xl text-slate-800 dark:text-slate-100 leading-tight">
            <a href="{{ route('prep-lists.index') }}" class="hover:text-orange-600 dark:hover:text-orange-400">{{ __('Mes listes') }}</a>
            <span class="text-slate-400 dark:text-slate-600">/</span>
            {{ $prepList->name }}
        </h2>
    </x-slot>

    <div class="py-12 sm:py-16">
        <div class="max-w-sm mx-auto px-4">
            <form method="POST" action="{{ route('prep-lists.unlock.attempt', $prepList) }}" class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 space-y-4 text-center">
                @csrf
                <div class="text-3xl" aria-hidden="true">🔒</div>
                <h3 class="text-lg font-semibold text-slate-900 dark:text-white">{{ __('Liste protégée') }}</h3>
                <p class="text-sm text-slate-500 dark:text-slate-400">{{ __('Tape le code à 4 chiffres de « :name ».', ['name' => $prepList->name]) }}</p>

                <label for="code" class="sr-only">{{ __('Code de la liste') }}</label>
                <input type="password" id="code" name="code" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autofocus autocomplete="off"
                    class="mx-auto block w-40 py-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-center text-2xl font-bold tracking-[0.6em] focus:border-orange-500 focus:ring-orange-500">
                <x-input-error :messages="$errors->get('code')" />

                <button type="submit" class="w-full px-4 py-3 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Ouvrir la liste') }}</button>
                <p class="text-xs text-slate-400 dark:text-slate-500">{{ __('Le code admin ouvre toutes les listes.') }}</p>
            </form>
        </div>
    </div>
</x-app-layout>
