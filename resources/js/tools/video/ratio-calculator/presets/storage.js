// Presets Calcul Ratio — couche de stockage isolée (localStorage aujourd'hui,
// remplaçable demain par un backend sans changer la signature de ces fonctions).
const STORAGE_KEY = 'magscene:ratio-calculator:presets';

function readAll() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeAll(presets) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
}

function generateId() {
    return `preset_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Liste des presets enregistrés, triés par nom. */
export function getPresets() {
    return readAll().sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

/** Crée un nouveau preset et le retourne (avec son id généré). */
export function savePreset(name, config) {
    const presets = readAll();
    const preset = { id: generateId(), name, config, updatedAt: new Date().toISOString() };
    presets.push(preset);
    writeAll(presets);
    return preset;
}

/** Écrase un preset existant (nom + configuration). */
export function updatePreset(id, name, config) {
    const presets = readAll();
    const index = presets.findIndex((preset) => preset.id === id);
    if (index === -1) {
        return null;
    }

    presets[index] = { ...presets[index], name, config, updatedAt: new Date().toISOString() };
    writeAll(presets);
    return presets[index];
}

/** Supprime un preset par id. */
export function deletePreset(id) {
    writeAll(readAll().filter((preset) => preset.id !== id));
}

/** Récupère un preset par id, ou null s'il n'existe pas/plus. */
export function loadPreset(id) {
    return readAll().find((preset) => preset.id === id) ?? null;
}
