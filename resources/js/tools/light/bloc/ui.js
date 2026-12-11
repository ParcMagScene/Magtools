// Bloc — interface : patch par emplacement, récap, plan bloc (prises PC16 et phases) et
// catalogue des machines du spectacle. Tout est recalculé à chaque modification et le
// spectacle est gardé dans le navigateur.
import {
    autoAddress,
    autoBloc,
    BLOCK_TYPES,
    blockSummary,
    createBlock,
    endAddress,
    findConflicts,
    formatNumber,
    MODEL_PALETTE,
    nextFixtureId,
    PHASES,
    PLACES,
    socketLoad,
} from './logic.js';
import { blocksSheetHtml, modelLabel, placesSheetHtml, printSheet, SHEET_CSS, summaryHtml } from './sheets.js';
import * as storage from './storage.js';

const TAB_KEY = 'magscene:bloc:tab';
const LEVEL_CLASSES = {
    ok: 'bg-emerald-500',
    warn: 'bg-amber-500',
    over: 'bg-red-500',
};
const LEVEL_TEXT = {
    ok: 'text-emerald-600 dark:text-emerald-400',
    warn: 'text-amber-600 dark:text-amber-400',
    over: 'text-red-600 dark:text-red-400',
};
const PHASE_BADGE = {
    L1: 'background:#c8a27a;color:#3b2a17',
    L2: 'background:#4b5563;color:#ffffff',
    L3: 'background:#cbd5e1;color:#1e293b',
};

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[character]));
}

function normalize(value) {
    return String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function csrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.content ?? '';
}

function emptyShow() {
    return { name: '', settings: { voltage: 230, cosPhi: 1, socketMargin: 80 }, models: {}, fixtures: [], blocks: [] };
}

/** Spectacle relu depuis le stockage : on complète ce qui manquerait (anciennes versions). */
function sanitizeShow(raw) {
    const show = { ...emptyShow(), ...(raw && typeof raw === 'object' ? raw : {}) };
    show.settings = {
        voltage: Number(show.settings?.voltage) || 230,
        cosPhi: Number(show.settings?.cosPhi) || 1,
        socketMargin: Number(show.settings?.socketMargin) || 80,
    };
    show.models = show.models && typeof show.models === 'object' ? show.models : {};
    show.fixtures = Array.isArray(show.fixtures) ? show.fixtures : [];
    show.blocks = (Array.isArray(show.blocks) ? show.blocks : []).map((block) => ({
        ...block,
        places: Array.isArray(block.places) ? block.places : [],
        sockets: block.sockets.map((socket) => ({ ...socket, locked: Boolean(socket.locked) })),
    }));
    return show;
}

