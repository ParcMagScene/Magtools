// Rack Builder — fonctions pures (aucun accès au DOM).
// Convention : les U sont numérotés depuis le haut du rack (U1 = premier U en haut).
// Un appareil occupe les U `u` à `u + rackUnits - 1` ; un appareil demi-largeur
// occupe un seul côté (`left` / `right`) d'un U, un appareil pleine largeur les deux.
// Chaque appareil est fixé sur les rails avant ou arrière (`mount`) : les deux faces
// ont leur propre occupation, `left` / `right` étant toujours exprimés vu de l'avant.

export const MIN_RACK_UNITS = 1;
export const MAX_RACK_UNITS = 48;

const SIDES = ['left', 'right'];

export function mountOf(item) {
    return item.mount === 'rear' ? 'rear' : 'front';
}

function sidesOf(device, side) {
    return device.halfWidth ? [side] : SIDES;
}

/** Cases occupées (`"u:side"`) sur une face, en ignorant éventuellement un appareil (déplacement). */
function occupiedCells(items, mount, exceptUid = null) {
    const cells = new Set();

    items.forEach((item) => {
        if (item.uid === exceptUid || mountOf(item) !== mount) {
            return;
        }

        for (let offset = 0; offset < item.device.rackUnits; offset++) {
            sidesOf(item.device, item.side).forEach((side) => cells.add(`${item.u + offset}:${side}`));
        }
    });

    return cells;
}

/** L'appareil tient-il à la position `u` (et du côté `side` s'il est demi-largeur) sur la face `mount` ? */
export function canPlace(rackUnits, items, device, u, side, exceptUid = null, mount = 'front') {
    if (!Number.isInteger(u) || u < 1 || u + device.rackUnits - 1 > rackUnits) {
        return false;
    }

    if (device.halfWidth && !SIDES.includes(side)) {
        return false;
    }

    const cells = occupiedCells(items, mount, exceptUid);

    for (let offset = 0; offset < device.rackUnits; offset++) {
        if (sidesOf(device, side).some((cellSide) => cells.has(`${u + offset}:${cellSide}`))) {
            return false;
        }
    }

    return true;
}

/** Premier emplacement libre en partant du haut, ou null si le rack est plein. */
export function findFreeSlot(rackUnits, items, device, exceptUid = null, mount = 'front') {
    for (let u = 1; u <= rackUnits; u++) {
        const candidates = device.halfWidth ? SIDES : [null];

        for (const side of candidates) {
            if (canPlace(rackUnits, items, device, u, side, exceptUid, mount)) {
                return { u, side };
            }
        }
    }

    return null;
}

/** Position libre la plus proche de `u` dans la direction donnée (+1 vers le bas, -1 vers le haut). */
export function findNextSlot(rackUnits, items, item, direction) {
    for (let u = item.u + direction; u >= 1 && u <= rackUnits; u += direction) {
        if (canPlace(rackUnits, items, item.device, u, item.side, item.uid, mountOf(item))) {
            return u;
        }
    }

    return null;
}

/**
 * Appareils fixés sur l'autre face et partageant au moins un U avec la position visée :
 * possible physiquement (appareils peu profonds), mais à confirmer par l'utilisateur.
 */
export function depthConflicts(items, device, u, mount, exceptUid = null) {
    const last = u + device.rackUnits - 1;

    return items.filter((item) => item.uid !== exceptUid
        && mountOf(item) !== mount
        && item.u <= last
        && item.u + item.device.rackUnits - 1 >= u);
}

/** Appareils qui dépassent du rack (après réduction de sa hauteur). */
export function overflowingItems(rackUnits, items) {
    return items.filter((item) => item.u + item.device.rackUnits - 1 > rackUnits);
}

/** Le côté vu de l'arrière est inversé par rapport à la face avant. */
export function mirrorSide(side) {
    if (side === 'left') {
        return 'right';
    }

    return side === 'right' ? 'left' : side;
}

/** Totaux affichés dans les résultats et le PDF. */
export function computeSummary(rackUnits, items) {
    const usedRows = new Set();
    let weightKg = 0;
    let powerW = 0;
    let missingWeight = 0;
    let missingPower = 0;

    items.forEach((item) => {
        for (let offset = 0; offset < item.device.rackUnits; offset++) {
            usedRows.add(item.u + offset);
        }

        if (item.device.weightKg === null || item.device.weightKg === undefined) {
            missingWeight++;
        } else {
            weightKg += Number(item.device.weightKg);
        }

        if (item.device.powerW === null || item.device.powerW === undefined) {
            missingPower++;
        } else {
            powerW += Number(item.device.powerW);
        }
    });

    const maxDepthMm = items.reduce((max, item) => Math.max(max, item.device.depthMm ?? 0), 0);

    return {
        rackUnits,
        usedUnits: usedRows.size,
        freeUnits: Math.max(0, rackUnits - usedRows.size),
        deviceCount: items.length,
        weightKg,
        powerW,
        maxDepthMm,
        missingWeight,
        missingPower,
    };
}

