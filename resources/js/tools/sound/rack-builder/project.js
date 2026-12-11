// Rack Builder — modèle "projet" : plusieurs racks, chargement / sauvegarde et lien de partage.
// Un projet : { name, comment, activeRackId, racks: [{ id, name, rackUnits, depthMm, powerLines, items }] }.
// Un appareil placé : { uid, device, u, side, mount, label, powerLine, rf: [{ name, frequency, group }] }.
import { canPlace, clampRackUnits, findFreeSlot, hasRadioChannels } from './logic.js';

const SHARE_PREFIX = '#projet=';

/** Commentaire libre du projet, imprimé en haut du PDF. */
export const COMMENT_MAX_LENGTH = 1000;

export function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createRack(name = 'Rack', rackUnits = 12) {
    return { id: generateId('rack'), name, rackUnits, depthMm: null, powerLines: 0, items: [] };
}

export function createProject() {
    const rack = createRack('Rack HF', 12);
    return { name: '', comment: '', activeRackId: rack.id, racks: [rack] };
}

function cleanText(value, maxLength) {
    return String(value ?? '').slice(0, maxLength);
}

function cleanRf(rf) {
    return (Array.isArray(rf) ? rf : []).slice(0, 8).map((channel) => ({
        name: cleanText(channel?.name, 30),
        frequency: cleanText(channel?.frequency, 12),
        group: cleanText(channel?.group, 12),
    }));
}

/**
 * Reconstruit un rack sauvegardé : les appareils de la bibliothèque reprennent leurs données
 * à jour (modifiées depuis l'admin) ; ceux qui ne tiennent plus sont replacés ou signalés.
 */
function normalizeRack(saved, devicesById, dropped) {
    const rack = {
        id: typeof saved?.id === 'string' ? saved.id : generateId('rack'),
        name: cleanText(saved?.name ?? 'Rack', 60),
        rackUnits: clampRackUnits(saved?.rackUnits) ?? 12,
        depthMm: Number(saved?.depthMm) > 0 ? Math.round(Number(saved.depthMm)) : null,
        powerLines: Math.min(12, Math.max(0, Math.round(Number(saved?.powerLines) || 0))),
        items: [],
    };

    (Array.isArray(saved?.items) ? saved.items : []).forEach((savedItem) => {
        const savedDevice = savedItem?.device;
        const libraryDevice = devicesById.get(savedDevice?.id);
        const device = libraryDevice ? { ...savedDevice, ...libraryDevice } : savedDevice;

        if (!device || !Number.isInteger(device.rackUnits)) {
            return;
        }

        const mount = savedItem.mount === 'rear' ? 'rear' : 'front';
        const side = device.halfWidth ? (savedItem.side === 'right' ? 'right' : 'left') : null;
        const slot = canPlace(rack.rackUnits, rack.items, device, savedItem.u, side, null, mount)
            ? { u: savedItem.u, side }
            : findFreeSlot(rack.rackUnits, rack.items, device, null, mount);

        if (!slot) {
            dropped.push(device);
            return;
        }

        const powerLine = Number(savedItem.powerLine);

        rack.items.push({
            uid: generateId('item'),
            device,
            u: slot.u,
            side: device.halfWidth ? slot.side : null,
            mount,
            label: cleanText(savedItem.label, 30),
            powerLine: powerLine >= 1 && powerLine <= rack.powerLines ? powerLine : null,
            rf: hasRadioChannels(device) ? cleanRf(savedItem.rf) : [],
        });
    });

    return rack;
}

/**
 * Charge un projet sauvegardé (brouillon, configuration, lien partagé).
 * Accepte aussi l'ancien format à un seul rack ({ name, rackUnits, items }).
 */
export function normalizeProject(config, devicesById) {
    const dropped = [];
    const savedRacks = Array.isArray(config?.racks)
        ? config.racks
        : [{ name: config?.name, rackUnits: config?.rackUnits, items: config?.items }];

    const racks = savedRacks.slice(0, 20).map((rack) => normalizeRack(rack, devicesById, dropped));
    if (racks.length === 0) {
        racks.push(createRack());
    }

    const activeRackId = racks.some((rack) => rack.id === config?.activeRackId) ? config.activeRackId : racks[0].id;

    return {
        project: {
            name: cleanText(Array.isArray(config?.racks) ? config?.name : '', 60),
            comment: cleanText(Array.isArray(config?.racks) ? config?.comment : '', COMMENT_MAX_LENGTH),
            activeRackId,
            racks,
        },
        dropped,
    };
}

