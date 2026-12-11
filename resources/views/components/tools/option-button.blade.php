@props(['active' => false])

<button
    type="button"
    data-selected="{{ $active ? 'true' : 'false' }}"
    {{ $attributes->merge(['class' => 'option-button']) }}
>
    {{ $slot }}
</button>
