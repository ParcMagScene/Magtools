// Générateur de Mire LED — gestion de l'aperçu redimensionné (jamais utilisé
// comme référence pour l'export : voir export.js qui régénère à scale=1).
import { generateMireCanvas } from './renderer.js';

const MAX_PREVIEW_SIZE = 900;

function previewScale(config) {
    return Math.min(1, MAX_PREVIEW_SIZE / Math.max(config.exportWidth, config.exportHeight));
}

export function renderPreview(container, config) {
    const canvas = generateMireCanvas(config, { scale: previewScale(config) });
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    canvas.style.display = 'block';
    canvas.style.borderRadius = '0.5rem';

    container.innerHTML = '';
    container.appendChild(canvas);
    return canvas;
}

let debounceTimer = null;

/** Redessine l'aperçu après un court délai (évite de régénérer un canvas à chaque frappe/clic). */
export function schedulePreviewUpdate(container, config, callback) {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        const canvas = renderPreview(container, config);
        callback?.(canvas);
    }, 120);
}
