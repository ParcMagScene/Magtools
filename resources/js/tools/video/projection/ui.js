// Calcul de projection — interactivité temps réel (vanilla JS).
import { computeProjection, formatNumber, ValidationError } from './logic.js';

function readNumber(field) {
    const input = document.querySelector(`[data-field="${field}"]`);
    return input && input.value !== '' ? Number(input.value) : NaN;
}

function selectOption(container, button) {
    container.querySelectorAll('[data-selected]').forEach((option) => {
        option.dataset.selected = option === button ? 'true' : 'false';
    });
}

/**
 * Vue de dessus : projecteur, faisceau, écran, avec la distance et la largeur.
 * Dessinée à la largeur réelle du bloc (en pixels) pour garder un texte lisible sur téléphone.
 */
function renderTopView({ distance, width, distanceLabel, viewWidth }) {
    const projectorX = 56;
    const scale = Math.min((viewWidth - projectorX - 90) / distance, 130 / width);
    const screenX = projectorX + distance * scale;
    const halfWidth = (width * scale) / 2;
    // Hauteur ajustée au dessin : faisceau + cote de distance en dessous.
    const centerY = Math.max(halfWidth, 14) + 16;
    const viewHeight = centerY + Math.max(halfWidth, 14) + 52;

    return `<svg viewBox="0 0 ${viewWidth} ${viewHeight}" width="${viewWidth}" height="${viewHeight}" class="max-w-full h-auto" role="img" aria-label="Projecteur à ${distanceLabel} d'un écran de ${formatNumber(width)} m">
        <rect x="${projectorX - 26}" y="${centerY - 11}" width="26" height="22" rx="4" class="fill-slate-500 dark:fill-slate-400"/>
        <polygon points="${projectorX},${centerY} ${screenX},${centerY - halfWidth} ${screenX},${centerY + halfWidth}" class="fill-orange-500/15 stroke-orange-500" stroke-width="1"/>
        <line x1="${screenX}" y1="${centerY - halfWidth}" x2="${screenX}" y2="${centerY + halfWidth}" class="stroke-slate-800 dark:stroke-slate-100" stroke-width="4" stroke-linecap="round"/>
        <line x1="${projectorX}" y1="${centerY + halfWidth + 22}" x2="${screenX}" y2="${centerY + halfWidth + 22}" class="stroke-slate-400 dark:stroke-slate-500" stroke-width="1"/>
        <text x="${(projectorX + screenX) / 2}" y="${centerY + halfWidth + 40}" text-anchor="middle" font-size="14" font-weight="600" class="fill-slate-700 dark:fill-slate-200">${distanceLabel}</text>
        <text x="${screenX + 12}" y="${centerY + 5}" font-size="14" font-weight="600" class="fill-slate-700 dark:fill-slate-200">${formatNumber(width)} m</text>
        <text x="${projectorX - 13}" y="${centerY + 30}" text-anchor="middle" font-size="12" class="fill-slate-500 dark:fill-slate-400">Projecteur</text>
    </svg>`;
}

function initProjectionCalculator() {
    const visualization = document.querySelector('[data-role="visualization"]');
    if (!visualization) {
        return;
    }

    const modeOptions = document.querySelector('[data-role="mode-options"]');
    const aspectOptions = document.querySelector('[data-role="aspect-options"]');
    const errorBanner = document.querySelector('[data-role="error-banner"]');
    const setResult = (name, value) => {
        document.querySelector(`[data-result="${name}"]`).textContent = value;
    };

    let mode = 'size';
    let aspect = 1.7778;

    function update() {
        try {
            const result = computeProjection({
                mode,
                width: readNumber('image-width'),
                distance: readNumber('throw-distance'),
                aspect,
                throwMin: readNumber('throw-min'),
                throwMax: readNumber('throw-max'),
                ambientLux: readNumber('ambient'),
                gain: readNumber('screen-gain'),
            });

            errorBanner.classList.add('hidden');

            const rangeLabel = document.querySelector('[data-role="range-stat"] div');
            let distanceLabel;

            if (mode === 'size') {
                const { min, max } = result.distanceRange;
                distanceLabel = min === max ? `${formatNumber(min, 1)} m` : `${formatNumber(min, 1)} à ${formatNumber(max, 1)} m`;
                rangeLabel.textContent = 'Distance (plage du zoom)';
                setResult('range', distanceLabel);
            } else {
                const { min, max } = result.widthRange;
                distanceLabel = `${formatNumber(readNumber('throw-distance'), 1)} m`;
                rangeLabel.textContent = 'Largeur possible (zoom)';
                setResult('range', min === max ? `${formatNumber(max)} m` : `${formatNumber(min)} à ${formatNumber(max)} m`);
            }

            setResult('size', `${formatNumber(result.width)} × ${formatNumber(result.height)} m`);
            setResult('diagonal', `${formatNumber(result.diagonal)} m (${Math.round(result.diagonal / 0.0254)}")`);
            setResult('lumens', `${result.lumens.toLocaleString('fr-FR')} lm`);

            const drawnDistance = mode === 'size' ? result.distanceRange.max : readNumber('throw-distance');
            visualization.innerHTML = renderTopView({
                distance: drawnDistance,
                width: result.width,
                distanceLabel,
                viewWidth: Math.max(280, visualization.clientWidth - 16),
            });
        } catch (error) {
            if (!(error instanceof ValidationError)) {
                throw error;
            }

            document.querySelector('[data-role="error-message"]').textContent = error.message;
            errorBanner.classList.remove('hidden');
            visualization.innerHTML = '';
            ['range', 'size', 'diagonal', 'lumens'].forEach((name) => setResult(name, '–'));
        }
    }

    modeOptions.addEventListener('click', (event) => {
        const button = event.target.closest('[data-mode]');
        if (!button) {
            return;
        }

        mode = button.dataset.mode;
        selectOption(modeOptions, button);
        document.querySelector('[data-role="size-field"]').classList.toggle('hidden', mode !== 'size');
        document.querySelector('[data-role="distance-field"]').classList.toggle('hidden', mode !== 'distance');
        update();
    });

    aspectOptions.addEventListener('click', (event) => {
        const button = event.target.closest('[data-aspect]');
        if (button) {
            aspect = Number(button.dataset.aspect);
            selectOption(aspectOptions, button);
            update();
        }
    });

    document.querySelectorAll('[data-field]').forEach((input) => input.addEventListener('input', update));

    // Le dessin suit la largeur de l'écran (rotation du téléphone, redimensionnement).
    let resizeFrame = null;
    window.addEventListener('resize', () => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(update);
    });

    update();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProjectionCalculator);
} else {
    initProjectionCalculator();
}
