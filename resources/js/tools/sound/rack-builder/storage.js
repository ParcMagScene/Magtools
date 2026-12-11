// Rack Builder — stockage local (localStorage) des configurations enregistrées
// et du brouillon en cours (restauré au rechargement de la page).
const PRESETS_KEY = 'magscene:rack-builder:presets';
const DRAFT_KEY = 'magscene:rack-builder:draft';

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

function readPresets() {
    const presets = read(PRESETS_KEY, []);
    return Array.isArray(presets) ? presets : [];
}

function generateId() {
    return `rack_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Configurations enregistrées, triées par nom. */
export function getPresets() {
    return readPresets().sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export function loadPreset(id) {
    return readPresets().find((preset) => preset.id === id) ?? null;
}

export function savePreset(name, config) {
    const presets = readPresets();
    const preset = { id: generateId(), name, config, updatedAt: new Date().toISOString() };
    presets.push(preset);
    write(PRESETS_KEY, presets);
    return preset;
}

export function updatePreset(id, config) {
    const presets = readPresets();
    const index = presets.findIndex((preset) => preset.id === id);
    if (index === -1) {
        return null;
    }

    presets[index] = { ...presets[index], config, updatedAt: new Date().toISOString() };
    write(PRESETS_KEY, presets);
    return presets[index];
}

export function deletePreset(id) {
    write(PRESETS_KEY, readPresets().filter((preset) => preset.id !== id));
}

export function loadDraft() {
    return read(DRAFT_KEY, null);
}

export function saveDraft(config) {
    write(DRAFT_KEY, config);
}
