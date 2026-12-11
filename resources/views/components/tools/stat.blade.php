@props(['label'])

<div {{ $attributes->merge(['class' => 'p-4 sm:p-5 bg-white dark:bg-slate-800']) }}>
    <div class="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {{ $label }}
    </div>
    <div class="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
        {{ $slot }}
    </div>
</div>
