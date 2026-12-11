// Répartition sur pont — interactivité temps réel (vanilla JS, aucune dépendance).
// Relie l'interface (data-attributes) aux fonctions pures de logic.js.
import { computeTrussSpacing, coteFrom, formatMeters, ValidationError } from './logic.js';

const REFERENCE_NOTES = {
    jardin: 'Cotes mesurées depuis le bout jardin du pont.',
    center: 'Cotes mesurées depuis le centre du pont (repère rouge), de chaque côté.',
    cour: 'Cotes mesurées depuis le bout cour du pont.',
};

function readNumber(field) {
    const input = document.querySelector(`[data-field="${field}"]`);
    return input && input.value !== '' ? Number(input.value) : NaN;
}

/** Visuel simple : une ligne (le pont), un point par machine, la cote sous chaque point. */
/**
 * Le dessin est fait à la largeur réelle du bloc (en pixels) : le texte garde sa taille
 * sur téléphone, et on n'affiche qu'une cote sur N quand les machines sont trop serrées.
 */
function renderVisualization({ length, positions, reference, width }) {
    const padding = 30;
    const lineY = 46;
    const scale = (width - padding * 2) / length;
    const toX = (meters) => padding + meters * scale;
    const spacingPx = positions.length > 1 ? (positions[1] - positions[0]) * scale : width;
    const labelStep = Math.max(1, Math.ceil(44 / spacingPx));

    let markup = `<svg viewBox="0 0 ${width} 92" width="${width}" height="92" class="max-w-full h-auto" role="img" aria-label="Pont de ${formatMeters(length)} m avec ${positions.length} machine(s)">`;
    markup += `<text x="${padding}" y="16" class="fill-slate-500 dark:fill-slate-400" font-size="12">Jardin</text>`;
    markup += `<text x="${width - padding}" y="16" text-anchor="end" class="fill-slate-500 dark:fill-slate-400" font-size="12">Cour</text>`;
    markup += `<line x1="${toX(0)}" y1="${lineY}" x2="${toX(length)}" y2="${lineY}" class="stroke-slate-400 dark:stroke-slate-500" stroke-width="2.5" stroke-linecap="round"/>`;

    if (reference === 'center') {
        markup += `<line x1="${toX(length / 2)}" y1="${lineY - 14}" x2="${toX(length / 2)}" y2="${lineY + 14}" class="stroke-red-500" stroke-width="3" stroke-linecap="round"/>`;
    }

    positions.forEach((position, index) => {
        const x = toX(position);
        markup += `<circle cx="${x}" cy="${lineY}" r="6.5" class="fill-orange-500"/>`;

        if (index % labelStep === 0) {
            markup += `<text x="${x}" y="${lineY + 28}" text-anchor="middle" class="fill-slate-700 dark:fill-slate-200" font-size="12" font-weight="600">${formatMeters(coteFrom(position, length, reference))}</text>`;
        }
    });

    return `${markup}</svg>`;
}

function initTrussSpacing() {
    const visualization = document.querySelector('[data-role="visualization"]');
    if (!visualization) {
        return;
    }

    const referenceOptions = document.querySelector('[data-role="reference-options"]');
    const marginJardinInput = document.querySelector('[data-field="margin-jardin"]');
    const marginCourInput = document.querySelector('[data-field="margin-cour"]');
    const errorBanner = document.querySelector('[data-role="error-banner"]');
    const errorMessage = document.querySelector('[data-role="error-message"]');
    const positionsList = document.querySelector('[data-role="positions"]');
    const setResult = (name, value) => {
        document.querySelector(`[data-result="${name}"]`).textContent = value;
    };

    let reference = 'jardin';

    function update() {
        const length = readNumber('truss-length');

        try {
            const result = computeTrussSpacing({
                length,
                count: readNumber('fixture-count'),
                marginJardin: readNumber('margin-jardin'),
                marginCour: readNumber('margin-cour'),
            });

            errorBanner.classList.add('hidden');
            visualization.innerHTML = renderVisualization({ length, positions: result.positions, reference, width: Math.max(280, visualization.clientWidth - 16) });
            setResult('gap', result.gap === null ? '–' : `${formatMeters(result.gap)} m`);
            setResult('usable', `${formatMeters(result.usable)} m`);
            setResult('reference-note', REFERENCE_NOTES[reference]);

            positionsList.innerHTML = result.positions.map((position, index) => `
                <div class="flex items-baseline justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2">
                    <span class="text-xs font-semibold text-slate-400 dark:text-slate-500">${index + 1}</span>
                    <span class="font-semibold text-slate-900 dark:text-white">${formatMeters(coteFrom(position, length, reference))} m</span>
                </div>`).join('');
        } catch (error) {
            if (!(error instanceof ValidationError)) {
                throw error;
            }

            errorMessage.textContent = error.message;
            errorBanner.classList.remove('hidden');
            visualization.innerHTML = '';
            positionsList.innerHTML = '';
            setResult('gap', '–');
            setResult('usable', '–');
        }
    }

    ['truss-length', 'fixture-count', 'margin-cour'].forEach((field) => {
        document.querySelector(`[data-field="${field}"]`).addEventListener('input', update);
    });

    // La marge cour suit la marge jardin ; une saisie directe de la marge cour ne touche qu'à elle.
    marginJardinInput.addEventListener('input', () => {
        marginCourInput.value = marginJardinInput.value;
        update();
    });

    referenceOptions.addEventListener('click', (event) => {
        const button = event.target.closest('[data-reference]');
        if (!button) {
            return;
        }

        reference = button.dataset.reference;
        referenceOptions.querySelectorAll('[data-reference]').forEach((option) => {
            option.dataset.selected = option === button ? 'true' : 'false';
        });
        update();
    });

    // Le dessin suit la largeur de l'écran (rotation du téléphone, redimensionnement).
    let resizeFrame = null;
    window.addEventListener('resize', () => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(update);
    });

    update();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTrussSpacing);
} else {
    initTrussSpacing();
}
