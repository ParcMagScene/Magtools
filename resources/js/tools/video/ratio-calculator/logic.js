// Calcul Ratio LED — logique pure (aucun accès au DOM, aucun effet de bord).
// Toutes les fonctions lancent une ValidationError en cas de saisie invalide
// ou de configuration impossible (crop négatif, ratio inconnu, etc.).

export const RATIO_PRESETS = {
    '16:9': { width: 16, height: 9 },
    '4:3': { width: 4, height: 3 },
    '21:9': { width: 21, height: 9 },
    '1:1': { width: 1, height: 1 },
    '9:16': { width: 9, height: 16 },
};

export class ValidationError extends Error {}

function isPositiveNumber(value) {
    return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isPositiveInteger(value) {
    return isPositiveNumber(value) && Number.isInteger(value);
}

function approxEqual(a, b, epsilon = 1e-9) {
    return Math.abs(a - b) < epsilon;
}

function round(value, decimals = 3) {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
}

// Accepte "4x3", "4 x 3", "4×3" ou "5,2x2,7" (virgule française acceptée).
const WALL_DIMENSIONS_PATTERN = /^\s*([0-9]+(?:[.,][0-9]+)?)\s*[x×]\s*([0-9]+(?:[.,][0-9]+)?)\s*$/i;

/**
 * Parse une saisie libre "largeur x hauteur" (mur) en { width, height }.
 * N'importe quelle dimension positive est acceptée ici : l'arrondi aux
 * dalles entières n'intervient qu'ensuite, dans computePanelGrid().
 */
export function parseWallDimensions(input) {
    if (typeof input !== 'string') {
        throw new ValidationError('Les dimensions du mur doivent être saisies sous la forme "largeur x hauteur".');
    }

    const match = input.trim().match(WALL_DIMENSIONS_PATTERN);
    if (!match) {
        throw new ValidationError('Format non reconnu. Exemple attendu : "4x3" ou "5,2x2,7".');
    }

    const width = Number(match[1].replace(',', '.'));
    const height = Number(match[2].replace(',', '.'));

    if (!isPositiveNumber(width) || !isPositiveNumber(height)) {
        throw new ValidationError('Les dimensions du mur doivent être des nombres positifs.');
    }

    return { width, height };
}

/**
 * Calcule le nombre de dalles (largeur/hauteur) et la dimension physique
 * réellement utilisée (arrondie au nombre entier de dalles le plus proche).
 */
export function computePanelGrid(wallWidth, wallHeight, panelWidth, panelHeight) {
    if (![wallWidth, wallHeight, panelWidth, panelHeight].every(isPositiveNumber)) {
        throw new ValidationError('Toutes les dimensions du mur et de la dalle doivent être des nombres positifs.');
    }

    const countWidth = Math.round(wallWidth / panelWidth);
    const countHeight = Math.round(wallHeight / panelHeight);

    if (countWidth < 1 || countHeight < 1) {
        throw new ValidationError('Le mur est plus petit qu\'une dalle.');
    }

    const usedWidth = round(countWidth * panelWidth);
    const usedHeight = round(countHeight * panelHeight);

    return {
        countWidth,
        countHeight,
        usedWidth,
        usedHeight,
        widthAdjusted: !approxEqual(usedWidth, wallWidth),
        heightAdjusted: !approxEqual(usedHeight, wallHeight),
    };
}

/**
 * Résolution native du mur (px), à partir de la grille de dalles et de la
 * résolution (indépendante) d'une dalle en largeur/hauteur.
 */
export function computeNativeResolution(grid, panelResWidth, panelResHeight) {
    if (![panelResWidth, panelResHeight].every(isPositiveInteger)) {
        throw new ValidationError('La résolution d\'une dalle doit être un nombre entier positif.');
    }

    return {
        width: grid.countWidth * panelResWidth,
        height: grid.countHeight * panelResHeight,
    };
}

/**
 * Résout un ratio : soit un preset ("16:9", ...), soit un objet personnalisé
 * { width, height }.
 */
export function resolveRatio(ratioInput) {
    if (typeof ratioInput === 'string') {
        const preset = RATIO_PRESETS[ratioInput];
        if (!preset) {
            throw new ValidationError(`Ratio inconnu : "${ratioInput}".`);
        }
        return preset;
    }

    const { width, height } = ratioInput ?? {};
    if (!isPositiveNumber(width) || !isPositiveNumber(height)) {
        throw new ValidationError('Le ratio personnalisé doit avoir une largeur et une hauteur positives.');
    }

    return { width, height };
}

/**
 * Résolution du canvas vidéo respectant le ratio, à partir de la base
 * de calcul choisie ("width" ou "height").
 */
export function computeCanvas(native, ratio, base) {
    if (base === 'width') {
        const width = native.width;
        const height = Math.round(width * (ratio.height / ratio.width));
        return { width, height };
    }

    if (base === 'height') {
        const height = native.height;
        const width = Math.round(height * (ratio.width / ratio.height));
        return { width, height };
    }

    throw new ValidationError(`Base de calcul inconnue : "${base}".`);
}

/**
 * Indique si une base de calcul donnée est mathématiquement possible pour ce
 * mur et ce ratio (crop non négatif), sans lancer d'erreur. Permet à
 * l'interface de désactiver/basculer automatiquement la base invalide.
 */
export function isBaseFeasible(native, ratio, base) {
    const canvas = computeCanvas(native, ratio, base);
    const axis = base === 'width' ? 'height' : 'width';
    return canvas[axis] <= native[axis];
}

/**
 * Crop nécessaire sur l'axe opposé à la base, réparti selon la position de
 * la zone vidéo ("gauche"/"centre"/"droite" ou "haut"/"centre"/"bas").
 * Répartition centrée déterministe : floor() avant, ceil() après.
 */
export function computeCrop(native, canvas, base, position) {
    const axis = base === 'width' ? 'height' : 'width';
    const total = native[axis] - canvas[axis];

    if (total < 0) {
        const suggestedBase = base === 'width' ? 'height' : 'width';
        const oppositeBaseLabel = suggestedBase === 'height' ? 'la hauteur' : 'la largeur';
        const error = new ValidationError(
            `Ce ratio est trop large pour ce mur avec cette base. Essayez de vous baser sur ${oppositeBaseLabel}.`
        );
        error.code = 'RATIO_TOO_WIDE';
        error.suggestedBase = suggestedBase;
        throw error;
    }

    if (total === 0) {
        return { axis, total: 0, before: 0, after: 0, none: true };
    }

    const startPositions = ['gauche', 'haut'];
    const endPositions = ['droite', 'bas'];

    let before;
    let after;

    if (startPositions.includes(position)) {
        before = 0;
        after = total;
    } else if (endPositions.includes(position)) {
        before = total;
        after = 0;
    } else if (position === 'centre') {
        before = Math.floor(total / 2);
        after = Math.ceil(total / 2);
    } else {
        throw new ValidationError(`Position de la zone vidéo inconnue : "${position}".`);
    }

    return { axis, total, before, after, none: false };
}

/**
 * Base du mode « remplir le mur » : celle dont la zone vidéo déborde du mur
 * (la base que le calcul normal refuse). null si le mur a déjà le bon ratio.
 */
export function fillBase(native, ratio) {
    if (!isBaseFeasible(native, ratio, 'width')) {
        return 'width';
    }
    if (!isBaseFeasible(native, ratio, 'height')) {
        return 'height';
    }
    return null;
}

/**
 * Mode « remplir le mur » : la zone vidéo garde le ratio mais déborde du mur
 * sur un axe. Tous les pixels du mur sont utilisés, l'image perd `total` px
 * sur cet axe, répartis selon la position (« gauche » = on garde la gauche de
 * l'image, la perte est à droite).
 */
export function computeFillCrop(native, canvas, base, position) {
    const axis = base === 'width' ? 'height' : 'width';
    const total = canvas[axis] - native[axis];

    if (total < 0) {
        throw new ValidationError('Avec cette base, la zone vidéo tient déjà dans le mur : rien à rogner.');
    }

    const crop = computeCrop(canvas, native, base, position);

    return { ...crop, axis, total, fill: true };
}

/**
 * Position du coin haut-gauche de la zone vidéo par rapport au mur (px).
 * Négative en mode « remplir le mur » : l'image commence avant le bord du mur.
 */
export function videoZoneOffset(crop) {
    const offset = crop.fill ? -crop.before : crop.before;

    return {
        x: crop.axis === 'width' ? offset : 0,
        y: crop.axis === 'height' ? offset : 0,
    };
}

/**
 * Orchestre le pipeline complet : grille de dalles → résolution native →
 * ratio → canvas → crop. Lance une ValidationError au premier cas bloquant.
 */
export function calculateRatio({
    wallWidth,
    wallHeight,
    panelWidth,
    panelHeight,
    panelResWidth,
    panelResHeight,
    ratio,
    base,
    position,
    fill = false,
}) {
    const grid = computePanelGrid(wallWidth, wallHeight, panelWidth, panelHeight);
    const native = computeNativeResolution(grid, panelResWidth, panelResHeight);
    const resolvedRatio = resolveRatio(ratio);
    const usedBase = fill ? (fillBase(native, resolvedRatio) ?? base) : base;
    const canvas = computeCanvas(native, resolvedRatio, usedBase);
    const crop = fill && fillBase(native, resolvedRatio)
        ? computeFillCrop(native, canvas, usedBase, position)
        : computeCrop(native, canvas, usedBase, position);

    return { grid, native, ratio: resolvedRatio, base: usedBase, position, canvas, crop };
}
