// Générateur de Mire LED — config pure (aucun DOM, aucun Canvas).
// Consomme le résultat déjà calculé par le Calcul Ratio (lastResult) sans
// jamais recalculer différemment la logique métier validée.
import { videoZoneOffset } from '../logic.js';

export const OUTLINE_COLORS = {
    orange: '#f97316',
    blue: '#3b82f6',
    green: '#22c55e',
    red: '#ef4444',
    violet: '#8b5cf6',
    white: '#ffffff',
};

export const ZONE_COLORS = {
    ...OUTLINE_COLORS,
    cyan: '#22d3ee',
};

export const BACKGROUND_COLORS = {
    black: '#000000',
    'dark-grey': '#262626',
    grey: '#6b7280',
    white: '#ffffff',
};

export const MIRE_DEFAULTS = {
    exportMode: 'wall', // 'wall' | 'video-zone'
    numbering: {
        enabled: true,
        style: 'numeric', // 'numeric' | 'coords' | 'none'
        directionH: 'ltr', // 'ltr' | 'rtl'
        directionV: 'ttb', // 'ttb' | 'btt'
    },
    outline: {
        enabled: true,
        color: 'orange',
        width: 1, // 1 | 2 | 3
    },
    videoZone: {
        show: true,
        color: 'cyan',
    },
    cropZones: {
        show: true,
    },
    background: 'black',
    info: {
        show: true,
        position: 'top-left', // 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
    },
    centerMarks: false,
};

export function cloneDefaults() {
    return JSON.parse(JSON.stringify(MIRE_DEFAULTS));
}

function rowLetter(index) {
    let n = index;
    let label = '';
    do {
        label = String.fromCharCode(65 + (n % 26)) + label;
        n = Math.floor(n / 26) - 1;
    } while (n >= 0);
    return label;
}

/** Libellé d'une dalle (col, row) selon le style et le sens choisis, ou null si désactivé. */
export function panelLabel(col, row, countWidth, countHeight, numbering) {
    if (!numbering.enabled || numbering.style === 'none') {
        return null;
    }

    const effCol = numbering.directionH === 'rtl' ? (countWidth - 1 - col) : col;
    const effRow = numbering.directionV === 'btt' ? (countHeight - 1 - row) : row;

    if (numbering.style === 'coords') {
        return `${rowLetter(effRow)}${effCol + 1}`;
    }

    return String(effRow * countWidth + effCol + 1);
}

/**
 * Construit la config de rendu à partir du dernier résultat calculé
 * (lastResult, voir ui.js du Calcul Ratio) et des options graphiques choisies
 * dans la modal. Aucune valeur métier (dalles, résolution, crop, ratio)
 * n'est recalculée : tout vient de lastResult.
 */
export function buildMireConfig(lastResult, options) {
    const { grid, native, canvas: videoZone, crop, position, ratioLabel, wallWidth, wallHeight, base } = lastResult;

    // Dérivées exactes (division entière garantie par construction du calculateur).
    const panelResWidth = native.width / grid.countWidth;
    const panelResHeight = native.height / grid.countHeight;

    const { x: zoneOffsetX, y: zoneOffsetY } = videoZoneOffset(crop);

    const exportMode = options.exportMode;
    const exportWidth = exportMode === 'video-zone' ? videoZone.width : native.width;
    const exportHeight = exportMode === 'video-zone' ? videoZone.height : native.height;

    // Décalage soustrait à toutes les coordonnées dessinées en mode "zone vidéo uniquement".
    const originX = exportMode === 'video-zone' ? zoneOffsetX : 0;
    const originY = exportMode === 'video-zone' ? zoneOffsetY : 0;

    return {
        exportMode,
        exportWidth,
        exportHeight,
        originX,
        originY,
        countWidth: grid.countWidth,
        countHeight: grid.countHeight,
        panelResWidth,
        panelResHeight,
        zone: { x: zoneOffsetX, y: zoneOffsetY, width: videoZone.width, height: videoZone.height },
        crop,
        native,
        wallWidth,
        wallHeight,
        usedWidth: grid.usedWidth,
        usedHeight: grid.usedHeight,
        ratioLabel,
        base,
        position,
        options,
    };
}