/** Liste du matériel regroupée par marque + modèle (quantités). */
export function groupMaterial(items) {
    const groups = new Map();

    items.forEach((item) => {
        const key = `${item.device.brand}|${item.device.model}`;
        const group = groups.get(key) ?? { brand: item.device.brand, model: item.device.model, device: item.device, quantity: 0 };
        group.quantity++;
        groups.set(key, group);
    });

    return Array.from(groups.values())
        .sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, 'fr'));
}

/** Implantation triée de haut en bas, puis gauche avant droite. */
export function sortedPlacements(items) {
    const sideOrder = { left: 0, right: 1 };

    return [...items].sort((a, b) => a.u - b.u || (sideOrder[a.side] ?? 0) - (sideOrder[b.side] ?? 0));
}

/** Libellé de position : "U3", "U3-4", "U5 G" / "U5 D" pour un demi-rack. */
export function formatPosition(item) {
    const last = item.u + item.device.rackUnits - 1;
    const range = last > item.u ? `U${item.u}-${last}` : `U${item.u}`;

    if (!item.device.halfWidth) {
        return range;
    }

    return `${range} ${item.side === 'left' ? 'G' : 'D'}`;
}

export const UNAVAILABLE_MESSAGE = 'Nous ne disposons pas de ce périphérique à MagScene.';

/** Appareil de la bibliothèque marqué "Indisponible" depuis l'admin (un appareil personnalisé est considéré disponible). */
export function isUnavailable(device) {
    return device.available === false;
}

export function deviceName(device) {
    return device.brand === 'Générique' ? device.model : `${device.brand} ${device.model}`;
}

export function clampRackUnits(value) {
    const parsed = Math.round(Number(value));

    if (!Number.isFinite(parsed)) {
        return null;
    }

    return Math.min(MAX_RACK_UNITS, Math.max(MIN_RACK_UNITS, parsed));
}

// --- Options : canaux HF, bilan électrique, profondeur, câblage ------------------------

/** Nombre de canaux : champ dédié, sinon déduit de la description ("Récepteur 4 canaux"), 1 par défaut. */
export function channelCount(device) {
    if (Number.isInteger(device.channels) && device.channels > 0) {
        return Math.min(8, device.channels);
    }

    const match = /(\d+)\s*canaux/i.exec(device.description ?? '');
    return match ? Math.min(8, Math.max(1, Number(match[1]))) : 1;
}

/** Appareils qui ont un plan de fréquences (micros HF et ears). */
export function hasRadioChannels(device) {
    return device.category === 'wireless' || device.category === 'iem';
}

