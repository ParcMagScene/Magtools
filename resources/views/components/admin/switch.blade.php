{{-- Interrupteur de l'admin qui bascule sans recharger la page (voir adminSwitch dans app.js). --}}
@props(['action', 'on', 'label', 'onClass' => 'bg-emerald-500', 'offClass' => 'bg-slate-300 dark:bg-slate-600', 'dimRow' => false])

<form method="POST" action="{{ $action }}" x-data="adminSwitch({{ $on ? 'true' : 'false' }}, {{ $dimRow ? 'true' : 'false' }})" @submit.prevent="toggle($el)">
    @csrf
    @method('PATCH')
    {{-- Couleur et position pilotées par Alpine uniquement (une classe fixe ne serait pas retirée). --}}
    <button type="submit" role="switch" aria-checked="{{ $on ? 'true' : 'false' }}" :aria-checked="on.toString()" :disabled="busy" aria-label="{{ $label }}" title="{{ $label }}"
        class="relative inline-flex h-5 w-9 shrink-0 rounded-full transition" :class="on ? '{{ $onClass }}' : '{{ $offClass }}'">
        <span class="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all" :class="on ? 'left-[1.125rem]' : 'left-0.5'"></span>
    </button>
</form>
