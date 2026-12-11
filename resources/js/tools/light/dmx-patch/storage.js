// Patch DMX — stockage local (localStorage) : machines ajoutées par l'utilisateur,
// brouillon du patch en cours et patchs enregistrés.
const CUSTOM_FIXTURES_KEY = 'magscene:dmx-patch:custom-fixtures';
const DRAFT_KEY = 'magscene:dmx-patch:draft';
const SAVES_KEY = 'magscene:dmx-patch:saves';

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
        // Stockage indisponible (navigation privée, quota) : l'outil reste utilisable sans sauvegarde.
    }
}

function readList(key) {
    const list = read(key, []);
    return Array.isArray(list) ? list : [];
}

export function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Machines créées dans ce navigateur : { id, manufacturer, model, modes: [{name, channels}], proposed }. */
export function getCustomFixtures() {
    return readList(CUSTOM_FIXTURES_KEY);
}

export function saveCustomFixture(fixture) {
    const fixtures = getCustomFixtures().filter((candidate) => candidate.id !== fixture.id);
    fixtures.push(fixture);
    write(CUSTOM_FIXTURES_KEY, fixtures);
    return fixture;
}

export function deleteCustomFixture(id) {
    write(CUSTOM_FIXTURES_KEY, getCustomFixtures().filter((fixture) => fixture.id !== id));
}

export function loadDraft() {
    return read(DRAFT_KEY, null);
}

export function saveDraft(patch) {
    write(DRAFT_KEY, patch);
}

/** Patchs enregistrés, triés par nom. */
export function getSaves() {
    return readList(SAVES_KEY).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export function loadSave(id) {
    return readList(SAVES_KEY).find((save) => save.id === id) ?? null;
}

/** Enregistre (ou remplace s'il porte le même nom) un patch. */
export function storeSave(name, patch) {
    const saves = readList(SAVES_KEY);
    const existing = saves.find((save) => save.name.toLowerCase() === name.toLowerCase());
    const save = { id: existing?.id ?? generateId('patch'), name, patch, updatedAt: new Date().toISOString() };
    write(SAVES_KEY, [...saves.filter((candidate) => candidate.id !== save.id), save]);
    return save;
}

export function deleteSave(id) {
    write(SAVES_KEY, readList(SAVES_KEY).filter((save) => save.id !== id));
}