/** "518,2" / "518.200" → 518.2 ; null si vide ou invalide. */
export function parseFrequency(value) {
    const text = String(value ?? '').trim();
    const parsed = Number(text.replace(',', '.'));
    return text !== '' && Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function formatFrequency(value) {
    const frequency = parseFrequency(value);
    return frequency === null ? '' : frequency.toFixed(3);
}

/** Écart minimal conseillé entre deux fréquences (MHz). */
export const MIN_FREQUENCY_SPACING_MHZ = 0.3;

/**
 * Toutes les lignes du plan de fréquences du projet (un canal = une ligne),
 * même si la fréquence n'est pas encore saisie.
 */
export function frequencyRows(racks) {
    return racks.flatMap((rack) => sortedPlacements(rack.items)
        .filter((item) => hasRadioChannels(item.device))
        .flatMap((item) => Array.from({ length: channelCount(item.device) }, (_, index) => ({
            rack,
            item,
            index,
            name: item.rf?.[index]?.name ?? '',
            frequency: item.rf?.[index]?.frequency ?? '',
            group: item.rf?.[index]?.group ?? '',
        }))));
}

/** Fréquences identiques ou trop proches dans tout le projet. */
export function frequencyIssues(racks) {
    const rows = frequencyRows(racks)
        .map((row) => ({ ...row, value: parseFrequency(row.frequency) }))
        .filter((row) => row.value !== null)
        .sort((a, b) => a.value - b.value);
    const describe = (row) => `${deviceName(row.item.device)} CH ${row.index + 1}${row.name ? ` (${row.name})` : ''}`;
    const issues = [];

    for (let index = 1; index < rows.length; index++) {
        const previous = rows[index - 1];
        const current = rows[index];
        const gap = current.value - previous.value;

        if (gap < MIN_FREQUENCY_SPACING_MHZ) {
            issues.push({
                uids: [previous.item.uid, current.item.uid],
                message: gap < 0.001
                    ? `Fréquence ${current.value.toFixed(3)} MHz utilisée deux fois : ${describe(previous)} et ${describe(current)}.`
                    : `${previous.value.toFixed(3)} et ${current.value.toFixed(3)} MHz sont trop proches (moins de ${String(MIN_FREQUENCY_SPACING_MHZ).replace('.', ',')} MHz) : ${describe(previous)} et ${describe(current)}.`,
            });
        }
    }

    return issues;
}

/** Une ligne 16 A sous 230 V. */
export const LINE_CAPACITY_W = 3680;

/** Répartition de la consommation sur les lignes électriques du rack (option désactivée si 0 ligne). */
export function computePowerLines(rack) {
    const count = Math.max(0, Number(rack.powerLines) || 0);
    const lines = Array.from({ length: count }, (_, index) => ({ number: index + 1, powerW: 0, deviceCount: 0, missing: 0 }));
    const unassigned = { number: null, powerW: 0, deviceCount: 0, missing: 0 };

    rack.items.forEach((item) => {
        const target = lines[(item.powerLine ?? 0) - 1] ?? unassigned;
        target.deviceCount++;

        if (item.device.powerW === null || item.device.powerW === undefined) {
            target.missing++;
        } else {
            target.powerW += Number(item.device.powerW);
        }
    });

    const withLoad = (line) => ({
        ...line,
        amps: line.powerW / 230,
        loadRatio: line.powerW / LINE_CAPACITY_W,
        overloaded: line.powerW > LINE_CAPACITY_W,
    });

    return { lines: lines.map(withLoad), unassigned: withLoad(unassigned) };
}

/** Lignes électriques en surcharge, sous forme de vérifications. */
export function powerIssues(rack) {
    return computePowerLines(rack).lines
        .filter((line) => line.overloaded)
        .map((line) => ({
            uids: rack.items.filter((item) => item.powerLine === line.number).map((item) => item.uid),
            message: `Ligne ${line.number} en surcharge : ${Math.round(line.powerW)} W (${line.amps.toFixed(1).replace('.', ',')} A) pour 16 A maximum.`,
        }));
}

/**
 * Problèmes de profondeur : appareil plus profond que le rack, ou appareils avant + arrière
 * sur le même U dont les profondeurs cumulées dépassent la profondeur utile.
 */
export function depthIssues(rack) {
    const usable = Number(rack.depthMm) || 0;
    if (usable <= 0) {
        return [];
    }

    const issues = [];

    rack.items.forEach((item) => {
        if (item.device.depthMm && item.device.depthMm > usable) {
            issues.push({
                uids: [item.uid],
                message: `${deviceName(item.device)} (${formatPosition(item)}) fait ${item.device.depthMm} mm de profondeur pour ${usable} mm utiles.`,
            });
        }
    });

    const front = rack.items.filter((item) => mountOf(item) === 'front');
    const rear = rack.items.filter((item) => mountOf(item) === 'rear');

    front.forEach((frontItem) => {
        rear.forEach((rearItem) => {
            const overlap = frontItem.u <= rearItem.u + rearItem.device.rackUnits - 1
                && rearItem.u <= frontItem.u + frontItem.device.rackUnits - 1;
            const total = (frontItem.device.depthMm ?? 0) + (rearItem.device.depthMm ?? 0);

            if (overlap && frontItem.device.depthMm && rearItem.device.depthMm && total > usable) {
                issues.push({
                    uids: [frontItem.uid, rearItem.uid],
                    message: `${deviceName(frontItem.device)} (avant) + ${deviceName(rearItem.device)} (arrière) = ${total} mm pour ${usable} mm utiles.`,
                });
            }
        });
    });

    return issues;
}

export const CABLE_TYPES = [
    { key: 'xlr', label: 'XLR' },
    { key: 'bnc', label: 'BNC (antenne)' },
    { key: 'rj45', label: 'RJ45 / etherCON' },
    { key: 'speakon', label: 'speakON' },
    { key: 'dmx', label: 'DMX' },
    { key: 'power', label: 'Alimentation' },
];

/**
 * Câblage estimé d'après le type d'appareil : un ordre de grandeur pour préparer
 * le câblage, pas une liste exacte (chaque modèle a sa propre connectique).
 */
export function estimateCabling(items) {
    const totals = Object.fromEntries(CABLE_TYPES.map(({ key }) => [key, 0]));
    const add = (key, count) => {
        totals[key] += count;
    };

    items.forEach(({ device }) => {
        const channels = channelCount(device);

        switch (device.category) {
            case 'wireless':
                add('xlr', channels);
                add('bnc', 2);
                add('rj45', 1);
                add('power', 1);
                break;
            case 'iem':
                add('xlr', channels * 2);
                add('bnc', channels);
                add('rj45', 1);
                add('power', 1);
                break;
            case 'antenna':
                add('bnc', 2);
                add('power', 1);
                break;
            case 'stagebox':
                add('rj45', 2);
                add('power', 1);
                break;
            case 'processing':
                add('xlr', Math.max(2, channels * 2));
                add('rj45', 1);
                add('power', 1);
                break;
            case 'effects':
                add('xlr', 4);
                add('power', 1);
                break;
            case 'inserts':
                add('xlr', channels * 2);
                add('power', 1);
                break;
            case 'lighting':
                add('dmx', channels > 1 ? channels : 0);
                add('rj45', 1);
                add('power', 1);
                break;
            case 'amplifier':
                add('xlr', channels);
                add('speakon', channels);
                add('rj45', 1);
                add('power', 1);
                break;
            case 'network':
            case 'charger':
                add('power', 1);
                break;
            default:
                break;
        }
    });

    return totals;
}
