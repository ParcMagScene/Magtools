@props(['title' => null, 'framed' => false])

@php
    $spacing = $framed
        ? 'rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6'
        : 'pt-8 border-t border-slate-200 dark:border-slate-700 first:pt-0 first:border-t-0';
@endphp

<section {{ $attributes->merge(['class' => "space-y-4 $spacing"]) }}>
    @if ($title)
        <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {{ $title }}
        </h3>
    @endif

    {{ $slot }}
</section>
