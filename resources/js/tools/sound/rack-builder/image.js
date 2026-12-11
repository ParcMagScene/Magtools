// Rack Builder — rastérisation des vues SVG (PDF et export PNG), en version « plan » sur fond
// blanc pour l'impression.
import { renderPrintRackSvg } from './svg.js';

const BACKGROUND = '#ffffff';

export function svgSize(svgMarkup) {
    const [, , width, height] = /viewBox="([^"]+)"/.exec(svgMarkup)[1].split(' ').map(Number);
    return { width, height };
}

function loadSvgImage(svgMarkup) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Rendu du rack impossible.'));
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
    });
}

/**
 * Rastérise un SVG (même rendu qu'à l'écran). JPEG + taille plafonnée pour le PDF :
 * un PNG non compressé ferait peser le fichier plusieurs dizaines de Mo.
 */
export async function svgToJpeg(svgMarkup, maxPixels = 2400) {
    const { width, height } = svgSize(svgMarkup);
    const image = await loadSvgImage(svgMarkup);
    const scale = Math.min(3, maxPixels / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);

    const context = canvas.getContext('2d');
    context.fillStyle = BACKGROUND;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL('image/jpeg', 0.9);
}

function slugify(value) {
    return (value || 'rack')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'rack';
}

export function fileSlug(value) {
    return slugify(value);
}

/** Télécharge une image PNG du rack (faces avant et arrière côte à côte, avec titre). */
export async function downloadRackPng(rack, projectName = '') {
    const faces = ['front', 'rear'].map((face) => renderPrintRackSvg({ rackUnits: rack.rackUnits, items: rack.items, face }));
    const size = svgSize(faces[0]);
    const scale = Math.min(2, 2600 / Math.max(size.width * 2, size.height));
    const gap = 30;
    const header = 70;
    const padding = 30;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round((size.width * 2 + gap) * scale + padding * 2);
    canvas.height = Math.round(size.height * scale + header + padding * 2);

    const context = canvas.getContext('2d');
    context.fillStyle = BACKGROUND;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = '#0f172a';
    context.font = 'bold 30px Helvetica, Arial, sans-serif';
    context.fillText(rack.name || 'Rack', padding, padding + 30);

    context.fillStyle = '#475569';
    context.font = '18px Helvetica, Arial, sans-serif';
    context.fillText(`${projectName ? `${projectName} · ` : ''}${rack.rackUnits}U · Magscene Tools`, padding, padding + 58);

    const images = await Promise.all(faces.map(loadSvgImage));
    images.forEach((image, index) => {
        context.drawImage(
            image,
            padding + index * (size.width + gap) * scale,
            padding + header,
            size.width * scale,
            size.height * scale,
        );
    });

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rack_${slugify(rack.name)}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
