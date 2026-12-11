// Bloc — fonctions pures : patch par emplacement (auto-adressage, conflits) et plan
// électrique (prises PC16, phases, charges). Aucun accès au DOM.
export const UNIVERSE_SIZE = 512;
export const PLACES = ['FOH', 'LX1', 'LX2', 'LX3', 'SOL'];
export const NO_PLACE_LABEL = 'Sans emplacement';
export const PHASES = ['L1', 'L2', 'L3'];
export const SOCKET_LIMIT_A = 16;
export const BLOCK_TYPES = {
    63: { label: '63A tri', rating: 63, sockets: 18 },
    32: { label: '32A tri', rating: 32, sockets: 12 },
};

/** Couleurs données aux modèles dans l'ordre d'arrivée dans le spectacle. */
export const MODEL_PALETTE = ['#f97316', '#0ea5e9', '#a855f7', '#eab308', '#22c55e', '#ec4899', '#14b8a6', '#ef4444', '#6366f1', '#84cc16', '#f43f5e', '#06b6d4'];

export function nextFixtureId(fixtures) {
    return fixtures.reduce((highest, fixture) => Math.max(highest, Number(fixture.id) || 0), 0) + 1;
}

export function endAddress(fixture) {
    return fixture.address && fixture.channels ? fixture.address + fixture.channels - 1 : null;
}

/** Univers.adresse sur 3 chiffres : 1.001, 2.145. */
export function formatUnivAddress(universe, address) {
    return universe && address ? `${universe}.${String(address).padStart(3, '0')}` : null;
}

function placeRank(place) {
    const index = PLACES.indexOf(place);
    return index === -1 ? PLACES.length : index;
}

/**
 * Auto-adressage depuis `startUniverse` : FOH, LX1, LX2, LX3, SOL puis sans emplacement,
 * dans l'ordre des lignes. Une machine qui dépasserait 512 passe à l'univers suivant.
 * Les machines sans nombre de canaux sont ignorées (adresse vidée) et signalées.
 *
 * @returns {{fixtures: object[], skipped: number[]}}
 */
export function autoAddress(fixtures, startUniverse = 1) {
    const order = fixtures
        .map((fixture, index) => ({ fixture, index }))
        .sort((a, b) => placeRank(a.fixture.place) - placeRank(b.fixture.place) || a.index - b.index);

    let universe = Math.max(1, Math.round(startUniverse) || 1);
    let address = 1;
    const skipped = [];
    const updated = new Map();

    order.forEach(({ fixture }) => {
        const channels = Number(fixture.channels);
        if (!channels || channels > UNIVERSE_SIZE) {
            skipped.push(fixture.id);
            updated.set(fixture.id, { ...fixture, universe: null, address: null });
            return;
        }
        if (address + channels - 1 > UNIVERSE_SIZE) {
            universe++;
            address = 1;
        }
        updated.set(fixture.id, { ...fixture, universe, address });
        address += channels;
    });

    return { fixtures: fixtures.map((fixture) => updated.get(fixture.id)), skipped };
}

/**
 * Conflits : plages qui se chevauchent dans un même univers, machines qui dépassent 512.
 *
 * @returns {{ids: Set<number>, notes: Map<number, string>, count: number}}
 */
export function findConflicts(fixtures) {
    const ids = new Set();
    const notes = new Map();
    let count = 0;
    const addNote = (id, text) => notes.set(id, notes.has(id) ? `${notes.get(id)} · ${text}` : text);

    const placed = fixtures.filter((fixture) => fixture.universe && fixture.address && fixture.channels);

    placed.forEach((fixture) => {
        if (endAddress(fixture) > UNIVERSE_SIZE) {
            ids.add(fixture.id);
            addNote(fixture.id, `dépasse 512 (fin ${endAddress(fixture)})`);
            count++;
        }
    });

    for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) {
            const a = placed[i];
            const b = placed[j];
            if (a.universe === b.universe && a.address <= endAddress(b) && b.address <= endAddress(a)) {
                ids.add(a.id);
                ids.add(b.id);
                addNote(a.id, `chevauche le n° ${b.id}`);
                addNote(b.id, `chevauche le n° ${a.id}`);
                count++;
            }
        }
    }

    return { ids, notes, count };
}

/** Un tableau par emplacement (FOH… SOL, puis « Sans emplacement » s'il y en a), trié par ID. */
export function groupByPlace(fixtures) {
    const groups = PLACES.map((place) => ({ place, label: place, fixtures: [] }));
    const without = { place: '', label: NO_PLACE_LABEL, fixtures: [] };

    fixtures.forEach((fixture) => {
        (groups.find((group) => group.place === fixture.place) ?? without).fixtures.push(fixture);
    });

    return [...groups, ...(without.fixtures.length ? [without] : [])]
        .map((group) => ({ ...group, fixtures: [...group.fixtures].sort((a, b) => a.id - b.id) }));
}

