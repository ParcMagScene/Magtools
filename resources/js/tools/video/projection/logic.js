// Calcul de projection — fonctions pures (aucun accès au DOM).
// Le ratio de projection d'une optique = distance ÷ largeur d'image ; un zoom a un ratio min et max.

export class ValidationError extends Error {}

/** Éclairement visé sur l'écran selon l'ambiance (lux). */
export const AMBIENCES = [
    { value: 100, label: 'Salle noire' },
    { value: 250, label: 'Spectacle, peu de lumière parasite' },
    { value: 500, label: 'Conférence, salle éclairée' },
    { value: 1000, label: 'Extérieur de nuit / forte lumière' },
];

/**
 * @param {{ mode: 'size'|'distance', width?: number, distance?: number, aspect: number,
 *           throwMin: number, throwMax: number, ambientLux: number, gain: number }} input
 */
export function computeProjection({ mode, width, distance, aspect, throwMin, throwMax, ambientLux, gain }) {
    if (!(throwMin > 0) || !(throwMax > 0) || throwMax < throwMin) {
        throw new ValidationError('Le ratio de projection min doit être positif et inférieur ou égal au max.');
    }

    if (!(aspect > 0) || !(gain > 0) || !(ambientLux > 0)) {
        throw new ValidationError('Vérifie le format, le gain de l\'écran et l\'ambiance.');
    }

    let imageWidth;
    let distanceRange = null;
    let widthRange = null;

    if (mode === 'distance') {
        if (!(distance > 0)) {
            throw new ValidationError('Indique la distance entre le projecteur et l\'écran.');
        }

        // Grand angle (ratio min) = plus grande image ; les lumens sont calculés sur ce cas.
        widthRange = { min: distance / throwMax, max: distance / throwMin };
        imageWidth = widthRange.max;
    } else {
        if (!(width > 0)) {
            throw new ValidationError('Indique la largeur d\'image voulue.');
        }

        imageWidth = width;
        distanceRange = { min: width * throwMin, max: width * throwMax };
    }

    const height = imageWidth / aspect;
    const area = imageWidth * height;

    return {
        width: imageWidth,
        height,
        diagonal: Math.hypot(imageWidth, height),
        area,
        distanceRange,
        widthRange,
        // Lumens ≈ surface × éclairement visé ÷ gain, arrondi à la centaine supérieure.
        lumens: Math.ceil((area * ambientLux) / gain / 100) * 100,
    };
}

export function formatNumber(value, decimals = 2) {
    return value.toFixed(decimals).replace('.', ',');
}
