// Calcul Ratio LED — visualisation SVG (vanilla JS, aucune dépendance).
// Dessine le mur LED complet, la grille de dalles, les zones retirées (crop)
// et la zone vidéo conservée, à partir des données déjà calculées par logic.js.
import { videoZoneOffset } from './logic.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgElement(tag, attributes = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
    return node;
}

function drawPanelGrid(svg, native, grid) {
    const panelWidthPx = native.width / grid.countWidth;
    const panelHeightPx = native.height / grid.countHeight;
    const strokeWidth = Math.max(Math.min(native.width, native.height) / 500, 1);

    for (let i = 1; i < grid.countWidth; i += 1) {
        const x = i * panelWidthPx;
        svg.appendChild(createSvgElement('line', {
            x1: x, y1: 0, x2: x, y2: native.height,
            class: 'stroke-slate-300 dark:stroke-slate-700',
            'stroke-width': strokeWidth,
        }));
    }

    for (let i = 1; i < grid.countHeight; i += 1) {
        const y = i * panelHeightPx;
        svg.appendChild(createSvgElement('line', {
            x1: 0, y1: y, x2: native.width, y2: y,
            class: 'stroke-slate-300 dark:stroke-slate-700',
            'stroke-width': strokeWidth,
        }));
    }
}

function drawCroppedBands(svg, native, crop) {
    if (crop.none || crop.fill) {
        return;
    }

    const horizontal = crop.axis === 'width';

    if (crop.before > 0) {
        svg.appendChild(createSvgElement('rect', {
            x: 0,
            y: 0,
            width: horizontal ? crop.before : native.width,
            height: horizontal ? native.height : crop.before,
            class: 'fill-slate-400/50 dark:fill-slate-600/50',
        }));
    }

    if (crop.after > 0) {
        svg.appendChild(createSvgElement('rect', {
            x: horizontal ? native.width - crop.after : 0,
            y: horizontal ? 0 : native.height - crop.after,
            width: horizontal ? crop.after : native.width,
            height: horizontal ? native.height : crop.after,
            class: 'fill-slate-400/50 dark:fill-slate-600/50',
        }));
    }
}

/**
 * Mode « remplir le mur » : parties de l'image qui dépassent du mur (perdues),
 * en rouge hachuré de part et d'autre.
 */
function drawLostImage(svg, native, canvas, crop) {
    if (!crop.fill || crop.none) {
        return;
    }

    const horizontal = crop.axis === 'width';
    const strokeWidth = Math.max(Math.min(native.width, native.height) / 300, 1.5);
    const bands = [
        { start: -crop.before, size: crop.before },
        { start: native[crop.axis], size: crop.after },
    ];

    bands.filter((band) => band.size > 0).forEach((band) => {
        svg.appendChild(createSvgElement('rect', {
            x: horizontal ? band.start : 0,
            y: horizontal ? 0 : band.start,
            width: horizontal ? band.size : canvas.width,
            height: horizontal ? canvas.height : band.size,
            class: 'fill-red-500/20 stroke-red-500',
            'stroke-width': strokeWidth,
            'stroke-dasharray': `${strokeWidth * 4} ${strokeWidth * 3}`,
        }));
    });
}

function drawVideoZone(svg, native, canvas, crop) {
    const { x: zoneX, y: zoneY } = videoZoneOffset(crop);
    const strokeWidth = Math.max(Math.min(native.width, native.height) / 200, 2);

    svg.appendChild(createSvgElement('rect', {
        x: zoneX, y: zoneY, width: canvas.width, height: canvas.height,
        class: 'fill-none stroke-orange-500',
        'stroke-width': strokeWidth,
    }));
}

/**
 * Redessine entièrement la visualisation dans `container` à partir du
 * résultat calculé (native, canvas, crop, grid). Purement DOM/SVG, aucune
 * dépendance externe.
 */
export function renderWallVisualization(container, { native, canvas, crop, grid }) {
    container.innerHTML = '';

    // En mode « remplir le mur », la zone vidéo déborde : le cadre englobe mur et image.
    const offset = videoZoneOffset(crop);
    const minX = Math.min(0, offset.x);
    const minY = Math.min(0, offset.y);
    const boxWidth = Math.max(native.width, offset.x + canvas.width) - minX;
    const boxHeight = Math.max(native.height, offset.y + canvas.height) - minY;

    const svg = createSvgElement('svg', {
        viewBox: `${minX} ${minY} ${boxWidth} ${boxHeight}`,
        width: '100%',
        role: 'img',
        'aria-label': crop.fill
            ? `Mur LED ${native.width} sur ${native.height} pixels entièrement utilisé, image ${canvas.width} sur ${canvas.height} pixels rognée de ${crop.total} pixels`
            : `Mur LED ${native.width} sur ${native.height} pixels, zone vidéo ${canvas.width} sur ${canvas.height} pixels`,
    });

    svg.appendChild(createSvgElement('rect', {
        x: 0, y: 0, width: native.width, height: native.height,
        class: 'fill-slate-100 dark:fill-slate-900',
    }));

    drawPanelGrid(svg, native, grid);
    drawCroppedBands(svg, native, crop);
    drawLostImage(svg, native, canvas, crop);
    drawVideoZone(svg, native, canvas, crop);

    container.appendChild(svg);
}

/** Vide la visualisation (état d'erreur : aucune donnée fiable à représenter). */
export function clearWallVisualization(container) {
    container.innerHTML = '';
}
