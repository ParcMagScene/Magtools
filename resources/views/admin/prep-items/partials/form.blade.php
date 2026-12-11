@csrf

<div class="grid grid-cols-1 sm:grid-cols-[12rem_1fr] gap-4">
    <div>
        <x-input-label for="reference" :value="__('Référence (code article)')" />
        <x-text-input id="reference" name="reference" type="text" class="block mt-1 w-full font-mono" :value="old('reference', $item->reference)" required maxlength="60" placeholder="DMX5/010M" />
        <x-input-error :messages="$errors->get('reference')" class="mt-2" />
    </div>
    <div>
        <x-input-label for="name" :value="__('Désignation')" />
        <x-text-input id="name" name="name" type="text" class="block mt-1 w-full" :value="old('name', $item->name)" required maxlength="255" placeholder="Câble DMX 5 pts 10m" />
        <x-input-error :messages="$errors->get('name')" class="mt-2" />
    </div>
</div>

<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    @foreach (['family' => ['Famille', $families, 'Éclairage'], 'category' => ['Catégorie', $categories, 'Câblage'], 'kind' => ['Type', $kinds, 'DMX']] as $field => [$label, $options, $placeholder])
        <div>
            <x-input-label :for="$field" :value="__($label)" />
            <x-text-input :id="$field" :name="$field" type="text" class="block mt-1 w-full" :value="old($field, $item->$field)" maxlength="120" :placeholder="$placeholder" :list="$field.'-options'" autocomplete="off" />
            <datalist id="{{ $field }}-options">
                @foreach ($options as $option)
                    <option value="{{ $option }}"></option>
                @endforeach
            </datalist>
            <x-input-error :messages="$errors->get($field)" class="mt-2" />
        </div>
    @endforeach
</div>
<p class="text-xs text-slate-500 dark:text-slate-400">{{ __('Les champs proposent les familles, catégories et types existants ; en taper un nouveau le crée. Sans famille, la référence reste « à classer ».') }}</p>

<label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
    <input type="hidden" name="unavailable" value="0">
    <input type="checkbox" name="unavailable" value="1" @checked(old('unavailable', $item->unavailable)) class="rounded border-slate-300 text-orange-500 focus:ring-orange-500">
    {{ __('Indisponible (toujours proposée dans les listes, avec une alerte ⚠)') }}
</label>

<fieldset class="space-y-3 rounded-2xl border border-slate-200 dark:border-slate-700 p-4">
    <legend class="px-1 text-sm font-semibold text-slate-700 dark:text-slate-200">{{ __('Tableau des câbles') }}</legend>
    <div class="grid grid-cols-1 sm:grid-cols-[10rem_1fr_1fr_7rem] gap-3">
        <div>
            <x-input-label for="cable_category" :value="__('Onglet')" />
            <select id="cable_category" name="cable_category" class="block mt-1 w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm">
                <option value="">{{ __('Pas dans les tableaux') }}</option>
                @foreach ($cableCategories as $cableCategory)
                    <option value="{{ $cableCategory->value }}" @selected(old('cable_category', $item->cable_category?->value) === $cableCategory->value)>{{ $cableCategory->label() }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <x-input-label for="cable_section" :value="__('Section')" />
            <x-text-input id="cable_section" name="cable_section" type="text" class="block mt-1 w-full" :value="old('cable_section', $item->cable_section)" maxlength="120" placeholder="DMX" />
        </div>
        <div>
            <x-input-label for="cable_row" :value="__('Ligne du tableau')" />
            <x-text-input id="cable_row" name="cable_row" type="text" class="block mt-1 w-full" :value="old('cable_row', $item->cable_row)" maxlength="160" placeholder="Câble DMX 5 pts" />
        </div>
        <div>
            <x-input-label for="cable_length_m" :value="__('Longueur (m)')" />
            <x-text-input id="cable_length_m" name="cable_length_m" type="number" step="0.1" min="0.1" class="block mt-1 w-full" :value="old('cable_length_m', $item->cable_length_m)" placeholder="10" />
        </div>
    </div>
    <x-input-error :messages="$errors->get('cable_row')" />
    <x-input-error :messages="$errors->get('cable_length_m')" />
    <p class="text-xs text-slate-500 dark:text-slate-400">{{ __('Les références avec la même ligne forment une ligne du tableau, une colonne par longueur. Sans longueur, la référence va dans les accessoires sous le tableau.') }}</p>
</fieldset>

<label class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
    <input type="hidden" name="hidden" value="0">
    <input type="checkbox" name="hidden" value="1" @checked(old('hidden', $item->hidden)) class="rounded border-slate-300 text-orange-500 focus:ring-orange-500">
    {{ __('Masquer dans les listes (elle n\'est plus proposée, mais reste dans les listes qui l\'utilisent)') }}
</label>