function initBloc() {
    const root = document.querySelector('[data-role="bloc"]');
    if (!root) {
        return;
    }

    const $ = (selector) => root.querySelector(selector);
    const field = (name) => $(`[data-field="${name}"]`);

    const state = {
        show: sanitizeShow(storage.loadDraft()),
        tab: 'patch',
        results: [],
        selectedModel: null,
        editingModelKey: null,
    };

    // ---------------------------------------------------------------- Outils

    const powerOf = (model) => model?.power ?? model?.localPower ?? null;

    function context() {
        return {
            fixturesById: new Map(state.show.fixtures.map((fixture) => [fixture.id, fixture])),
            modelsByKey: new Map(Object.values(state.show.models).map((model) => [model.key, model])),
            settings: state.show.settings,
            powerOf,
        };
    }

    function nextColor() {
        const used = new Set(Object.values(state.show.models).map((model) => model.color));
        return MODEL_PALETTE.find((color) => !used.has(color)) ?? MODEL_PALETTE[Object.keys(state.show.models).length % MODEL_PALETTE.length];
    }

    /** Ajoute au catalogue du spectacle une machine de la bibliothèque (ou renvoie celle déjà là). */
    function ensureModel(fixture) {
        const key = fixture.key ?? `db:${fixture.id}`;
        if (!state.show.models[key]) {
            state.show.models[key] = {
                key,
                fixtureId: fixture.key ? null : fixture.id,
                manufacturer: fixture.manufacturer,
                model: fixture.model,
                modes: fixture.modes,
                power: fixture.key ? null : (fixture.power ?? null),
                localPower: fixture.localPower ?? null,
                color: nextColor(),
            };
        }
        return state.show.models[key];
    }

    function setStatus(message) {
        // Le message est dans l'en-tête de la page, hors du bloc de l'outil.
        const status = document.querySelector('[data-role="save-status"]');
        if (status) {
            status.textContent = message;
        }
    }

    function changed() {
        storage.saveDraft(state.show);
        render();
    }

    // ---------------------------------------------------------------- Rendu générique

    /** Re-rend la page en gardant le champ en cours de saisie (focus et curseur). */
    function render() {
        const active = document.activeElement;
        const focusKey = root.contains(active) ? active?.dataset?.focusKey : null;
        const selection = focusKey && typeof active.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;

        renderCounts();
        renderPatch();
        renderPlaces();
        renderBlocks();
        renderCatalogue();

        if (focusKey) {
            const restored = root.querySelector(`[data-focus-key="${CSS.escape(focusKey)}"]`);
            if (restored && restored !== active) {
                restored.focus();
                if (selection && typeof restored.setSelectionRange === 'function') {
                    try {
                        restored.setSelectionRange(...selection);
                    } catch {
                        // Champ numérique : pas de curseur à replacer.
                    }
                }
            }
        }
    }

    function renderCounts() {
        $('[data-result="fixture-count"]').textContent = state.show.fixtures.length;
        $('[data-result="block-count"]').textContent = state.show.blocks.length;
        field('show-name').value = document.activeElement === field('show-name') ? field('show-name').value : state.show.name;
        root.querySelectorAll('[data-setting]').forEach((input) => {
            if (input !== document.activeElement) {
                input.value = state.show.settings[input.dataset.setting];
            }
        });
    }

    // ---------------------------------------------------------------- Patch

    const cellInput = 'w-full rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm py-1.5 px-2 focus:border-orange-500 focus:ring-orange-500';

    function renderPatch() {
        const { ids: conflictIds, notes, count } = findConflicts(state.show.fixtures);
        const models = Object.values(state.show.models);
        const withoutChannels = state.show.fixtures.filter((fixture) => !fixture.channels);

        const alerts = [];
        alerts.push(count
            ? `<span class="rounded-full bg-red-100 dark:bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-700 dark:text-red-300">${count} conflit${count > 1 ? 's' : ''}</span>`
            : (state.show.fixtures.length ? '<span class="rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">Aucun conflit</span>' : ''));
        if (withoutChannels.length) {
            alerts.push(`<span class="rounded-full bg-amber-100 dark:bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">${withoutChannels.length} sans nombre de canaux</span>`);
        }
        $('[data-role="patch-alerts"]').innerHTML = alerts.join('');

        const usedKeys = new Set(state.show.fixtures.map((fixture) => fixture.modelKey));
        $('[data-role="legend"]').innerHTML = models.filter((model) => usedKeys.has(model.key))
            .map((model) => `<span class="inline-flex items-center gap-1.5"><i class="inline-block h-2.5 w-2.5 rounded-sm" style="background:${model.color}"></i>${escapeHtml(modelLabel(model))}</span>`).join('');

        const body = $('[data-role="patch-rows"]');
        if (!state.show.fixtures.length) {
            body.innerHTML = '<tr><td colspan="10" class="px-3 py-10 text-center text-slate-500 dark:text-slate-400">Aucune machine : cherche un modèle ci-dessus, choisis le mode, la quantité et l\'emplacement, puis « Ajouter ».</td></tr>';
            return;
        }

        body.innerHTML = state.show.fixtures.map((fixture, index) => {
            const model = state.show.models[fixture.modelKey];
            const conflict = conflictIds.has(fixture.id);
            const end = endAddress(fixture);
            const key = (name) => `fixture-${index}-${name}`;

            return `<tr data-fixture-index="${index}" class="${conflict ? 'bg-red-50 dark:bg-red-500/10' : ''}">
                <td class="px-2 py-1"><input type="number" min="1" data-fixture-field="id" data-focus-key="${key('id')}" value="${fixture.id}" class="${cellInput} w-16 font-mono font-bold" aria-label="ID"></td>
                <td class="px-2 py-1"><div class="flex items-center gap-2">
                    <i class="inline-block h-3 w-3 shrink-0 rounded-sm" style="background:${model?.color ?? '#94a3b8'}"></i>
                    <select data-fixture-field="modelKey" data-focus-key="${key('model')}" class="${cellInput}" aria-label="Modèle">
                        ${models.map((candidate) => `<option value="${escapeHtml(candidate.key)}" ${candidate.key === fixture.modelKey ? 'selected' : ''}>${escapeHtml(modelLabel(candidate))}</option>`).join('')}
                    </select></div></td>
                <td class="px-2 py-1"><select data-fixture-field="mode" data-focus-key="${key('mode')}" class="${cellInput} ${fixture.mode ? '' : 'border-amber-400'}" aria-label="Mode DMX">
                    <option value="">— choisir —</option>
                    ${(model?.modes ?? []).map((mode) => `<option value="${escapeHtml(mode.name)}" ${mode.name === fixture.mode ? 'selected' : ''}>${escapeHtml(mode.name)} · ${mode.channels} ch</option>`).join('')}
                </select></td>
                <td class="px-2 py-1 text-center tabular-nums ${fixture.channels ? '' : 'text-amber-600'}">${fixture.channels ?? '—'}</td>
                <td class="px-2 py-1"><select data-fixture-field="place" data-focus-key="${key('place')}" class="${cellInput} w-24" aria-label="Emplacement">
                    <option value="">—</option>${PLACES.map((place) => `<option ${place === fixture.place ? 'selected' : ''}>${place}</option>`).join('')}
                </select></td>
                <td class="px-2 py-1"><input type="number" min="1" max="1024" data-fixture-field="universe" data-focus-key="${key('universe')}" value="${fixture.universe ?? ''}" class="${cellInput} w-20" aria-label="Univers"></td>
                <td class="px-2 py-1"><input type="number" min="1" max="512" data-fixture-field="address" data-focus-key="${key('address')}" value="${fixture.address ?? ''}" class="${cellInput} w-20" aria-label="Adresse"></td>
                <td class="px-2 py-1 tabular-nums ${end > 512 ? 'text-red-600 font-bold' : ''}">${end ?? '—'}</td>
                <td class="px-2 py-1"><input type="text" maxlength="120" data-fixture-field="notes" data-focus-key="${key('notes')}" value="${escapeHtml(fixture.notes ?? '')}" placeholder="${escapeHtml(notes.get(fixture.id) ?? '')}" class="${cellInput} ${conflict ? 'placeholder:text-red-500' : ''}" aria-label="Notes"></td>
                <td class="px-2 py-1 text-right"><button type="button" data-action="remove-fixture" class="h-8 w-8 rounded-lg text-slate-400 hover:text-red-600" aria-label="Retirer le n° ${fixture.id}">✕</button></td>
            </tr>`;
        }).join('');
    }

    $('[data-role="patch-rows"]').addEventListener('change', (event) => {
        const input = event.target.closest('[data-fixture-field]');
        const index = Number(event.target.closest('[data-fixture-index]')?.dataset.fixtureIndex);
        const fixture = state.show.fixtures[index];
        if (!input || !fixture) {
            return;
        }

        const name = input.dataset.fixtureField;
        const value = input.value.trim();

        if (name === 'id') {
            const id = Number(value);
            if (!Number.isInteger(id) || id < 1 || state.show.fixtures.some((other, otherIndex) => otherIndex !== index && other.id === id)) {
                setStatus(`L'ID ${value} est invalide ou déjà utilisé : il n'a pas été changé.`);
            } else {
                fixture.id = id;
            }
        } else if (name === 'modelKey') {
            // Changer de modèle vide le mode ; s'il n'y en a qu'un, il est rempli tout seul.
            fixture.modelKey = value;
            const modes = state.show.models[value]?.modes ?? [];
            fixture.mode = modes.length === 1 ? modes[0].name : '';
            fixture.channels = modes.length === 1 ? modes[0].channels : null;
        } else if (name === 'mode') {
            const mode = state.show.models[fixture.modelKey]?.modes.find((candidate) => candidate.name === value);
            fixture.mode = mode?.name ?? '';
            fixture.channels = mode?.channels ?? null;
        } else if (name === 'universe' || name === 'address') {
            const number = Number(value);
            fixture[name] = value === '' || !Number.isInteger(number) || number < 1 ? null : number;
        } else {
            fixture[name] = value;
        }

        changed();
    });

    $('[data-role="patch-rows"]').addEventListener('click', (event) => {
        if (!event.target.closest('[data-action="remove-fixture"]')) {
            return;
        }
        const index = Number(event.target.closest('[data-fixture-index]').dataset.fixtureIndex);
        state.show.fixtures.splice(index, 1);
        changed();
    });

    // ---------------------------------------------------------------- Ajout de machines

    const searchInput = field('model-search');
    const searchResults = $('[data-role="search-results"]');
    let searchTimer = null;
    let searchRequest = 0;

    function localModelMatches(terms) {
        const words = normalize(terms).split(/\s+/).filter(Boolean);
        return Object.values(state.show.models)
            .filter((model) => words.every((word) => normalize(modelLabel(model)).includes(word)));
    }

    function renderResults() {
        searchResults.innerHTML = state.results.length
            ? state.results.map((result, index) => `<button type="button" data-result-index="${index}" class="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-orange-50 dark:hover:bg-slate-700">
                <span class="min-w-0"><span class="block text-xs text-slate-500 dark:text-slate-400">${escapeHtml(result.manufacturer)}</span><span class="block font-medium text-slate-900 dark:text-white truncate">${escapeHtml(result.model)}</span></span>
                <span class="shrink-0 text-xs text-slate-500 dark:text-slate-400">${result.modes.length} mode${result.modes.length > 1 ? 's' : ''}${powerOf(result) || result.power ? ` · ${powerOf(result) ?? result.power} W` : ''}${result.inShow ? ' · <b class="text-orange-600">dans le spectacle</b>' : ''}</span>
            </button>`).join('')
            : '<div class="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">Aucune machine trouvée. <button type="button" data-action="open-model-form" class="font-semibold text-orange-600 dark:text-orange-400">L\'ajouter</button></div>';
        searchResults.classList.remove('hidden');
    }

    function search() {
        const terms = searchInput.value.trim();
        clearTimeout(searchTimer);
        if (terms.length < 2) {
            searchResults.classList.add('hidden');
            return;
        }

        searchTimer = setTimeout(async () => {
            const requestId = ++searchRequest;
            let remote = [];
            try {
                const response = await fetch(`${root.dataset.searchUrl}?q=${encodeURIComponent(terms)}`, { headers: { Accept: 'application/json' } });
                remote = response.ok ? (await response.json()).fixtures : [];
            } catch {
                remote = [];
            }
            if (requestId !== searchRequest) {
                return;
            }

            const local = localModelMatches(terms).map((model) => ({ ...model, inShow: true }));
            const localIds = new Set(local.map((model) => model.fixtureId).filter(Boolean));
            state.results = [...local, ...remote.filter((fixture) => !localIds.has(fixture.id))];
            renderResults();
        }, 200);
    }

    function selectModel(result) {
        state.selectedModel = result;
        searchResults.classList.add('hidden');
        searchInput.value = modelLabel(result);

        const modeSelect = field('add-mode');
        modeSelect.disabled = false;
        modeSelect.innerHTML = result.modes.length
            ? result.modes.map((mode, index) => `<option value="${index}">${escapeHtml(mode.name)} · ${mode.channels} ch</option>`).join('')
            : '<option value="">Aucun mode connu</option>';
        $('[data-action="add-fixtures"]').disabled = false;

        const power = result.inShow ? powerOf(result) : result.power;
        $('[data-result="selected-model"]').textContent = `${modelLabel(result)} · ${power ? `${power} W` : 'conso non renseignée'} ·`;
    }

    function addFixtures() {
        if (!state.selectedModel) {
            return;
        }
        const model = state.selectedModel.inShow ? state.show.models[state.selectedModel.key] : ensureModel(state.selectedModel);
        const mode = model.modes[Number(field('add-mode').value)] ?? null;
        const quantity = Math.min(200, Math.max(1, Math.round(Number(field('add-quantity').value)) || 1));
        const place = field('add-place').value;

        for (let count = 0; count < quantity; count++) {
            state.show.fixtures.push({
                id: nextFixtureId(state.show.fixtures),
                modelKey: model.key,
                mode: mode?.name ?? '',
                channels: mode?.channels ?? null,
                place,
                universe: null,
                address: null,
                notes: '',
            });
        }

        setStatus(`${quantity} × ${modelLabel(model)} ajouté${quantity > 1 ? 's' : ''} au patch.`);
        changed();
    }

    searchInput.addEventListener('input', () => {
        state.selectedModel = null;
        $('[data-action="add-fixtures"]').disabled = true;
        search();
    });
    searchResults.addEventListener('click', (event) => {
        const index = event.target.closest('[data-result-index]')?.dataset.resultIndex;
        if (index !== undefined) {
            selectModel(state.results[Number(index)]);
        }
    });
    document.addEventListener('click', (event) => {
        if (!event.target.closest('[data-role="search-results"]') && event.target !== searchInput) {
            searchResults.classList.add('hidden');
        }
    });

    field('add-place').innerHTML = `<option value="">—</option>${PLACES.map((place) => `<option>${place}</option>`).join('')}`;

    // ---------------------------------------------------------------- Auto-adressage

    const autoDialog = $('[data-role="auto-address-dialog"]');

    function openAutoAddress() {
        const addressed = state.show.fixtures.filter((fixture) => fixture.address).length;
        const missing = state.show.fixtures.filter((fixture) => !fixture.channels);
        $('[data-result="auto-address-message"]').textContent = [
            addressed ? `Les ${addressed} adresse${addressed > 1 ? 's' : ''} existante${addressed > 1 ? 's' : ''} seront remplacées.` : '',
            'Ordre : FOH, LX1, LX2, LX3, SOL puis sans emplacement, dans l\'ordre des lignes. Une machine qui dépasserait 512 passe à l\'univers suivant.',
            missing.length ? `${missing.length} machine${missing.length > 1 ? 's' : ''} sans nombre de canaux ser${missing.length > 1 ? 'ont' : 'a'} ignorée${missing.length > 1 ? 's' : ''} (n° ${missing.map((fixture) => fixture.id).join(', ')}).` : '',
        ].filter(Boolean).join(' ');
        autoDialog.showModal();
    }

    $('[data-role="auto-address-form"]').addEventListener('submit', (event) => {
        event.preventDefault();
        const { fixtures, skipped } = autoAddress(state.show.fixtures, Number(field('start-universe').value) || 1);
        state.show.fixtures = fixtures;
        autoDialog.close();
        setStatus(skipped.length ? `Adressage fait. Ignorées (sans canaux) : n° ${skipped.join(', ')}.` : 'Adressage fait.');
        changed();
    });

    // ---------------------------------------------------------------- Récap emplacements

    function renderPlaces() {
        $('[data-role="places-sheet"]').innerHTML = state.show.fixtures.length
            ? `<style>${SHEET_CSS}</style>${placesSheetHtml(state.show)}`
            : '<p class="text-slate-500">Le récap apparaîtra quand le patch contiendra des machines.</p>';
    }

    // ---------------------------------------------------------------- Plan bloc

    function renderBlocks() {
        const ctx = context();
        const container = $('[data-role="blocks"]');

        container.innerHTML = state.show.blocks.length ? state.show.blocks.map((block, blockIndex) => {
            const summary = blockSummary(block, ctx);
            const sockets = block.sockets.map((socket, socketIndex) => {
                const load = socketLoad(socket, ctx);
                const single = load.groups.length === 1 ? ctx.modelsByKey.get(load.groups[0].key) : null;
                const alerts = [
                    ...load.unknown.map((id) => `ID ${id} inconnu`),
                    ...load.noPower.map((label) => `${escapeHtml(label)} : conso non renseignée`),
                ];
                const inputStyle = load.over
                    ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300'
                    : 'border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white';
                const items = [
                    ...load.groups.map((group) => `${group.count}× ${escapeHtml(group.label)}`),
                    ...load.externals.map((external) => `<i>${escapeHtml(external.label)}</i>`),
                ];

                // La case de saisie prend toute la largeur ; machines et alertes juste dessous.
                return `<div data-socket-index="${socketIndex}" class="grid grid-cols-[1.75rem_2.75rem_minmax(0,1fr)_4.5rem] gap-x-2 items-start px-4 py-1.5 border-b border-slate-100 dark:border-slate-700/60 ${socket.locked ? 'bg-amber-50/60 dark:bg-amber-500/5' : ''}">
                    <span class="pt-2 text-xs text-slate-400 tabular-nums">${socketIndex + 1}</span>
                    <button type="button" data-action="cycle-phase" class="mt-1 rounded-md text-xs font-bold py-1" style="${PHASE_BADGE[socket.phase]}" title="Changer de phase">${socket.phase}</button>
                    <div class="min-w-0 space-y-0.5">
                        <div class="flex items-center gap-1">
                            <input type="text" data-socket-field="ids" data-focus-key="socket-${block.id}-${socketIndex}" value="${escapeHtml(socket.ids)}" placeholder="ID ou texte libre" autocomplete="off"
                                class="w-full min-w-0 rounded-lg py-1.5 px-2.5 font-mono text-sm focus:border-orange-500 focus:ring-orange-500 ${inputStyle} ${single && !load.over ? 'border-2' : ''}" style="${single && !load.over ? `border-color:${single.color}` : ''}" aria-label="Contenu de la prise ${socketIndex + 1}">
                            <button type="button" data-action="toggle-lock" class="shrink-0 h-8 w-7 rounded-md text-sm ${socket.locked ? '' : 'opacity-30 hover:opacity-70'}" aria-pressed="${socket.locked}" title="${socket.locked ? 'Prise verrouillée : l\'Auto Bloc n\'y touche pas' : 'Verrouiller la prise pour l\'Auto Bloc'}">${socket.locked ? '🔒' : '🔓'}</button>
                        </div>
                        ${items.length || alerts.length ? `<div class="px-1 text-xs text-slate-500 dark:text-slate-400">
                            ${items.join(', ')}
                            ${alerts.length ? `<div class="font-semibold text-red-600 dark:text-red-400">${alerts.join(' · ')}</div>` : ''}
                        </div>` : ''}
                    </div>
                    <div class="pt-1.5 text-right tabular-nums leading-tight">
                        <div class="text-sm text-slate-700 dark:text-slate-200">${load.watts ? `${formatNumber(load.watts)} W` : ''}</div>
                        <div class="text-xs ${load.over ? 'font-bold text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}">${load.watts ? `${formatNumber(load.amps, 2)} A` : ''}</div>
                    </div>
                </div>`;
            }).join('');

            const phases = PHASES.map((phase) => {
                const entry = summary.phases[phase];
                return `<div class="rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 space-y-1">
                    <span class="inline-block rounded-md px-1.5 text-xs font-bold" style="${PHASE_BADGE[phase]}">${phase}</span>
                    <div class="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">${formatNumber(entry.watts)} W · ${formatNumber(entry.amps, 2)} A</div>
                    <div class="h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden"><i class="block h-full ${LEVEL_CLASSES[entry.level]}" style="width:${Math.min(100, entry.percent)}%"></i></div>
                    <div class="text-xs font-semibold tabular-nums ${LEVEL_TEXT[entry.level]}">${formatNumber(entry.percent)} %</div>
                </div>`;
            }).join('');

            return `<article data-block-index="${blockIndex}" class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
                <header class="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                    <input type="text" data-block-field="name" data-focus-key="block-${block.id}-name" value="${escapeHtml(block.name)}" maxlength="60" aria-label="Nom du bloc"
                        class="min-w-0 flex-1 rounded-lg border-transparent bg-transparent px-2 py-1 font-semibold text-slate-900 dark:text-white hover:border-slate-300 focus:border-orange-500 focus:ring-orange-500">
                    <span class="shrink-0 rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-xs font-semibold text-slate-500 dark:text-slate-400">${BLOCK_TYPES[block.type].label} · ${BLOCK_TYPES[block.type].sockets} PC16</span>
                    <button type="button" data-action="remove-block" class="shrink-0 text-sm text-slate-400 hover:text-red-600" aria-label="Supprimer ${escapeHtml(block.name)}">✕</button>
                </header>
                <div class="flex flex-wrap items-center gap-1.5 px-4 py-2 border-b border-slate-200 dark:border-slate-700 text-xs">
                    <span class="text-slate-500 dark:text-slate-400 me-1">Alimente :</span>
                    ${PLACES.map((place) => `<button type="button" data-action="toggle-place" data-place="${place}" aria-pressed="${block.places.includes(place)}"
                        class="rounded-full border px-2.5 py-0.5 font-semibold ${block.places.includes(place) ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300' : 'border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:border-orange-400'}">${place}</button>`).join('')}
                    <span class="text-slate-400 dark:text-slate-500 ms-1">${block.places.length ? '' : 'tout le reste'}</span>
                </div>
                <div class="grid grid-cols-[1.75rem_2.75rem_minmax(0,1fr)_4.5rem] gap-x-2 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                    <span>PC</span><span>Ph.</span><span>ID ou texte · machines</span><span class="text-right">W · A</span>
                </div>
                ${sockets}
                <div class="grid grid-cols-3 gap-2 px-4 py-3">${phases}</div>
                <p class="flex flex-wrap gap-x-4 gap-y-1 px-4 pb-4 text-sm text-slate-500 dark:text-slate-400">
                    <span>Total <b class="text-slate-900 dark:text-white tabular-nums">${formatNumber(summary.totalWatts)} W</b></span>
                    <span>Phase la plus chargée <b class="text-slate-900 dark:text-white tabular-nums">${formatNumber(summary.maxAmps, 2)} A</b></span>
                    <span>Déséquilibre <b class="text-slate-900 dark:text-white tabular-nums">${formatNumber(summary.imbalance, 2)} A</b></span>
                </p>
            </article>`;
        }).join('') : '<p class="text-sm text-slate-500 dark:text-slate-400">Aucun bloc : ajoute un bloc 63A tri (18 PC16) ou 32A tri (12 PC16).</p>';

        $('[data-role="summary"]').innerHTML = `<style>${SHEET_CSS}</style><div class="rounded-xl bg-white p-3 sm:p-4 bs-summary">${summaryHtml(state.show, ctx)}</div>`;
    }

    const blocksContainer = $('[data-role="blocks"]');

    function blockFromEvent(event) {
        const index = Number(event.target.closest('[data-block-index]')?.dataset.blockIndex);
        return state.show.blocks[index] ?? null;
    }

    blocksContainer.addEventListener('input', (event) => {
        const block = blockFromEvent(event);
        if (!block) {
            return;
        }
        if (event.target.dataset.socketField === 'ids') {
            block.sockets[Number(event.target.closest('[data-socket-index]').dataset.socketIndex)].ids = event.target.value;
            changed();
        } else if (event.target.dataset.blockField === 'name') {
            block.name = event.target.value.trim() || block.name;
            storage.saveDraft(state.show);
        }
    });
    blocksContainer.addEventListener('change', (event) => {
        if (event.target.dataset.blockField === 'name') {
            changed();
        }
    });
    blocksContainer.addEventListener('click', (event) => {
        const block = blockFromEvent(event);
        if (!block) {
            return;
        }
        if (event.target.closest('[data-action="cycle-phase"]')) {
            const socket = block.sockets[Number(event.target.closest('[data-socket-index]').dataset.socketIndex)];
            socket.phase = PHASES[(PHASES.indexOf(socket.phase) + 1) % PHASES.length];
            changed();
        } else if (event.target.closest('[data-action="toggle-lock"]')) {
            const socket = block.sockets[Number(event.target.closest('[data-socket-index]').dataset.socketIndex)];
            socket.locked = !socket.locked;
            changed();
        } else if (event.target.closest('[data-action="toggle-place"]')) {
            const place = event.target.closest('[data-place]').dataset.place;
            block.places = block.places.includes(place) ? block.places.filter((candidate) => candidate !== place) : [...block.places, place];
            changed();
        } else if (event.target.closest('[data-action="remove-block"]')) {
            if (window.confirm(`Supprimer « ${block.name} » et tout ce qui est branché dessus ?`)) {
                state.show.blocks = state.show.blocks.filter((candidate) => candidate !== block);
                changed();
            }
        }
    });

    root.querySelectorAll('[data-setting]').forEach((input) => {
        input.addEventListener('change', () => {
            const value = Number(String(input.value).replace(',', '.'));
            const limits = { voltage: [100, 400], cosPhi: [0.01, 1], socketMargin: [10, 100] }[input.dataset.setting];
            const valid = value >= limits[0] && value <= limits[1];
            if (valid) {
                state.show.settings[input.dataset.setting] = value;
            }
            changed();
        });
    });

    // ---------------------------------------------------------------- Auto Bloc

    const autoBlocDialog = $('[data-role="auto-bloc-dialog"]');

    function openAutoBloc() {
        if (!state.show.blocks.length) {
            showAutoReport('<b>Ajoute d\'abord un bloc</b> : l\'Auto Bloc répartit les machines sur les prises existantes.', true);
            return;
        }
        autoBlocDialog.showModal();
    }

    function showAutoReport(html, isWarning = false) {
        const box = $('[data-role="auto-report"]');
        box.innerHTML = html;
        box.classList.remove('hidden');
        box.classList.toggle('border-amber-300', isWarning);
        box.classList.toggle('bg-amber-50', isWarning);
    }

    $('[data-role="auto-bloc-form"]').addEventListener('submit', (event) => {
        event.preventDefault();
        const mode = autoBlocDialog.querySelector('[name="auto-bloc-mode"]:checked')?.value ?? 'complete';
        const result = autoBloc(state.show, context(), { mode });
        state.show.blocks = result.blocks;
        autoBlocDialog.close();

        const lines = [`<b>${result.placed} machine${result.placed > 1 ? 's' : ''} branchée${result.placed > 1 ? 's' : ''}.</b>`];
        if (result.noPower.length) {
            lines.push(`Sans conso, non placées : n° ${result.noPower.join(', ')} (renseigne la conso dans « Machines et conso »).`);
        }
        if (result.tooPowerful.length) {
            lines.push(`Plus de 16 A à elles seules, non placées : n° ${result.tooPowerful.join(', ')}.`);
        }
        if (result.noSpace.length) {
            lines.push(`Plus de prise libre, non placées : n° ${result.noSpace.join(', ')} (ajoute un bloc ou libère des prises).`);
        }
        result.noBlock.forEach(({ place, ids }) => {
            lines.push(`Aucun bloc n'alimente ${place || 'les machines sans emplacement'} : n° ${ids.join(', ')}.`);
        });
        showAutoReport(lines.join('<br>'), lines.length > 1);
        changed();
    });

    // ---------------------------------------------------------------- Machines et conso

    const suggested = new Set();

    async function suggestPower(model) {
        if (!model.fixtureId || model.power || suggested.has(model.fixtureId)) {
            return;
        }
        suggested.add(model.fixtureId);
        try {
            await fetch(root.dataset.suggestUrl.replace('__ID__', model.fixtureId), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': csrfToken() },
                body: JSON.stringify({ power_w: model.localPower }),
            });
        } catch {
            // Hors ligne : la conso reste utilisable dans ce spectacle.
        }
    }

    function renderCatalogue() {
        const counts = new Map();
        state.show.fixtures.forEach((fixture) => counts.set(fixture.modelKey, (counts.get(fixture.modelKey) ?? 0) + 1));
        const models = Object.values(state.show.models);

        $('[data-role="catalogue-rows"]').innerHTML = models.length ? models.map((model) => {
            const count = counts.get(model.key) ?? 0;
            const power = model.power
                ? `<span class="tabular-nums">${model.power} W</span>`
                : `<div class="flex items-center gap-2"><input type="number" min="1" max="20000" data-model-field="localPower" data-focus-key="model-${escapeHtml(model.key)}-power" value="${model.localPower ?? ''}" placeholder="W" class="${cellInput} w-24 ${model.localPower ? '' : 'border-amber-400'}" aria-label="Conso de ${escapeHtml(modelLabel(model))}">
                    ${model.localPower ? '' : '<span class="rounded-full bg-amber-100 dark:bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">à renseigner</span>'}</div>`;

            return `<tr data-model-key="${escapeHtml(model.key)}">
                <td class="px-3 py-2"><input type="color" data-model-field="color" value="${model.color}" class="h-8 w-10 cursor-pointer rounded border border-slate-300 dark:border-slate-600 bg-transparent" aria-label="Couleur de ${escapeHtml(modelLabel(model))}"></td>
                <td class="px-3 py-2 font-semibold text-slate-900 dark:text-white whitespace-nowrap">${escapeHtml(modelLabel(model))}${model.fixtureId ? '' : ' <span class="rounded-full bg-sky-100 dark:bg-sky-500/20 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">perso</span>'}</td>
                <td class="px-3 py-2 text-slate-500 dark:text-slate-400 min-w-[14rem]">${model.modes.map((mode) => `${escapeHtml(mode.name)} (${mode.channels})`).join(', ') || '—'}</td>
                <td class="px-3 py-2">${power}</td>
                <td class="px-3 py-2 tabular-nums">${count}</td>
                <td class="px-3 py-2 text-right whitespace-nowrap text-sm font-medium">
                    ${model.fixtureId ? '' : '<button type="button" data-action="edit-model" class="text-slate-500 hover:text-orange-600">Modifier</button>'}
                    ${count ? '' : '<button type="button" data-action="remove-model" class="ms-3 text-red-600 hover:text-red-800">Retirer</button>'}
                </td>
            </tr>`;
        }).join('') : '<tr><td colspan="6" class="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Aucun modèle : ils s\'ajoutent avec les machines du patch.</td></tr>';
    }

    $('[data-role="catalogue-rows"]').addEventListener('change', (event) => {
        const model = state.show.models[event.target.closest('[data-model-key]')?.dataset.modelKey];
        if (!model) {
            return;
        }
        if (event.target.dataset.modelField === 'color') {
            model.color = event.target.value;
        } else if (event.target.dataset.modelField === 'localPower') {
            const power = Math.round(Number(event.target.value));
            model.localPower = power >= 1 && power <= 20000 ? power : null;
            if (model.localPower) {
                suggestPower(model);
            }
        }
        changed();
    });

    $('[data-role="catalogue-rows"]').addEventListener('click', (event) => {
        const key = event.target.closest('[data-model-key]')?.dataset.modelKey;
        if (event.target.closest('[data-action="remove-model"]')) {
            delete state.show.models[key];
            changed();
        } else if (event.target.closest('[data-action="edit-model"]')) {
            openModelForm(key);
        }
    });

    // ---------------------------------------------------------------- Machine absente de la bibliothèque

    const modelDialog = $('[data-role="model-dialog"]');
    const customModes = $('[data-role="custom-modes"]');

    function addModeRow(mode = { name: '', channels: '' }) {
        const row = document.createElement('div');
        row.className = 'flex items-center gap-2';
        row.dataset.role = 'custom-mode';
        row.innerHTML = `<input type="text" data-mode-name maxlength="120" placeholder="Nom du mode" value="${escapeHtml(mode.name)}" class="flex-1 min-w-0 py-2 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
            <input type="number" data-mode-channels min="1" max="512" placeholder="Canaux" value="${escapeHtml(mode.channels)}" class="w-24 py-2 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">
            <button type="button" data-action="remove-custom-mode" class="px-1 text-slate-400 hover:text-red-600" aria-label="Retirer ce mode">✕</button>`;
        customModes.append(row);
    }

    function openModelForm(key = null) {
        const model = key ? state.show.models[key] : null;
        state.editingModelKey = key;
        $('[data-role="model-form"]').reset();
        $('[data-result="model-dialog-title"]').textContent = model ? 'Modifier la machine' : 'Ajouter une machine';
        $('[data-role="custom-propose-row"]').classList.toggle('hidden', Boolean(model));
        field('custom-manufacturer').value = model?.manufacturer ?? '';
        field('custom-model').value = model?.model ?? '';
        field('custom-power').value = model?.localPower ?? '';
        customModes.innerHTML = '';
        (model?.modes.length ? model.modes : [{ name: 'Standard', channels: '' }]).forEach(addModeRow);
        $('[data-role="model-form-error"]').classList.add('hidden');
        searchResults.classList.add('hidden');
        modelDialog.showModal();
    }

    $('[data-role="model-form"]').addEventListener('submit', async (event) => {
        event.preventDefault();
        const manufacturer = field('custom-manufacturer').value.trim();
        const modelName = field('custom-model').value.trim();
        const power = Math.round(Number(field('custom-power').value)) || null;
        const modes = [...customModes.querySelectorAll('[data-role="custom-mode"]')].map((row) => ({
            name: row.querySelector('[data-mode-name]').value.trim(),
            channels: Number(row.querySelector('[data-mode-channels]').value),
        })).filter((mode) => mode.name || mode.channels);

        const invalid = modes.find((mode) => !mode.name || !Number.isInteger(mode.channels) || mode.channels < 1 || mode.channels > 512);
        const message = !manufacturer || !modelName ? 'Indique la marque et le modèle.'
            : !modes.length ? 'Ajoute au moins un mode.'
                : invalid ? 'Chaque mode doit avoir un nom et entre 1 et 512 canaux.'
                    : power !== null && (power < 1 || power > 20000) ? 'La conso doit être comprise entre 1 et 20 000 W.' : null;

        if (message) {
            const error = $('[data-role="model-form-error"]');
            error.textContent = message;
            error.classList.remove('hidden');
            return;
        }

        if (state.editingModelKey) {
            Object.assign(state.show.models[state.editingModelKey], { manufacturer, model: modelName, modes, localPower: power });
            // Les machines dont le mode a disparu gardent leur nombre de canaux jusqu'au prochain choix.
            state.show.fixtures.filter((fixture) => fixture.modelKey === state.editingModelKey).forEach((fixture) => {
                const mode = modes.find((candidate) => candidate.name === fixture.mode);
                if (mode) {
                    fixture.channels = mode.channels;
                }
            });
        } else {
            const model = ensureModel({ key: `local:${storage.generateId('model')}`, manufacturer, model: modelName, modes, localPower: power });
            selectModel({ ...model, inShow: true });
            if (field('custom-propose').checked) {
                fetch(root.dataset.proposeUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': csrfToken() },
                    body: JSON.stringify({ manufacturer, model: modelName, modes, power_w: power }),
                }).catch(() => {});
            }
        }

        modelDialog.close();
        changed();
    });

    customModes.addEventListener('click', (event) => {
        if (event.target.closest('[data-action="remove-custom-mode"]') && customModes.children.length > 1) {
            event.target.closest('[data-role="custom-mode"]').remove();
        }
    });

    // ---------------------------------------------------------------- Spectacles enregistrés

    function renderSaves(selectedId = '') {
        const saves = storage.getSaves();
        field('saves').innerHTML = `<option value="">${saves.length ? 'Ouvrir un spectacle…' : 'Aucun spectacle enregistré'}</option>`
            + saves.map((save) => `<option value="${escapeHtml(save.id)}" ${save.id === selectedId ? 'selected' : ''}>${escapeHtml(save.name)}</option>`).join('');
    }

    field('saves').addEventListener('change', () => {
        const save = storage.loadSave(field('saves').value);
        if (save) {
            state.show = sanitizeShow(structuredClone(save.show));
            setStatus(`« ${save.name} » ouvert.`);
            changed();
            refreshLibraryModels();
        }
    });

    field('show-name').addEventListener('input', () => {
        state.show.name = field('show-name').value.trim();
        storage.saveDraft(state.show);
    });

    // ---------------------------------------------------------------- Actions générales

    function switchTab(tab) {
        state.tab = tab;
        root.querySelectorAll('[data-tab]').forEach((button) => {
            button.dataset.selected = String(button.dataset.tab === tab);
        });
        root.querySelectorAll('[data-panel]').forEach((panel) => {
            panel.classList.toggle('hidden', panel.dataset.panel !== tab);
        });
        try {
            localStorage.setItem(TAB_KEY, tab);
        } catch {
            // Sans stockage, l'onglet revient simplement sur « Patch ».
        }
    }

    root.addEventListener('click', (event) => {
        const actionElement = event.target.closest('[data-action], [data-tab]');
        if (!actionElement) {
            return;
        }
        if (actionElement.dataset.tab) {
            switchTab(actionElement.dataset.tab);
            return;
        }

        const action = actionElement.dataset.action;
        if (action === 'add-fixtures') {
            addFixtures();
        } else if (action === 'open-auto-address') {
            openAutoAddress();
        } else if (action === 'open-auto-bloc') {
            openAutoBloc();
        } else if (action === 'close-dialog') {
            actionElement.closest('dialog')?.close();
        } else if (action === 'open-model-form') {
            openModelForm();
        } else if (action === 'add-custom-mode') {
            addModeRow();
        } else if (action === 'add-block') {
            const type = actionElement.dataset.blockType;
            const id = state.show.blocks.reduce((highest, block) => Math.max(highest, block.id), 0) + 1;
            state.show.blocks.push(createBlock(type, `Bloc ${state.show.blocks.length + 1}`, id));
            changed();
        } else if (action === 'print-places') {
            if (!printSheet(`${state.show.name || 'Spectacle'} · récap emplacements`, placesSheetHtml(state.show), true)) {
                setStatus('Impression impossible dans ce navigateur.');
            }
        } else if (action === 'print-blocks') {
            if (!printSheet(`${state.show.name || 'Spectacle'} · plan bloc`, blocksSheetHtml(state.show, context()), false)) {
                setStatus('Impression impossible dans ce navigateur.');
            }
        } else if (action === 'save-show') {
            const name = state.show.name || window.prompt('Nom du spectacle', '')?.trim();
            if (!name) {
                return;
            }
            state.show.name = name;
            const save = storage.storeSave(name, structuredClone(state.show));
            renderSaves(save.id);
            setStatus(`« ${name} » enregistré dans ce navigateur.`);
            changed();
        } else if (action === 'new-show') {
            if (!state.show.fixtures.length || window.confirm('Commencer un nouveau spectacle ? Le spectacle en cours non enregistré sera perdu.')) {
                state.show = emptyShow();
                renderSaves();
                setStatus('Nouveau spectacle.');
                changed();
            }
        }
    });

    /** Met à jour les modes et la conso des machines de la bibliothèque (corrections de l'admin). */
    async function refreshLibraryModels() {
        const ids = Object.values(state.show.models).map((model) => model.fixtureId).filter(Boolean);
        if (!ids.length) {
            return;
        }
        try {
            const query = ids.map((id) => `ids[]=${id}`).join('&');
            const response = await fetch(`${root.dataset.machinesUrl}?${query}`, { headers: { Accept: 'application/json' } });
            if (!response.ok) {
                return;
            }
            (await response.json()).fixtures.forEach((fixture) => {
                const model = state.show.models[`db:${fixture.id}`];
                if (model) {
                    Object.assign(model, { manufacturer: fixture.manufacturer, model: fixture.model, modes: fixture.modes, power: fixture.power ?? null });
                }
            });
            changed();
        } catch {
            // Hors ligne : on garde les données du spectacle.
        }
    }

    let savedTab = 'patch';
    try {
        savedTab = localStorage.getItem(TAB_KEY) || 'patch';
    } catch {
        savedTab = 'patch';
    }

    renderSaves();
    switchTab(['patch', 'places', 'blocks', 'catalogue'].includes(savedTab) ? savedTab : 'patch');
    render();
    refreshLibraryModels();
}

document.addEventListener('DOMContentLoaded', initBloc);
