// Répartition sur pont — fonctions pures (aucun accès au DOM).
// Positions en mètres depuis le bout jardin du pont (vu de la salle : jardin à gauche).
// La première machine est posée à la marge jardin, la dernière à la marge cour,
// les autres sont réparties à intervalles égaux entre les deux.

export const MAX_FIXTURES = 60;

export class ValidationError extends Error {}

/**
 * @param {{ length: number, count: number, marginJardin: number, marginCour: number }} input
 * @returns {{ usable: number, gap: number|null, positions: number[] }}
 */
export function computeTrussSpacing({ length, count, marginJardin, marginCour }) {
    if (!Number.isFinite(length) || length <= 0) {
        throw new ValidationError('Indique la longueur du pont.');
    }

    if (!Number.isInteger(count) || count < 1 || count > MAX_FIXTURES) {
        throw new ValidationError(`Le nombre de machines doit être compris entre 1 et ${MAX_FIXTURES}.`);
    }

    if (!Number.isFinite(marginJardin) || !Number.isFinite(marginCour) || marginJardin < 0 || marginCour < 0) {
        throw new ValidationError('Les marges doivent être positives ou nulles.');
    }

    const usable = length - marginJardin - marginCour;

    if (usable < 0 || (count > 1 && usable === 0)) {
        throw new ValidationError('Les marges sont plus grandes que le pont : il ne reste pas de place pour les machines.');
    }

    // Une seule machine : elle est centrée dans la longueur utile.
    if (count === 1) {
        return { usable, gap: null, positions: [marginJardin + usable / 2] };
    }

    const gap = usable / (count - 1);

    return {
        usable,
        gap,
        positions: Array.from({ length: count }, (_, index) => marginJardin + index * gap),
    };
}

/**
 * Cote d'une machine selon la référence choisie : depuis le bout jardin, le bout cour,
 * ou la distance au centre du pont (sans indication de côté).
 */
export function coteFrom(position, length, reference) {
    if (reference === 'cour') {
        return length - position;
    }

    if (reference === 'center') {
        return Math.abs(position - length / 2);
    }

    return position;
}

/** 1.5 → "1,50" (arrondi au centimètre). */
export function formatMeters(value) {
    return (Math.round(value * 100) / 100).toFixed(2).replace('.', ',');
}
