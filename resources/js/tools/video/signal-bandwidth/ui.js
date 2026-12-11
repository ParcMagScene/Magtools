// Débit des signaux vidéo — interactivité temps réel (vanilla JS).
import { COLOR_FORMATS, computeSignal, formatGbps, FRAME_RATES, RESOLUTIONS } from './logic.js';

function fillSelect(select, options, selectedValue) {
    select.innerHTML = options
        .map(({ value, label }) => `<option value="${value}" ${String(value) === String(selectedValue) ? 'selected' : ''}>${label}</option>`)
        .join('');
}

function initSignalBandwidth() {
    const linksContainer = document.querySelector('[data-role="links"]');
    if (!linksContainer) {
        return;
    }

    const resolutionSelect = document.querySelector('[data-field="resolution"]');
    const frameRateSelect = document.querySelector('[data-field="frame-rate"]');
    const colorSelect = document.querySelector('[data-field="color-format"]');

    fillSelect(resolutionSelect, RESOLUTIONS, '1080p');
    fillSelect(frameRateSelect, FRAME_RATES.map((rate) => ({ value: rate, label: `${rate} i/s` })), 50);
    fillSelect(colorSelect, COLOR_FORMATS, '422-10');

    function update() {
        const result = computeSignal({
            resolution: resolutionSelect.value,
            frameRate: Number(frameRateSelect.value),
            colorFormat: colorSelect.value,
        });

        document.querySelector('[data-result="sdi"]').textContent = formatGbps(result.sdiGbps);
        document.querySelector('[data-result="hdmi"]').textContent = formatGbps(result.hdmiGbps);
        document.querySelector('[data-result="clock"]').textContent = `${result.clockMhz.toFixed(2).replace('.', ',')} MHz`;

        linksContainer.innerHTML = result.links.map((link) => `
            <div class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 px-4 py-3">
                <div class="sm:w-44 shrink-0">
                    <div class="font-semibold text-slate-900 dark:text-white">${link.name}</div>
                    <div class="text-xs text-slate-500 dark:text-slate-400">${formatGbps(link.capacityGbps)} max</div>
                </div>
                <span class="self-start sm:self-auto shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${link.fits
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                    : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400'}">${link.fits ? 'Passe' : 'Trop lourd'}</span>
                <div class="text-sm text-slate-600 dark:text-slate-300">${link.cable}</div>
            </div>`).join('');
    }

    [resolutionSelect, frameRateSelect, colorSelect].forEach((select) => select.addEventListener('change', update));

    update();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSignalBandwidth);
} else {
    initSignalBandwidth();
}
