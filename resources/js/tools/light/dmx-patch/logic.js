// Patch DMX — fonctions pures : adressage, lecture / écriture des adresses, contrôles du patch.
// Une ligne du patch = une machine : { id, number, manufacturer, model, mode, channels, universe, address, group }.
export const UNIVERSE_SIZE = 512;
export const MAX_UNIVERSE = 1024;

export class PatchError extends Error {}

/** Adresse au format console : univers.adresse sur 3 chiffres (ex. 2.017). */
export function formatAddress(universe, address) {
    return `${universe}.${String(address).padStart(3, '0')}`;
}

/** Adresse absolue (univers 1 = 1 à 512, univers 2 = 513 à 1024…). */
export function absoluteAddress(universe, address) {
    return (universe - 1) * UNIVERSE_SIZE + address;
}

/**
 * Lit une adresse saisie : « 2.017 », « 2/17 », « 2:17 » ou une adresse absolue (« 529 »).
 * Renvoie null si la saisie n'est pas une adresse valide.
 */
export function parseAddress(value) {
    const text = String(value ?? '').trim();
    const split = text.match(/^(\d+)\s*[./:-]\s*(\d+)$/);

    if (split) {
        const universe = Number(split[1]);
        const address = Number(split[2]);
        return universe >= 1 && universe <= MAX_UNIVERSE && address >= 1 && address <= UNIVERSE_SIZE ? { universe, address } : null;
    }

    if (/^\d+$/.test(text)) {
        const absolute = Number(text);
        if (absolute < 1 || absolute > MAX_UNIVERSE * UNIVERSE_SIZE) {
            return null;
        }
        return { universe: Math.floor((absolute - 1) / UNIVERSE_SIZE) + 1, address: ((absolute - 1) % UNIVERSE_SIZE) + 1 };
    }

    return null;
}

/** Canaux occupés, par univers (index 1 à 512 ; 0 = libre, sinon nombre de machines sur le canal). */
function buildOccupancy(rows) {
    const occupancy = new Map();

    rows.forEach((row) => {
        if (!occupancy.has(row.universe)) {
            occupancy.set(row.universe, new Uint16Array(UNIVERSE_SIZE + 1));
        }
        const channels = occupancy.get(row.universe);
        const last = Math.min(UNIVERSE_SIZE, row.address + row.channels - 1);
        for (let channel = row.address; channel <= last; channel++) {
            channels[channel]++;
        }
    });

    return occupancy;
}

function occupy(occupancy, universe, address, channelCount) {
    if (!occupancy.has(universe)) {
        occupancy.set(universe, new Uint16Array(UNIVERSE_SIZE + 1));
    }
    const channels = occupancy.get(universe);
    for (let channel = address; channel < address + channelCount && channel <= UNIVERSE_SIZE; channel++) {
        channels[channel]++;
    }
}

/**
 * Premier emplacement libre de `channelCount` canaux à partir de (universe, address).
 * Une machine n'est jamais coupée entre deux univers.
 */
export function findFreeSlot(occupancy, channelCount, fromUniverse = 1, fromAddress = 1, onlyUniverse = false) {
    const lastUniverse = onlyUniverse ? fromUniverse : MAX_UNIVERSE;

    for (let universe = fromUniverse; universe <= lastUniverse; universe++) {
        const channels = occupancy.get(universe);
        let start = universe === fromUniverse ? fromAddress : 1;

        while (start + channelCount - 1 <= UNIVERSE_SIZE) {
            let blocked = 0;
            for (let channel = start; channel < start + channelCount; channel++) {
                if (channels && channels[channel] > 0) {
                    blocked = channel;
                }
            }
            if (!blocked) {
                return { universe, address: start };
            }
            start = blocked + 1;
        }
    }

    return null;
}

/**
 * Adresses de `quantity` machines de `channels` canaux à ajouter au patch existant.
 * - auto : premier emplacement libre, les machines du lot à la suite les unes des autres ;
 * - universe : premier emplacement libre dans l'univers choisi (puis les suivants si plein) ;
 * - manual : à la suite depuis l'adresse choisie, sans éviter les machines déjà patchées
 *   (les chevauchements sont signalés par checkPatch). Passe à l'univers suivant plutôt que
 *   de couper une machine.
 *
 * @returns {{universe: number, address: number}[]}
 */
export function allocateAddresses(rows, { channels, quantity, mode = 'auto', universe = 1, address = null }) {
    if (!Number.isInteger(channels) || channels < 1 || channels > UNIVERSE_SIZE) {
        throw new PatchError('Le nombre de canaux doit être compris entre 1 et 512.');
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
        throw new PatchError('La quantité doit être comprise entre 1 et 500.');
    }

    const positions = [];

    if (mode === 'manual') {
        if (!address) {
            throw new PatchError('Indique une adresse de départ (ex. 1.001).');
        }
        let cursor = { ...address };
        for (let index = 0; index < quantity; index++) {
            if (cursor.address + channels - 1 > UNIVERSE_SIZE) {
                cursor = { universe: cursor.universe + 1, address: 1 };
            }
            if (cursor.universe > MAX_UNIVERSE) {
                throw new PatchError('Plus assez d\'univers pour toutes ces machines.');
            }
            positions.push({ ...cursor });
            cursor = { universe: cursor.universe, address: cursor.address + channels };
        }
        return positions;
    }

    const occupancy = buildOccupancy(rows);
    let cursor = { universe: mode === 'universe' ? universe : 1, address: 1 };

    for (let index = 0; index < quantity; index++) {
        const slot = findFreeSlot(occupancy, channels, cursor.universe, cursor.address);
        if (!slot) {
            throw new PatchError('Plus de place libre pour toutes ces machines.');
        }
        positions.push(slot);
        occupy(occupancy, slot.universe, slot.address, channels);
        cursor = { universe: slot.universe, address: slot.address + channels };
    }

    return positions;
}