export function serializeProject(project) {
    return {
        name: project.name,
        comment: project.comment,
        activeRackId: project.activeRackId,
        racks: project.racks.map((rack) => ({
            id: rack.id,
            name: rack.name,
            rackUnits: rack.rackUnits,
            depthMm: rack.depthMm,
            powerLines: rack.powerLines,
            items: rack.items.map(({ device, u, side, mount, label, powerLine, rf }) => ({ device, u, side, mount, label, powerLine, rf })),
        })),
    };
}

/** Copie d'un rack (nouveaux identifiants), pour "Dupliquer le rack". */
export function duplicateRack(rack) {
    return {
        ...structuredClone(rack),
        id: generateId('rack'),
        name: `${rack.name} (copie)`.slice(0, 60),
        items: rack.items.map((item) => ({ ...structuredClone(item), uid: generateId('item') })),
    };
}

// --- Lien de partage -------------------------------------------------------------------
// Le projet est compacté (appareils de la bibliothèque réduits à leur id), compressé
// puis encodé dans le fragment de l'URL : rien n'est envoyé au serveur.

function compact(project) {
    return {
        n: project.name,
        c: project.comment || undefined,
        r: project.racks.map((rack) => ({
            n: rack.name,
            u: rack.rackUnits,
            d: rack.depthMm,
            p: rack.powerLines,
            i: rack.items.map((item) => [
                item.device.id ?? item.device,
                item.u,
                item.side,
                item.mount === 'rear' ? 1 : 0,
                item.label || '',
                item.powerLine ?? 0,
                (item.rf ?? []).map((channel) => [channel.name, channel.frequency, channel.group]),
            ]),
        })),
    };
}

function expand(data, devicesById) {
    return {
        name: data?.n ?? '',
        comment: data?.c ?? '',
        racks: (Array.isArray(data?.r) ? data.r : []).map((rack) => ({
            name: rack.n,
            rackUnits: rack.u,
            depthMm: rack.d,
            powerLines: rack.p,
            items: (Array.isArray(rack.i) ? rack.i : []).map(([device, u, side, rear, label, powerLine, rf]) => ({
                device: typeof device === 'number' ? devicesById.get(device) : device,
                u,
                side,
                mount: rear ? 'rear' : 'front',
                label,
                powerLine,
                rf: (Array.isArray(rf) ? rf : []).map(([name, frequency, group]) => ({ name, frequency, group })),
            })),
        })),
    };
}

function toBase64Url(bytes) {
    let binary = '';
    bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
    });

    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text) {
    const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function transform(bytes, stream) {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}

/** URL complète de la page avec le projet encodé dans le fragment. */
export async function buildShareUrl(project) {
    const json = new TextEncoder().encode(JSON.stringify(compact(project)));
    const payload = typeof CompressionStream === 'function'
        ? `z${toBase64Url(await transform(json, new CompressionStream('deflate-raw')))}`
        : `j${toBase64Url(json)}`;

    return `${window.location.origin}${window.location.pathname}${SHARE_PREFIX}${payload}`;
}

/** Projet contenu dans le fragment de l'URL courante, ou null. */
export async function readSharedProject(devicesById) {
    if (!window.location.hash.startsWith(SHARE_PREFIX)) {
        return null;
    }

    try {
        const payload = window.location.hash.slice(SHARE_PREFIX.length);
        const bytes = fromBase64Url(payload.slice(1));
        const json = payload[0] === 'z'
            ? await transform(bytes, new DecompressionStream('deflate-raw'))
            : bytes;

        return expand(JSON.parse(new TextDecoder().decode(json)), devicesById);
    } catch {
        return null;
    }
}

export function clearShareFragment() {
    if (window.location.hash.startsWith(SHARE_PREFIX)) {
        history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
}
