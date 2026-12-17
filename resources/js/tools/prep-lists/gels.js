// Listes de préparation — gélatines : filtres du nuancier, roue de couleur et recherche par code
// ou par nom. Fonctions pures.
import { normalize } from './catalogue.js';

/** Écart de teinte le plus court entre deux couleurs (0 à 180°). */
export function hueDistance(a, b) {
    const difference = Math.abs(Number(a ?? 0) - Number(b ?? 0)) % 360;
    return difference > 180 ? 360 - difference : difference;
}

/** Couleurs d'un fabricant et d'une gamme (gamme vide : toutes les gammes du fabricant). */
export function filtersForBrand(filters, manufacturer, range) {
    return filters.filter((filter) => filter.manufacturer === manufacturer && (!range || filter.range === range));
}

/** Couleurs les plus proches d'une teinte (roue de couleur), de la plus proche à la plus loin. */
export function nearestByHue(filters, hue, limit = 30) {
    return [...filters]
        .sort((a, b) => hueDistance(a.hue, hue) - hueDistance(b.hue, hue)
            || (b.chroma ?? 0) - (a.chroma ?? 0)
            || a.code.localeCompare(b.code, 'fr', { numeric: true }))
        .slice(0, limit);
}

/** Recherche par numéro ou par nom (« 106 », « R02 », « bleu »). */
export function searchGelFilters(filters, query, limit = 60) {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (!words.length) {
        return [];
    }

    return filters
        .filter((filter) => words.every((word) => normalize(`${filter.code} ${filter.name}`).includes(word)))
        .sort((a, b) => {
            const exactA = normalize(a.code) === words.join(' ') ? 0 : 1;
            const exactB = normalize(b.code) === words.join(' ') ? 0 : 1;
            return exactA - exactB || a.code.localeCompare(b.code, 'fr', { numeric: true });
        })
        .slice(0, limit);
}

/** Gélatines d'une liste triées par fabricant, gamme et numéro. */
export function sortListGels(gels) {
    return [...gels].sort((a, b) => (a.manufacturer ?? '').localeCompare(b.manufacturer ?? '', 'fr')
        || (a.range ?? '').localeCompare(b.range ?? '', 'fr')
        || (a.code ?? '').localeCompare(b.code ?? '', 'fr', { numeric: true })
        || a.id - b.id);
}