/** Prochain numéro de machine libre (après le plus grand déjà utilisé). */
export function nextFixtureNumber(rows) {
    return rows.reduce((highest, row) => Math.max(highest, Number(row.number) || 0), 0) + 1;
}

/**
 * Contrôles du patch : chevauchements d'adresses, machines qui dépassent l'univers,
 * numéros de machine en double.
 *
 * @returns {{overlaps: Set<string>, duplicates: Set<string>, outOfRange: Set<string>, messages: string[]}}
 */
export function checkPatch(rows) {
    const overlaps = new Set();
    const duplicates = new Set();
    const outOfRange = new Set();
    const messages = [];

    const byUniverse = new Map();
    rows.forEach((row) => {
        if (row.address + row.channels - 1 > UNIVERSE_SIZE) {
            outOfRange.add(row.id);
            messages.push(`N° ${row.number} (${formatAddress(row.universe, row.address)}) dépasse la fin de l'univers ${row.universe}.`);
        }
        if (!byUniverse.has(row.universe)) {
            byUniverse.set(row.universe, []);
        }
        byUniverse.get(row.universe).push(row);
    });

    byUniverse.forEach((universeRows) => {
        const sorted = [...universeRows].sort((a, b) => a.address - b.address);
        let reach = null;

        sorted.forEach((row) => {
            if (reach && row.address <= reach.end) {
                overlaps.add(row.id);
                overlaps.add(reach.row.id);
                messages.push(`N° ${reach.row.number} et N° ${row.number} se chevauchent en ${formatAddress(row.universe, row.address)}.`);
            }
            const end = row.address + row.channels - 1;
            if (!reach || end > reach.end) {
                reach = { row, end };
            }
        });
    });

    const byNumber = new Map();
    rows.forEach((row) => {
        const key = String(row.number);
        byNumber.set(key, [...(byNumber.get(key) ?? []), row]);
    });
    byNumber.forEach((numberRows, number) => {
        if (numberRows.length > 1) {
            numberRows.forEach((row) => duplicates.add(row.id));
            messages.push(`Le N° ${number} est utilisé ${numberRows.length} fois.`);
        }
    });

    return { overlaps, duplicates, outOfRange, messages };
}

/**
 * Remplissage des univers utilisés : canaux occupés et segments (pour les barres).
 *
 * @returns {{universe: number, used: number, segments: {start: number, end: number, group: string}[]}[]}
 */
export function universeUsage(rows) {
    const occupancy = buildOccupancy(rows);

    return [...occupancy.keys()].sort((a, b) => a - b).map((universe) => {
        const channels = occupancy.get(universe);
        let used = 0;
        for (let channel = 1; channel <= UNIVERSE_SIZE; channel++) {
            if (channels[channel] > 0) {
                used++;
            }
        }

        const segments = rows
            .filter((row) => row.universe === universe)
            .map((row) => ({ start: row.address, end: Math.min(UNIVERSE_SIZE, row.address + row.channels - 1), group: row.group ?? '' }));

        return { universe, used, segments };
    });
}

/** Tri du tableau : par adresse (univers puis adresse) ou par numéro de machine. */
export function sortRows(rows, by = 'address') {
    return [...rows].sort((a, b) => {
        if (by === 'number') {
            return (Number(a.number) - Number(b.number)) || absoluteAddress(a.universe, a.address) - absoluteAddress(b.universe, b.address);
        }
        return absoluteAddress(a.universe, a.address) - absoluteAddress(b.universe, b.address) || Number(a.number) - Number(b.number);
    });
}

/** Libellé d'une machine : « Marque Modèle ». */
export function fixtureLabel(row) {
    return [row.manufacturer, row.model].filter(Boolean).join(' ');
}

/** Export tableur (séparateur « ; » pour Excel en français). */
export function patchToCsv(rows) {
    const escape = (value) => {
        const text = String(value ?? '');
        return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const header = ['N°', 'Marque', 'Modèle', 'Mode', 'Canaux', 'Univers', 'Adresse', 'Adresse console', 'Adresse absolue', 'Groupe'];
    const lines = sortRows(rows, 'address').map((row) => [
        row.number,
        row.manufacturer,
        row.model,
        row.mode,
        row.channels,
        row.universe,
        row.address,
        formatAddress(row.universe, row.address),
        absoluteAddress(row.universe, row.address),
        row.group,
    ].map(escape).join(';'));

    return `﻿${[header.join(';'), ...lines].join('\r\n')}\r\n`;
}
