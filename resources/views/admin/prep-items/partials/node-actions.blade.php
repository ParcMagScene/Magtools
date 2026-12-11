{{-- Actions sur une branche : renommer, masquer / réafficher. --}}
@php
    // Chaque @include passe family, category et kind explicitement (null si sans objet).
    $nodeFields = ['level' => $level, 'family' => $family, 'category' => $category, 'kind' => $kind];
    $allHidden = $node['hidden'] >= $node['count'];
@endphp

<div class="flex items-center gap-3 shrink-0 text-xs font-medium">
    <span class="text-slate-400">{{ $node['count'] }}@if ($node['hidden'] > 0) · {{ $node['hidden'] }} {{ __('masquée(s)') }}@endif</span>

    <div class="relative" x-data="{ renaming: false }" @keydown.escape="renaming = false" @click.outside="renaming = false">
        <button type="button" @click="renaming = ! renaming" class="text-slate-500 dark:text-slate-400 hover:text-orange-600">{{ __('Renommer') }}</button>
        <form x-show="renaming" x-cloak method="POST" action="{{ route('admin.prep-items.rename-node') }}" class="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 shadow-lg space-y-2">
            @csrf
            @foreach ($nodeFields as $field => $value)
                @if ($value !== null)
                    <input type="hidden" name="{{ $field }}" value="{{ $value }}">
                @endif
            @endforeach
            <input type="text" name="name" value="{{ $nodeFields[$level] }}" required maxlength="120" aria-label="{{ __('Nouveau nom') }}"
                class="w-full py-2 rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
            <button type="submit" class="w-full px-3 py-2 rounded-lg text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600">{{ __('Renommer') }}</button>
        </form>
    </div>

    <form method="POST" action="{{ route('admin.prep-items.hide-node') }}">
        @csrf
        @foreach ($nodeFields as $field => $value)
            @if ($value !== null)
                <input type="hidden" name="{{ $field }}" value="{{ $value }}">
            @endif
        @endforeach
        <input type="hidden" name="hidden" value="{{ $allHidden ? 0 : 1 }}">
        <button type="submit" class="{{ $allHidden ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400 hover:text-red-600' }}">{{ $allHidden ? __('Afficher') : __('Masquer') }}</button>
    </form>
</div>
