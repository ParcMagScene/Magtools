@csrf

<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
        <x-input-label for="manufacturer" :value="__('Marque')" />
        <x-text-input id="manufacturer" name="manufacturer" type="text" class="block mt-1 w-full" :value="old('manufacturer', $fixture->manufacturer)" required placeholder="Robe" />
        <x-input-error :messages="$errors->get('manufacturer')" class="mt-2" />
    </div>

    <div>
        <x-input-label for="model" :value="__('Modèle')" />
        <x-text-input id="model" name="model" type="text" class="block mt-1 w-full" :value="old('model', $fixture->model)" required placeholder="MegaPointe" />
        <x-input-error :messages="$errors->get('model')" class="mt-2" />
    </div>
</div>

<div class="sm:w-1/2">
    <x-input-label for="power_w" :value="__('Consommation (W)')" />
    <x-text-input id="power_w" name="power_w" type="number" min="1" max="20000" class="block mt-1 w-full" :value="old('power_w', $fixture->power_w)" placeholder="370" />
    @if ($fixture->suggested_power_w)
        <p class="mt-1 text-xs text-amber-600 dark:text-amber-400">{{ __('Conso proposée depuis la page Bloc : :power W.', ['power' => $fixture->suggested_power_w]) }}</p>
    @endif
    <x-input-error :messages="$errors->get('power_w')" class="mt-2" />
</div>

{{-- Modes : lignes ajoutées / retirées à la volée (Alpine) --}}
<div x-data="{ modes: @js(array_values(old('modes', $modes))) }" class="space-y-2">
    <x-input-label :value="__('Modes (nom et nombre de canaux DMX)')" />

    <template x-for="(mode, index) in modes" :key="index">
        <div class="flex items-center gap-2">
            <input type="text" :name="`modes[${index}][name]`" x-model="mode.name" required maxlength="120" placeholder="{{ __('Nom du mode') }}"
                class="flex-1 min-w-0 border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm">
            <input type="number" :name="`modes[${index}][channels]`" x-model="mode.channels" required min="1" max="512" placeholder="{{ __('Canaux') }}"
                class="w-28 border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm">
            <button type="button" @click="modes.splice(index, 1)" x-show="modes.length > 1" class="px-2 text-red-600 hover:text-red-800" aria-label="{{ __('Retirer ce mode') }}">✕</button>
        </div>
    </template>

    <button type="button" @click="modes.push({ name: '', channels: '' })" class="text-sm font-medium text-orange-600 hover:text-orange-700">
        {{ __('+ Ajouter un mode') }}
    </button>

    <x-input-error :messages="$errors->get('modes')" class="mt-2" />
    <x-input-error :messages="collect($errors->get('modes.*'))->flatten()->unique()->all()" class="mt-2" />
</div>