/**
 * IDs saisis sur une prise : « 3, 5, 12 », « 3 5 12 », « 3;5 » ou plages « 3-6 ».
 *
 * @returns {{ids: number[], invalid: string[]}}
 */
export function parseIds(text) {
    const ids = [];
    const invalid = [];

    String(text ?? '').split(/[\s,;]+/).filter(Boolean).forEach((token) => {
        const range = token.match(/^(\d+)-(\d+)$/);
        if (range) {
            const [from, to] = [Number(range[1]), Number(range[2])].sort((a, b) => a - b);
            if (to - from > 500) {
                invalid.push(token);
                return;
            }
            for (let id = from; id <= to; id++) {
                ids.push(id);
            }
        } else if (/^\d+$/.test(token)) {
            ids.push(Number(token));
        } else {
            invalid.push(token);
        }
    });

    return { ids, invalid };
}

const ID_SEGMENT = /^\d+(?:-\d+)?(?:\s+\d+(?:-\d+)?)*$/;
const POWER_IN_TEXT = /(\d+(?:[.,]\d+)?)\s*(k?)w\b/i;

/**
 * Contenu libre d'une prise. Les morceaux sont séparés par « , » ou « ; » (sauf la virgule
 * décimale d'une conso, « 1,2kW ») : un morceau fait
 * uniquement de numéros (« 3 5 12 », « 3-6 ») donne des ID de machines du patch, tout autre
 * texte est un élément externe (« Machine à fumée 1500W », « Console 2kW », « Ventilo »),
 * avec sa conso si elle est écrite en W ou kW.
 *
 * @returns {{ids: number[], externals: {label: string, watts: ?number}[]}}
 */
export function parseSocket(text) {
    const ids = [];
    const externals = [];

    String(text ?? '').split(/[;\n]+|,(?!\d+\s*k?w\b)/i).map((segment) => segment.trim()).filter(Boolean).forEach((segment) => {
        if (ID_SEGMENT.test(segment)) {
            const parsed = parseIds(segment);
            ids.push(...parsed.ids);
            externals.push(...parsed.invalid.map((token) => ({ label: token, watts: null })));
            return;
        }

        const power = segment.match(POWER_IN_TEXT);
        const watts = power ? Math.round(Number(power[1].replace(',', '.')) * (power[2] ? 1000 : 1)) : null;
        externals.push({ label: segment, watts: watts > 0 ? watts : null });
    });

    return { ids: [...new Set(ids)], externals };
}

/** « 3, 4 » pour deux ID, « 3-6 » pour une suite, « 3-6, 9 » pour un mélange. */
export function compressIds(ids) {
    const sorted = [...new Set(ids)].sort((a, b) => a - b);
    const parts = [];
    let start = null;
    let previous = null;

    const flush = () => {
        if (start === null) {
            return;
        }
        parts.push(previous - start >= 2 ? `${start}-${previous}` : (previous === start ? `${start}` : `${start}, ${previous}`));
    };

    sorted.forEach((id) => {
        if (previous !== null && id === previous + 1) {
            previous = id;
            return;
        }
        flush();
        start = id;
        previous = id;
    });
    flush();

    return parts.join(', ');
}

/** Phase par défaut d'une prise : 1-6 en L1, 7-12 en L2, 13-18 en L3 (de 4 en 4 pour un 32A). */
export function defaultPhase(type, index) {
    const perPhase = BLOCK_TYPES[type].sockets / PHASES.length;
    return PHASES[Math.min(PHASES.length - 1, Math.floor(index / perPhase))];
}

export function createBlock(type, name, id) {
    return {
        id,
        name,
        type: String(type),
        places: [],
        sockets: Array.from({ length: BLOCK_TYPES[type].sockets }, (_, index) => ({ phase: defaultPhase(type, index), ids: '', locked: false })),
    };
}

export function amps(watts, settings) {
    return watts / (settings.voltage * settings.cosPhi);
}

/** Niveau de charge : vert sous 80 %, orange de 80 à 100 %, rouge au-dessus. */
export function loadLevel(percent) {
    if (percent > 100) {
        return 'over';
    }
    return percent >= 80 ? 'warn' : 'ok';
}

/**
 * Charge d'une prise. `context` : { fixturesById: Map, modelsByKey: Map, settings, powerOf(model) }.
 * Un même ID tapé deux fois sur la prise ne compte qu'une machine.
 *
 * @returns {{ids: number[], unknown: number[], externals: {label: string, watts: ?number}[], noPower: string[], groups: {key: string, label: string, count: number}[], watts: number, amps: number, over: boolean}}
 */
