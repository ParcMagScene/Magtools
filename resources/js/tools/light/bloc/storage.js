// Bloc — stockage local (localStorage) : spectacle en cours et spectacles enregistrés.
const DRAFT_KEY = 'magscene:bloc:draft';
const SAVES_KEY = 'magscene:bloc:saves';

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
        return true;
    } catch {
        // Stockage indisponible (navigation privée, quota) : l'outil reste utilisable sans sauvegarde.
        return false;
    }
}

function readSaves() {
    const saves = read(SAVES_KEY, []);
    return Array.isArray(saves) ? saves : [];
}

export function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function loadDraft() {
    return read(DRAFT_KEY, null);
}

export function saveDraft(show) {
    return write(DRAFT_KEY, show);
}

/** Spectacles enregistrés, triés par nom. */
export function getSaves() {
    return readSaves().sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export function loadSave(id) {
    return readSaves().find((save) => save.id === id) ?? null;
}

/** Enregistre (ou remplace s'il porte le même nom) un spectacle. */
export function storeSave(name, show) {
    const saves = readSaves();
    const existing = saves.find((save) => save.name.toLowerCase() === name.toLowerCase());
    const save = { id: existing?.id ?? generateId('show'), name, show, updatedAt: new Date().toISOString() };
    write(SAVES_KEY, [...saves.filter((candidate) => candidate.id !== save.id), save]);
    return save;
}

export function deleteSave(id) {
    write(SAVES_KEY, readSaves().filter((save) => save.id !== id));
}
