@csrf

<div>
    <x-input-label for="category" :value="__('Catégorie')" />
    <select id="category" name="category" required
        class="block mt-1 w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm">
        @foreach ($categories as $category)
            <option value="{{ $category->value }}" @selected(old('category', $device->category?->value) === $category->value)>
                {{ $category->label() }}
            </option>
        @endforeach
    </select>
    <x-input-error :messages="$errors->get('category')" class="mt-2" />
</div>

<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
        <x-input-label for="brand" :value="__('Marque')" />
        <x-text-input id="brand" name="brand" type="text" class="block mt-1 w-full" :value="old('brand', $device->brand)" required placeholder="Shure" />
        <x-input-error :messages="$errors->get('brand')" class="mt-2" />
    </div>

    <div>
        <x-input-label for="model" :value="__('Modèle')" />
        <x-text-input id="model" name="model" type="text" class="block mt-1 w-full" :value="old('model', $device->model)" required placeholder="ULXD4Q" />
        <x-input-error :messages="$errors->get('model')" class="mt-2" />
    </div>
</div>

<div>
    <x-input-label for="description" :value="__('Description (facultatif)')" />
    <x-text-input id="description" name="description" type="text" class="block mt-1 w-full" :value="old('description', $device->description)" placeholder="{{ __('Récepteur numérique 4 canaux') }}" />
    <x-input-error :messages="$errors->get('description')" class="mt-2" />
</div>

<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
        <x-input-label for="rack_units" :value="__('Hauteur (U)')" />
        <x-text-input id="rack_units" name="rack_units" type="number" min="1" max="20" class="block mt-1 w-full" :value="old('rack_units', $device->rack_units)" required />
        <x-input-error :messages="$errors->get('rack_units')" class="mt-2" />
    </div>

    <div>
        <x-input-label for="color" :value="__('Couleur de façade')" />
        <input id="color" name="color" type="color" value="{{ old('color', $device->color) }}" class="block mt-1 h-10 w-full rounded-md border-gray-300 shadow-sm" />
        <x-input-error :messages="$errors->get('color')" class="mt-2" />
    </div>
</div>

<div>
    <input type="hidden" name="available" value="0">
    <label for="available" class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-slate-300">
        <input id="available" name="available" type="checkbox" value="1" @checked(old('available', $device->available ?? true))
            class="rounded border-gray-300 text-orange-500 shadow-sm focus:ring-orange-500">
        {{ __('Disponible chez MagScene') }}
    </label>
    <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ __('Décoché : l\'appareil reste dans la bibliothèque, mais un symbole d\'alerte s\'affiche dans le rack.') }}</p>
    <x-input-error :messages="$errors->get('available')" class="mt-2" />
</div>

<div>
    <input type="hidden" name="half_width" value="0">
    <label for="half_width" class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-slate-300">
        <input id="half_width" name="half_width" type="checkbox" value="1" @checked(old('half_width', $device->half_width))
            class="rounded border-gray-300 text-orange-500 shadow-sm focus:ring-orange-500">
        {{ __('Demi-largeur (½ rack, 1U uniquement)') }}
    </label>
    <x-input-error :messages="$errors->get('half_width')" class="mt-2" />
</div>

<div>
    <x-input-label for="channels" :value="__('Nombre de canaux (facultatif)')" />
    <x-text-input id="channels" name="channels" type="number" min="1" max="64" class="block mt-1 w-full sm:w-40" :value="old('channels', $device->channels)" />
    <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ __('Sert au rendu de la façade (un écran par canal pour les HF et les ears).') }}</p>
    <x-input-error :messages="$errors->get('channels')" class="mt-2" />
</div>

<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div>
        <x-input-label for="depth_mm" :value="__('Profondeur (mm)')" />
        <x-text-input id="depth_mm" name="depth_mm" type="number" min="1" class="block mt-1 w-full" :value="old('depth_mm', $device->depth_mm)" />
        <x-input-error :messages="$errors->get('depth_mm')" class="mt-2" />
    </div>

    <div>
        <x-input-label for="weight_kg" :value="__('Poids (kg)')" />
        <x-text-input id="weight_kg" name="weight_kg" type="number" min="0" step="0.1" class="block mt-1 w-full" :value="old('weight_kg', $device->weight_kg)" />
        <x-input-error :messages="$errors->get('weight_kg')" class="mt-2" />
    </div>

    <div>
        <x-input-label for="power_w" :value="__('Consommation (W)')" />
        <x-text-input id="power_w" name="power_w" type="number" min="0" class="block mt-1 w-full" :value="old('power_w', $device->power_w)" />
        <x-input-error :messages="$errors->get('power_w')" class="mt-2" />
    </div>
</div>