export function socketLoad(socket, context) {
    const { ids, externals } = parseSocket(socket.ids);
    const unknown = [];
    const noPower = new Set();
    const groups = new Map();
    let watts = 0;

    ids.forEach((id) => {
        const fixture = context.fixturesById.get(id);
        if (!fixture) {
            unknown.push(id);
            return;
        }
        const model = context.modelsByKey.get(fixture.modelKey);
        const label = model ? [model.manufacturer, model.model].filter(Boolean).join(' ') : 'Modèle inconnu';
        const group = groups.get(fixture.modelKey) ?? { key: fixture.modelKey, label, count: 0 };
        group.count++;
        groups.set(fixture.modelKey, group);

        const power = model ? context.powerOf(model) : null;
        if (power) {
            watts += power;
        } else {
            noPower.add(label);
        }
    });

    externals.forEach((external) => {
        if (external.watts) {
            watts += external.watts;
        } else {
            noPower.add(external.label);
        }
    });

    const current = amps(watts, context.settings);

    return { ids, unknown, externals, noPower: [...noPower], groups: [...groups.values()], watts, amps: current, over: current > SOCKET_LIMIT_A };
}

/**
 * Récap d'un bloc : par phase (W, A, % du calibre), total, phase la plus chargée, déséquilibre.
 */
export function blockSummary(block, context) {
    const rating = BLOCK_TYPES[block.type].rating;
    const phases = Object.fromEntries(PHASES.map((phase) => [phase, { watts: 0, amps: 0, percent: 0, level: 'ok' }]));

    block.sockets.forEach((socket) => {
        phases[socket.phase].watts += socketLoad(socket, context).watts;
    });

    PHASES.forEach((phase) => {
        const entry = phases[phase];
        entry.amps = amps(entry.watts, context.settings);
        entry.percent = (entry.amps / rating) * 100;
        entry.level = loadLevel(entry.percent);
    });

    const currents = PHASES.map((phase) => phases[phase].amps);

    return {
        rating,
        phases,
        totalWatts: PHASES.reduce((sum, phase) => sum + phases[phase].watts, 0),
        maxAmps: Math.max(...currents),
        imbalance: Math.max(...currents) - Math.min(...currents),
    };
}

/**
 * Contrôles du plan : machines du patch non branchées, machines branchées sur plusieurs prises.
 *
 * @returns {{unplugged: number[], multiple: {id: number, places: string[]}[]}}
 */
export function connectionChecks(fixtures, blocks) {
    const plugged = new Map();

    blocks.forEach((block) => {
        block.sockets.forEach((socket, index) => {
            parseSocket(socket.ids).ids.forEach((id) => {
                plugged.set(id, [...(plugged.get(id) ?? []), `${block.name} · PC${index + 1}`]);
            });
        });
    });

    const known = new Set(fixtures.map((fixture) => fixture.id));

    return {
        unplugged: fixtures.map((fixture) => fixture.id).filter((id) => !plugged.has(id)).sort((a, b) => a - b),
        multiple: [...plugged.entries()]
            .filter(([id, places]) => known.has(id) && places.length > 1)
            .map(([id, places]) => ({ id, places }))
            .sort((a, b) => a.id - b.id),
    };
}

/** Puissance maximale qu'on s'autorise sur une prise PC16 (marge en % des 16 A). */
export function socketLimitWatts(settings) {
    return SOCKET_LIMIT_A * ((settings.socketMargin ?? 80) / 100) * settings.voltage * settings.cosPhi;
}

/**
 * Découpe un groupe de machines identiques en paquets qui tiennent sous la limite d'une
 * prise, de tailles aussi égales que possible (10 machines, 4 max → 4 + 3 + 3).
 */
function splitIntoChunks(fixtures, power, limitWatts) {
    const perSocket = Math.max(1, Math.floor(limitWatts / power));
    const count = Math.ceil(fixtures.length / perSocket);
    const base = Math.floor(fixtures.length / count);
    const extra = fixtures.length % count;
    const chunks = [];
    let cursor = 0;

    for (let index = 0; index < count; index++) {
        const size = base + (index < extra ? 1 : 0);
        chunks.push(fixtures.slice(cursor, cursor + size));
        cursor += size;
    }

    return chunks;
}

/**
 * Auto Bloc : branche les machines du patch pas encore branchées sur les prises vides.
 * - « complete » garde tout ce qui est déjà tapé ; « redo » vide d'abord les prises non verrouillées.
 * - Machines regroupées par emplacement puis par modèle ; un groupe reste sur un même bloc
 *   autant que possible, ses paquets sont répartis sur la phase la moins chargée.
 * - Un bloc qui a des emplacements cochés ne reçoit que ceux-là ; un bloc sans emplacement
 *   coché prend le reste.
 * - Une prise n'est pas chargée au-delà de la marge ; les machines sans conso ne sont pas placées.
 *
 * @returns {{blocks: object[], placed: number, noPower: number[], tooPowerful: number[], noSpace: number[], noBlock: {place: string, ids: number[]}[]}}
 */
