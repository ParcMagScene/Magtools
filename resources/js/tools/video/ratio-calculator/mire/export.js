// Générateur de Mire LED — export PNG à la résolution exacte (scale=1 toujours).
import { generateMireCanvas } from './renderer.js';

function sanitizeSegment(value) {
    return String(value).replace(',', '.').replace('.', 'p').replace(/[^a-zA-Z0-9p-]/g, '');
}

export function buildFileName(config) {
    const dims = `${sanitizeSegment(config.wallWidth)}x${sanitizeSegment(config.wallHeight)}m`;
    const ratio = sanitizeSegment(config.ratioLabel.replace(':', '-'));
    const resolution = `${config.exportWidth}x${config.exportHeight}`;
    const prefix = config.exportMode === 'video-zone' ? 'MagsceneTools_Mire_ZoneVideo' : 'MagsceneTools_Mire';

    return `${prefix}_${dims}_${ratio}_${resolution}.png`;
}

/** Génère le canvas à résolution réelle et déclenche le téléchargement du PNG. */
export function exportMirePng(config) {
    return new Promise((resolve, reject) => {
        const canvas = generateMireCanvas(config, { scale: 1 });

        canvas.toBlob((blob) => {
            if (!blob) {
                reject(new Error('La génération du PNG a échoué.'));
                return;
            }

            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = buildFileName(config);
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
            resolve();
        }, 'image/png');
    });
}
