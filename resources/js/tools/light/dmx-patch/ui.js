// Patch DMX — interface : recherche de machines (bibliothèque commune + machines perso),
// ajout par lots avec adressage automatique, tableau modifiable, univers et exports.
import {
    allocateAddresses,
    checkPatch,
    fixtureLabel,
    formatAddress,
    nextFixtureNumber,
    parseAddress,
    patchToCsv,
    PatchError,
    sortRows,
    universeUsage,
    UNIVERSE_SIZE,
} from './logic.js';
import * as storage from './storage.js';

const GROUP_COLORS = ['#f97316', '#0ea5e9', '#22c55e', '#a855f7', '#eab308', '#ec4899', '#14b8a6', '#ef4444'];

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[character]));
}

function normalize(value) {
    return String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function csrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.content ?? '';
}

function download(filename, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugify(value) {
    return (value || 'patch').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'patch';
}

function initDmxPatch() {
    const root = document.querySelector('[data-role="dmx-patch"]');
    if (!root) {
        return;
    }

    const $ = (selector) => root.querySelector(selector);
    const field = (name) => $(`[data-field="${name}"]`);

    const searchInput = field('fixture-search');
    const searchResults = $('[data-role="search-results"]');
    const selectionCard = $('[data-role="selection"]');
    const modeSelect = field('fixture-mode');
    const errorBanner = $('[data-role="error-banner"]');
    const dialog = $('[data-role="fixture-dialog"]');
    const fixtureForm = $('[data-role="fixture-form"]');
    const newModes = $('[data-role="new-modes"]');

    const state = {
        patch: { name: '', rows: [] },
        selected: null,
        addressing: 'auto',
        sort: 'address',
        results: [],
    };

    // ---------------------------------------------------------------- Recherche

    function localMatches(terms) {
        const words = normalize(terms).split(/\s+/).filter(Boolean);
        return storage.getCustomFixtures()
            .filter((fixture) => words.every((word) => normalize(`${fixture.manufacturer} ${fixture.model}`).includes(word)))
            .map((fixture) => ({ ...fixture, custom: true }));
    }

    function renderResults() {
        if (!state.results.length) {
            searchResults.innerHTML = `<div class="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">Aucune machine trouvée. <button type="button" data-action="open-fixture-form" class="font-semibold text-orange-600 dark:text-orange-400">L'ajouter</button></div>`;
        } else {
            searchResults.innerHTML = state.results.map((fixture, index) => `
                <button type="button" data-result-index="${index}" class="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-orange-50 dark:hover:bg-slate-700">
                    <span class="min-w-0">
                        <span class="block text-xs text-slate-500 dark:text-slate-400">${escapeHtml(fixture.manufacturer)}</span>
                        <span class="block font-medium text-slate-900 dark:text-white truncate">${escapeHtml(fixture.model)}</span>
                    </span>
                    <span class="flex shrink-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        ${fixture.modes.length} mode${fixture.modes.length > 1 ? 's' : ''}
                        ${fixture.custom ? '<span class="rounded-full bg-sky-100 dark:bg-sky-500/20 px-2 py-0.5 font-semibold text-sky-700 dark:text-sky-300">perso</span>' : ''}
                    </span>
                </button>`).join('');
        }
        searchResults.classList.remove('hidden');
    }

    let searchTimer = null;
    let searchRequest = 0;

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

            state.results = [...localMatches(terms), ...remote];
            renderResults();
        }, 200);
    }

    function selectFixture(fixture) {
        state.selected = fixture;
        searchResults.classList.add('hidden');
        searchInput.value = '';

        $('[data-result="selected-manufacturer"]').textContent = fixture.manufacturer + (fixture.custom ? ' · perso' : '');
        $('[data-result="selected-model"]').textContent = fixture.model;
        modeSelect.innerHTML = fixture.modes.map((mode, index) => `<option value="${index}">${escapeHtml(mode.name)} — ${mode.channels} canaux</option>`).join('');
        field('fixture-number').value = nextFixtureNumber(state.patch.rows);
        selectionCard.classList.remove('hidden');
        updatePreview();
    }

    // ---------------------------------------------------------------- Ajout au patch

    function readRequest() {
        const mode = state.selected.modes[Number(modeSelect.value) || 0];
        const address = state.addressing === 'manual' ? parseAddress(field('fixture-address').value) : null;

        if (state.addressing === 'manual' && !address) {
            throw new PatchError('Adresse de départ invalide (ex. 1.001 ou 513).');
        }

        return {
            mode,
            quantity: Number(field('fixture-quantity').value),
            firstNumber: Number(field('fixture-number').value) || nextFixtureNumber(state.patch.rows),
            group: field('fixture-group').value.trim(),
            allocation: {
                channels: mode.channels,
                quantity: Number(field('fixture-quantity').value),
                mode: state.addressing,
                universe: Math.max(1, Number(field('fixture-universe').value) || 1),
                address,
            },
        };
    }

    function updatePreview() {
        const preview = $('[data-result="addressing-preview"]');
        if (!state.selected) {
            return;
        }

        try {
            const request = readRequest();
            const positions = allocateAddresses(state.patch.rows, request.allocation);
            const first = positions[0];
            const last = positions.at(-1);
            const lastNumber = request.firstNumber + positions.length - 1;
            preview.textContent = `N° ${request.firstNumber}${positions.length > 1 ? ` à ${lastNumber}` : ''} · ${formatAddress(first.universe, first.address)}`
                + `${positions.length > 1 ? ` → ${formatAddress(last.universe, last.address)}` : ''} · ${request.mode.channels * positions.length} canaux`;
            preview.classList.remove('text-red-600');
        } catch (error) {
            preview.textContent = error instanceof PatchError ? error.message : 'Vérifie les valeurs saisies.';
            preview.classList.add('text-red-600');
        }
    }

    function addFixtures() {
        try {
            const request = readRequest();
            const positions = allocateAddresses(state.patch.rows, request.allocation);

            positions.forEach((position, index) => {
                state.patch.rows.push({
                    id: storage.generateId('row'),
                    number: request.firstNumber + index,
                    manufacturer: state.selected.manufacturer,
                    model: state.selected.model,
                    mode: request.mode.name,
                    channels: request.mode.channels,
                    universe: position.universe,
                    address: position.address,
                    group: request.group,
                });
            });

            showError(null);
            field('fixture-number').value = nextFixtureNumber(state.patch.rows);
            changed();
            updatePreview();
        } catch (error) {
            showError(error instanceof PatchError ? error.message : 'Impossible d\'ajouter ces machines.');
        }
    }

    function showError(message) {
        errorBanner.textContent = message ?? '';
        errorBanner.classList.toggle('hidden', !message);
    }

    // ---------------------------------------------------------------- Rendu du patch

    function groupColor(group) {
        const groups = [...new Set(state.patch.rows.map((row) => row.group).filter(Boolean))];
        const index = groups.indexOf(group);
        return index === -1 ? '#94a3b8' : GROUP_COLORS[index % GROUP_COLORS.length];
    }

    function renderUniverses() {
        const container = $('[data-role="universes"]');
        const usage = universeUsage(state.patch.rows);

        if (!usage.length) {
            container.innerHTML = '<p class="text-sm text-slate-500 dark:text-slate-400">Aucune machine patchée pour l\'instant.</p>';
            return;
        }

        container.innerHTML = usage.map(({ universe, used, segments }) => `
            <div>
                <div class="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    <span>Univers ${universe}</span>
                    <span>${used} / ${UNIVERSE_SIZE} · ${UNIVERSE_SIZE - used} libres</span>
                </div>
                <div class="relative h-4 rounded-md bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    ${segments.map((segment) => `<span class="absolute inset-y-0 border-r border-white/60 dark:border-slate-900/60" style="left:${((segment.start - 1) / UNIVERSE_SIZE) * 100}%;width:${((segment.end - segment.start + 1) / UNIVERSE_SIZE) * 100}%;background:${groupColor(segment.group)}"></span>`).join('')}
                </div>
            </div>`).join('');
    }

    function renderRows(check) {
        const body = $('[data-role="patch-rows"]');
        const rows = sortRows(state.patch.rows, state.sort);

        if (!rows.length) {
            body.innerHTML = '<tr><td colspan="6" class="px-3 py-6 text-center text-slate-500 dark:text-slate-400">Cherche une machine à gauche pour commencer le patch.</td></tr>';
            return;
        }

        const inputClass = 'w-full rounded-md border-transparent bg-transparent px-1.5 py-1 text-base sm:text-sm hover:border-slate-300 focus:border-orange-500 focus:ring-orange-500 dark:hover:border-slate-600';
        body.innerHTML = rows.map((row) => {
            const addressAlert = check.overlaps.has(row.id) || check.outOfRange.has(row.id);
            const numberAlert = check.duplicates.has(row.id);

            return `
                <tr data-row-id="${row.id}" class="${addressAlert || numberAlert ? 'bg-amber-50/70 dark:bg-amber-500/5' : ''}">
                    <td class="px-1.5 py-1"><input type="number" min="1" data-edit="number" value="${escapeHtml(row.number)}" class="${inputClass} font-semibold ${numberAlert ? 'text-amber-700 dark:text-amber-400' : 'text-slate-900 dark:text-white'}" aria-label="N°"></td>
                    <td class="px-3 py-1.5 sm:whitespace-nowrap"><span class="inline-block h-2.5 w-2.5 rounded-full me-2 align-middle" style="background:${groupColor(row.group)}"></span><span class="text-slate-900 dark:text-white">${escapeHtml(fixtureLabel(row))}</span><span class="block sm:hidden text-xs text-slate-500 dark:text-slate-400">${escapeHtml(row.mode)} · ${row.channels} ch</span></td>
                    <td class="hidden sm:table-cell px-3 py-1.5 whitespace-nowrap text-slate-500 dark:text-slate-400">${escapeHtml(row.mode)} · ${row.channels} ch</td>
                    <td class="px-1.5 py-1"><input type="text" data-edit="address" value="${formatAddress(row.universe, row.address)}" class="${inputClass} font-mono ${addressAlert ? 'text-amber-700 dark:text-amber-400' : 'text-slate-900 dark:text-white'}" aria-label="Adresse"></td>
                    <td class="px-1.5 py-1"><input type="text" data-edit="group" value="${escapeHtml(row.group)}" list="patch-groups" maxlength="40" class="${inputClass} text-slate-700 dark:text-slate-200" aria-label="Groupe"></td>
                    <td class="px-2 py-1 text-right"><button type="button" data-action="remove-row" class="text-slate-400 hover:text-red-600" aria-label="Retirer">✕</button></td>
                </tr>`;
        }).join('');
    }

    function render() {
        const rows = state.patch.rows;
        const check = checkPatch(rows);
        const warnings = $('[data-role="warnings"]');

        $('[data-result="fixture-count"]').textContent = rows.length;
        $('[data-result="channel-count"]').textContent = rows.reduce((sum, row) => sum + row.channels, 0);
        $('[data-result="universe-count"]').textContent = new Set(rows.map((row) => row.universe)).size;

        warnings.innerHTML = check.messages.length
            ? `<p class="font-semibold mb-1">À vérifier</p><ul class="list-disc ps-5 space-y-0.5">${check.messages.slice(0, 12).map((message) => `<li>${escapeHtml(message)}</li>`).join('')}</ul>${check.messages.length > 12 ? `<p class="mt-1">… et ${check.messages.length - 12} autre(s).</p>` : ''}`
            : '';
        warnings.classList.toggle('hidden', !check.messages.length);

        $('[data-role="group-list"]').innerHTML = [...new Set(rows.map((row) => row.group).filter(Boolean))]
            .map((group) => `<option value="${escapeHtml(group)}"></option>`).join('');

        renderUniverses();
        renderRows(check);
    }

    function changed() {
        storage.saveDraft(state.patch);
        render();
    }

    // ---------------------------------------------------------------- Modifications dans le tableau

    $('[data-role="patch-rows"]').addEventListener('change', (event) => {
        const input = event.target.closest('[data-edit]');
        const row = state.patch.rows.find((candidate) => candidate.id === input?.closest('tr').dataset.rowId);
        if (!row) {
            return;
        }

        if (input.dataset.edit === 'number') {
            const number = Number(input.value);
            if (Number.isInteger(number) && number >= 1) {
                row.number = number;
            }
        } else if (input.dataset.edit === 'address') {
            const address = parseAddress(input.value);
            if (address) {
                Object.assign(row, address);
                showError(null);
            } else {
                showError(`Adresse « ${input.value} » invalide : utilise univers.adresse (1.001) ou une adresse absolue (513).`);
            }
        } else {
            row.group = input.value.trim();
        }

        changed();
        updatePreview();
    });

    $('[data-role="patch-rows"]').addEventListener('click', (event) => {
        if (!event.target.closest('[data-action="remove-row"]')) {
            return;
        }
        const id = event.target.closest('tr').dataset.rowId;
        state.patch.rows = state.patch.rows.filter((row) => row.id !== id);
        changed();
        updatePreview();
    });

    // ---------------------------------------------------------------- Machines perso

    function renderCustomFixtures() {
        const fixtures = storage.getCustomFixtures();
        $('[data-role="custom-section"]').classList.toggle('hidden', !fixtures.length);
        $('[data-role="custom-list"]').innerHTML = fixtures.map((fixture) => `
            <li class="flex items-center justify-between gap-3 px-4 py-2.5" data-custom-id="${escapeHtml(fixture.id)}">
                <button type="button" data-action="use-custom" class="min-w-0 text-left">
                    <span class="block font-medium text-slate-900 dark:text-white truncate">${escapeHtml(fixture.manufacturer)} · ${escapeHtml(fixture.model)}</span>
                    <span class="block text-xs text-slate-500 dark:text-slate-400">${fixture.modes.map((mode) => `${escapeHtml(mode.name)} (${mode.channels} ch)`).join(', ')}${fixture.proposed ? ' · proposée' : ''}</span>
                </button>
                <button type="button" data-action="delete-custom" class="shrink-0 text-slate-400 hover:text-red-600" aria-label="Supprimer">✕</button>
            </li>`).join('');
    }

    $('[data-role="custom-list"]').addEventListener('click', (event) => {
        const id = event.target.closest('[data-custom-id]')?.dataset.customId;
        const fixture = storage.getCustomFixtures().find((candidate) => candidate.id === id);
        if (!fixture) {
            return;
        }

        if (event.target.closest('[data-action="delete-custom"]')) {
            if (window.confirm(`Supprimer « ${fixture.manufacturer} ${fixture.model} » de tes machines ? Les machines déjà patchées restent dans le patch.`)) {
                storage.deleteCustomFixture(id);
                renderCustomFixtures();
            }
        } else if (event.target.closest('[data-action="use-custom"]')) {
            selectFixture({ ...fixture, custom: true });
        }
    });

    function addModeRow(mode = { name: '', channels: '' }) {
        const row = document.createElement('div');
        row.className = 'flex items-center gap-2';
        row.dataset.role = 'new-mode';
        row.innerHTML = `
            <input type="text" data-mode-name maxlength="120" placeholder="Nom du mode" value="${escapeHtml(mode.name)}" class="flex-1 min-w-0 py-2 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-base sm:text-sm focus:border-orange-500 focus:ring-orange-500">
            <input type="number" data-mode-channels min="1" max="512" placeholder="Canaux" value="${escapeHtml(mode.channels)}" class="w-24 py-2 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-base sm:text-sm focus:border-orange-500 focus:ring-orange-500">
            <button type="button" data-action="remove-mode" class="px-1 text-slate-400 hover:text-red-600" aria-label="Retirer ce mode">✕</button>`;
        newModes.append(row);
    }

    function openFixtureForm() {
        fixtureForm.reset();
        newModes.innerHTML = '';
        addModeRow({ name: 'Standard', channels: '' });
        $('[data-role="fixture-form-error"]').classList.add('hidden');
        searchResults.classList.add('hidden');
        dialog.showModal();
        field('new-manufacturer').focus();
    }

    function closeFixtureForm() {
        dialog.close();
    }

    async function proposeFixture(fixture) {
        try {
            const response = await fetch(root.dataset.proposeUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': csrfToken() },
                body: JSON.stringify({ manufacturer: fixture.manufacturer, model: fixture.model, modes: fixture.modes }),
            });
            if (response.ok) {
                storage.saveCustomFixture({ ...fixture, proposed: true });
                renderCustomFixtures();
            }
        } catch {
            // Hors ligne : la machine reste utilisable localement, sans proposition.
        }
    }

    fixtureForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const formError = $('[data-role="fixture-form-error"]');
        const manufacturer = field('new-manufacturer').value.trim();
        const model = field('new-model').value.trim();
        const modes = [...newModes.querySelectorAll('[data-role="new-mode"]')].map((row) => ({
            name: row.querySelector('[data-mode-name]').value.trim(),
            channels: Number(row.querySelector('[data-mode-channels]').value),
        })).filter((mode) => mode.name || mode.channels);

        const invalidMode = modes.find((mode) => !mode.name || !Number.isInteger(mode.channels) || mode.channels < 1 || mode.channels > UNIVERSE_SIZE);
        const message = !manufacturer || !model
            ? 'Indique la marque et le modèle.'
            : !modes.length ? 'Ajoute au moins un mode.'
                : invalidMode ? 'Chaque mode doit avoir un nom et entre 1 et 512 canaux.' : null;

        if (message) {
            formError.textContent = message;
            formError.classList.remove('hidden');
            return;
        }

        const fixture = storage.saveCustomFixture({ id: storage.generateId('fixture'), manufacturer, model, modes, proposed: false });
        if (field('new-propose').checked) {
            proposeFixture(fixture);
        }

        closeFixtureForm();
        renderCustomFixtures();
        selectFixture({ ...fixture, custom: true });
    });

    newModes.addEventListener('click', (event) => {
        if (event.target.closest('[data-action="remove-mode"]') && newModes.children.length > 1) {
            event.target.closest('[data-role="new-mode"]').remove();
        }
    });

    // ---------------------------------------------------------------- Enregistrements

    function renderSaves(selectedId = '') {
        const saves = storage.getSaves();
        field('saves').innerHTML = `<option value="">${saves.length ? 'Ouvrir un patch enregistré…' : 'Aucun patch enregistré'}</option>`
            + saves.map((save) => `<option value="${escapeHtml(save.id)}" ${save.id === selectedId ? 'selected' : ''}>${escapeHtml(save.name)} (${save.patch.rows.length})</option>`).join('');
    }

    function setStatus(message) {
        $('[data-role="save-status"]').textContent = message;
    }

    function loadPatch(patch) {
        state.patch = { name: patch?.name ?? '', rows: Array.isArray(patch?.rows) ? patch.rows : [] };
        field('patch-name').value = state.patch.name;
        if (state.selected) {
            field('fixture-number').value = nextFixtureNumber(state.patch.rows);
        }
        changed();
        updatePreview();
    }

    field('saves').addEventListener('change', () => {
        const save = storage.loadSave(field('saves').value);
        if (save) {
            loadPatch(save.patch);
            setStatus(`« ${save.name} » ouvert.`);
        }
    });

    root.addEventListener('click', (event) => {
        const action = event.target.closest('[data-action]')?.dataset.action;

        if (action === 'save') {
            const name = state.patch.name || window.prompt('Nom du patch', 'Mon patch')?.trim();
            if (!name) {
                return;
            }
            state.patch.name = name;
            field('patch-name').value = name;
            const save = storage.storeSave(name, structuredClone(state.patch));
            renderSaves(save.id);
            setStatus(`« ${name} » enregistré dans ce navigateur.`);
            changed();
        } else if (action === 'new-patch') {
            if (!state.patch.rows.length || window.confirm('Commencer un nouveau patch ? Le patch en cours non enregistré sera perdu.')) {
                loadPatch(null);
                renderSaves();
                setStatus('Nouveau patch.');
            }
        } else if (action === 'clear-patch') {
            if (state.patch.rows.length && window.confirm('Retirer toutes les machines du patch ?')) {
                state.patch.rows = [];
                changed();
                updatePreview();
            }
        } else if (action === 'open-fixture-form') {
            openFixtureForm();
        } else if (action === 'close-fixture-form') {
            closeFixtureForm();
        } else if (action === 'add-mode') {
            addModeRow();
        } else if (action === 'clear-selection') {
            state.selected = null;
            selectionCard.classList.add('hidden');
        } else if (action === 'add-fixtures') {
            addFixtures();
        } else if (action === 'export-csv') {
            if (state.patch.rows.length) {
                download(`patch_${slugify(state.patch.name)}.csv`, patchToCsv(state.patch.rows), 'text/csv;charset=utf-8');
            }
        } else if (action === 'export-pdf') {
            if (state.patch.rows.length) {
                import('./pdf.js').then(({ generatePatchPdf }) => generatePatchPdf(state.patch));
            }
        }
    });

    // ---------------------------------------------------------------- Écouteurs

    searchInput.addEventListener('input', search);
    searchInput.addEventListener('focus', () => searchInput.value.trim().length >= 2 && search());
    searchResults.addEventListener('click', (event) => {
        const index = event.target.closest('[data-result-index]')?.dataset.resultIndex;
        if (index !== undefined) {
            selectFixture(state.results[Number(index)]);
        }
    });
    document.addEventListener('click', (event) => {
        if (!event.target.closest('[data-role="search-results"]') && event.target !== searchInput) {
            searchResults.classList.add('hidden');
        }
    });

    $('[data-role="addressing-options"]').addEventListener('click', (event) => {
        const button = event.target.closest('[data-addressing]');
        if (!button) {
            return;
        }
        state.addressing = button.dataset.addressing;
        $('[data-role="addressing-options"]').querySelectorAll('[data-addressing]').forEach((option) => {
            option.dataset.selected = String(option === button);
        });
        $('[data-role="universe-field"]').classList.toggle('hidden', state.addressing !== 'universe');
        $('[data-role="address-field"]').classList.toggle('hidden', state.addressing !== 'manual');
        updatePreview();
    });

    $('[data-role="sort-options"]').addEventListener('click', (event) => {
        const button = event.target.closest('[data-sort]');
        if (!button) {
            return;
        }
        state.sort = button.dataset.sort;
        $('[data-role="sort-options"]').querySelectorAll('[data-sort]').forEach((option) => {
            option.dataset.selected = String(option === button);
        });
        render();
    });

    ['fixture-mode', 'fixture-quantity', 'fixture-number', 'fixture-universe', 'fixture-address'].forEach((name) => {
        field(name).addEventListener('input', updatePreview);
    });

    field('patch-name').addEventListener('input', () => {
        state.patch.name = field('patch-name').value.trim();
        storage.saveDraft(state.patch);
    });

    renderSaves();
    renderCustomFixtures();
    loadPatch(storage.loadDraft());
}

document.addEventListener('DOMContentLoaded', initDmxPatch);
