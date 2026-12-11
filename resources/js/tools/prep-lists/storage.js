// Listes de préparation — réglages propres à ce navigateur : favoris, profil du préparateur,
// branches ouvertes de l'arborescence. Le site n'a pas de comptes : chacun a les siens.
const FAVORITES_KEY = 'magscene:prep-lists:favorites';
const PROFILE_KEY = 'magscene:prep-lists:profile';
const EXPANDED_KEY = 'magscene:prep-lists:expanded';

function read(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
}

function write(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Stockage indisponible (navigation privée, quota) : l'outil reste utilisable.
    }
}

/** Favoris : « node:Famille|||Catégorie » pour une branche, « item:CODE » pour une référence. */
export function loadFavorites() {
    const favorites = read(FAVORITES_KEY, []);
    return new Set(Array.isArray(favorites) ? favorites : []);
}

export function saveFavorites(favorites) {
    write(FAVORITES_KEY, [...favorites]);
}

/** Profil : { nom, prenom, telephone, mail }. */
export function loadProfile() {
    const profile = read(PROFILE_KEY, {});
    return profile && typeof profile === 'object' ? profile : {};
}

export function saveProfile(profile) {
    write(PROFILE_KEY, profile);
}

export function loadExpanded() {
    const expanded = read(EXPANDED_KEY, []);
    return new Set(Array.isArray(expanded) ? expanded : []);
}

export function saveExpanded(expanded) {
    write(EXPANDED_KEY, [...expanded]);
}

/** « Prénom Nom · téléphone » pour le champ « Préparé par ». */
export function profileSignature(profile) {
    const name = [profile.prenom, profile.nom].filter(Boolean).join(' ');
    return [name, profile.telephone].filter(Boolean).join(' · ');
}