export function autoBloc(show, context, { mode = 'complete' } = {}) {
    const blocks = structuredClone(show.blocks).map((block) => ({ places: [], ...block }));
    const limitWatts = socketLimitWatts(show.settings);
    const report = { placed: 0, noPower: [], tooPowerful: [], noSpace: [], noBlock: [] };

    if (mode === 'redo') {
        blocks.forEach((block) => block.sockets.forEach((socket) => {
            if (!socket.locked) {
                socket.ids = '';
            }
        }));
    }

    // Charge actuelle de chaque phase (W) et prises libres, par bloc.
    const phaseWatts = blocks.map((block) => {
        const watts = Object.fromEntries(PHASES.map((phase) => [phase, 0]));
        block.sockets.forEach((socket) => {
            watts[socket.phase] += socketLoad(socket, context).watts;
        });
        return watts;
    });
    const isFree = (socket) => !socket.locked && !String(socket.ids ?? '').trim();
    const freeCount = (blockIndex) => blocks[blockIndex].sockets.filter(isFree).length;
    const loadPercent = (blockIndex) => {
        const rating = BLOCK_TYPES[blocks[blockIndex].type].rating;
        return Math.max(...PHASES.map((phase) => amps(phaseWatts[blockIndex][phase], context.settings))) / rating;
    };

    const plugged = new Set(connectionChecks(show.fixtures, blocks).unplugged);
    const toPlace = show.fixtures.filter((fixture) => plugged.has(fixture.id));

    // Groupes emplacement + modèle, les plus gourmands d'abord pour mieux équilibrer.
    const groups = new Map();
    toPlace.forEach((fixture) => {
        const model = context.modelsByKey.get(fixture.modelKey);
        const power = model ? context.powerOf(model) : null;
        if (!power) {
            report.noPower.push(fixture.id);
            return;
        }
        if (power > SOCKET_LIMIT_A * show.settings.voltage * show.settings.cosPhi) {
            report.tooPowerful.push(fixture.id);
            return;
        }
        const key = `${fixture.place ?? ''}|${fixture.modelKey}`;
        const group = groups.get(key) ?? { place: fixture.place ?? '', power, fixtures: [] };
        group.fixtures.push(fixture);
        groups.set(key, group);
    });

    const ordered = [...groups.values()]
        .map((group) => ({ ...group, fixtures: group.fixtures.sort((a, b) => a.id - b.id) }))
        .sort((a, b) => b.power * b.fixtures.length - a.power * a.fixtures.length);

    const noBlock = new Map();

    ordered.forEach((group) => {
        const tagged = blocks.map((block, index) => (block.places.includes(group.place) ? index : -1)).filter((index) => index >= 0);
        const eligible = tagged.length ? tagged : blocks.map((block, index) => (block.places.length ? -1 : index)).filter((index) => index >= 0);

        if (!eligible.length) {
            noBlock.set(group.place, [...(noBlock.get(group.place) ?? []), ...group.fixtures.map((fixture) => fixture.id)]);
            return;
        }

        const chunks = splitIntoChunks(group.fixtures, group.power, limitWatts);
        let currentBlock = null;

        chunks.forEach((chunk) => {
            // On reste sur le bloc du groupe tant qu'il a de la place ; sinon le moins chargé.
            if (currentBlock === null || !freeCount(currentBlock)) {
                const candidates = eligible.filter((index) => freeCount(index) > 0);
                if (!candidates.length) {
                    report.noSpace.push(...chunk.map((fixture) => fixture.id));
                    return;
                }
                const roomy = candidates.filter((index) => freeCount(index) >= chunks.length);
                currentBlock = (roomy.length ? roomy : candidates).sort((a, b) => loadPercent(a) - loadPercent(b) || freeCount(b) - freeCount(a))[0];
            }

            const block = blocks[currentBlock];
            const phase = PHASES
                .filter((candidate) => block.sockets.some((socket) => socket.phase === candidate && isFree(socket)))
                .sort((a, b) => phaseWatts[currentBlock][a] - phaseWatts[currentBlock][b])[0];
            const socket = block.sockets.find((candidate) => candidate.phase === phase && isFree(candidate));

            socket.ids = compressIds(chunk.map((fixture) => fixture.id));
            phaseWatts[currentBlock][phase] += group.power * chunk.length;
            report.placed += chunk.length;
        });
    });

    report.noBlock = [...noBlock.entries()].map(([place, ids]) => ({ place, ids }));

    return { blocks, ...report };
}

export function formatNumber(value, decimals = 0) {
    return Number(value).toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}
