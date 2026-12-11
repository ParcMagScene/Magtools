<x-guest-layout>
    <div class="mb-4 text-sm text-gray-600">
        {{ __('Accès réservé — entrez le code administrateur pour continuer.') }}
    </div>

    <x-auth-session-status class="mb-4" :status="session('status')" />

    <form method="POST" action="{{ route('admin.login.attempt') }}">
        @csrf

        <div>
            <x-input-label for="code" :value="__('Code d\'accès')" />
            <x-text-input id="code" class="block mt-1 w-full" type="password" name="code" inputmode="numeric" autofocus autocomplete="off" />
            <x-input-error :messages="$errors->get('code')" class="mt-2" />
        </div>

        <div class="flex items-center justify-end mt-4">
            <x-primary-button>
                {{ __('Accéder') }}
            </x-primary-button>
        </div>
    </form>
</x-guest-layout>
