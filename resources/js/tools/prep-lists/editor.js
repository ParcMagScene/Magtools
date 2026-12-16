// Listes de câblage — éditeur partagé (vanilla JS). On remplit les tableaux de câbles
// (une ligne par type, une colonne par longueur) ; chaque case est enregistrée aussitôt, et la
// page récupère toutes les 5 secondes ce que les autres postes ont changé.
import { setFamilyOrder } from './catalogue.js';
import { buildCableTables, cablesForLocmat, formatLength, quantitiesByItem, rowTotal, tableTotal, withFreeLines } from './cables.js';
import { buildPreparationTsv, downloadFile, exportFilename } from './export.js';
import * as storage from './storage.js';

const QUANTITY_SAVE_DELAY_MS = 400;
const TEXT_SAVE_DELAY_MS = 600;
const POLL_INTERVAL_MS = 5000;
const RETRY_DELAY_MS = 3000;
const MAX_QUANTITY = 999;

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[character]));
}

function csrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.content ?? '';
}

/**
 * Les modifications (PATCH, DELETE) partent en POST avec la vraie méthode en en-tête :
 * certains hébergements bloquent PATCH et DELETE, Laravel les reconnaît quand même.
 */
async function sendJson(url, method, body) {
    const spoofed = method !== 'GET' && method !== 'POST';
    const response = await fetch(url, {
        method: spoofed ? 'POST' : method,
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-CSRF-TOKEN': csrfToken(),
            'X-Requested-With': 'XMLHttpRequest',
            ...(spoofed ? { 'X-HTTP-Method-Override': method } : {}),
        },
        body: body === undefined && !spoofed ? undefined : JSON.stringify({ ...(body ?? {}), ...(spoofed ? { _method: method } : {}) }),
    });

    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }

    return response.json();
}

function initPrepListEditor() {
    const dataElement = document.querySelector('[data-role="prep-list-data"]');
    if (!dataElement) {
        return;
    }

    const data = JSON.parse(dataElement.textContent);
    const { items, urls } = data;
    // Ordre des familles réglé dans l'admin : il range aussi les lignes du fichier Locmat.
    setFamilyOrder(data.familyOrder);

    const $ = (selector) => document.querySelector(selector);
    const syncStatus = $('[data-role="sync-status"]');

    const state = {
        revision: data.state.revision,
        header: { ...data.state.header },
        lines: new Map(data.state.lines.map((line) => [line.id, line])),
        profile: storage.loadProfile(),
        cableTab: null,
        hideEmptyCables: false,
    };

    // Modifications locales pas encore confirmées par le serveur : elles priment sur la synchro.
    const pendingTimers = new Map(); // "lineId:champ" ou "header:champ" → timer
    const inFlight = new Set();
    let saveErrors = 0;
    // Compteur de modifications locales : une synchro partie avant l'une d'elles est périmée.
    let localChanges = 0;

    // ---------------------------------------------------------------- Statut d'enregistrement

    function refreshStatus() {
        let message = `Enregistré à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
        if (saveErrors > 0) {
            message = 'Enregistrement impossible : nouvelle tentative dans quelques secondes…';
        } else if (pendingTimers.size || inFlight.size) {
            message = 'Enregistrement…';
        }
        syncStatus.textContent = message;
        syncStatus.classList.toggle('text-red-600', saveErrors > 0);
    }

    async function request(key, url, method, body) {
        inFlight.add(key);
        localChanges++;
        refreshStatus();
        try {
            const response = await sendJson(url, method, body);
            saveErrors = 0;
            // Notre propre modification est la seule depuis la dernière synchro : pas besoin de recharger.
            if (typeof response.revision === 'number' && response.revision === state.revision + 1) {
                state.revision = response.revision;
            }
            return response;
        } catch (error) {
            saveErrors++;
            throw error;
        } finally {
            inFlight.delete(key);
            localChanges++;
            refreshStatus();
        }
    }

    function lineUrl(id) {
        return urls.line.replace('__LINE__', id);
    }

    /** Lignes exportées dans Locmat : seules les catégories câbles (sans Conso, Gelats ni Autres). */
    function cableLines() {
        return cablesForLocmat([...state.lines.values()], cableTables);
    }

    /** Le fichier Locmat n'a de sens qu'avec au moins une case remplie. */
    function renderExports() {
        const empty = cableLines().length === 0;
        $('[data-action="export-locmat"]').disabled = empty;
        $('[data-action="export-both"]').disabled = empty;
    }

    // ---------------------------------------------------------------- Tableaux des câbles

    const cableTables = buildCableTables(items, data.cableCategories ?? []);
    state.cableTab = cableTables[0]?.value ?? null;
    const cableTablesContainer = $('[data-role="cable-tables"]');
    const cableTimers = new Map(); // id de référence → timer d'enregistrement

    function cellInput(item, quantity) {
        const unavailable = item.unavailable;
        return `<input type="number" min="0" max="${MAX_QUANTITY}" inputmode="numeric" data-cable-item="${item.id}" value="${quantity || ''}" placeholder="0"
            title="${escapeHtml(`${item.reference} · ${item.name}${unavailable ? ' · indisponible chez MagScene en ce moment' : ''}`)}"
            class="h-8 w-12 rounded-lg p-0 text-center text-sm font-bold tabular-nums focus:border-orange-500 focus:ring-orange-500 ${quantity ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-500/20 dark:text-orange-200' : 'border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white'} ${unavailable ? 'ring-2 ring-amber-400' : ''}"
            aria-label="${escapeHtml(item.name)}">`;
    }

    /** Tableaux courants, avec les lignes libres rattachées à l'onglet « Autres ». */
    function currentTables() {
        return withFreeLines(cableTables, [...state.lines.values()]);
    }

    /** Onglet « Autres » : désignation et quantité saisies librement (lignes libres). */
    function renderAutres(table) {
        const lines = table.freeLines ?? [];
        const inputClass = 'py-2 px-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-base sm:text-sm focus:border-orange-500 focus:ring-orange-500';
        const lineRow = (line) => `<div class="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2">
            <input type="text" value="${escapeHtml(line.name)}" maxlength="255" data-free-name="${line.id}" class="${inputClass} flex-1 min-w-[12rem]" aria-label="Désignation">
            <input type="number" min="1" max="${MAX_QUANTITY}" value="${line.quantity}" data-free-quantity="${line.id}" class="${inputClass} w-20 text-center font-bold tabular-nums" aria-label="Quantité">
            <button type="button" data-free-remove="${line.id}" class="px-3 py-2 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300">Retirer</button>
        </div>`;

        return `<div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
            <h4 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Articles à désignation libre</h4>
            <form data-role="free-line-form" class="flex flex-wrap items-center gap-2">
                <input type="text" name="free_name" required maxlength="255" placeholder="Désignation" autocomplete="off" class="${inputClass} flex-1 min-w-[12rem]">
                <input type="number" name="free_quantity" required min="1" max="${MAX_QUANTITY}" value="1" class="${inputClass} w-20 text-center font-bold tabular-nums" aria-label="Quantité">
                <button type="submit" class="px-4 py-2 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-40">Ajouter</button>
            </form>
            ${lines.length
                ? `<div class="space-y-2">${lines.map(lineRow).join('')}</div>`
                : '<p class="text-sm text-slate-500 dark:text-slate-400">Aucune ligne pour l\'instant : saisis une désignation et une quantité.</p>'}
        </div>`;
    }

    function renderCables() {
        const tables = currentTables();
        const quantities = quantitiesByItem([...state.lines.values()]);
        const table = tables.find((candidate) => candidate.value === state.cableTab) ?? tables[0];

        $('[data-role="cable-tabs"]').innerHTML = tables.map((candidate) => {
            const total = tableTotal(candidate, quantities);
            return `<button type="button" data-cable-tab="${candidate.value}" data-selected="${candidate === table}" class="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 dark:text-slate-400 data-[selected=true]:bg-white data-[selected=true]:text-slate-900 data-[selected=true]:shadow-sm dark:data-[selected=true]:bg-slate-700 dark:data-[selected=true]:text-white">${escapeHtml(candidate.label)}${total ? ` · <span class="text-orange-600 dark:text-orange-400" data-cable-tab-total="${candidate.value}">${total}</span>` : `<span data-cable-tab-total="${candidate.value}"></span>`}</button>`;
        }).join('');

        if (table.value === 'autres') {
            cableTablesContainer.innerHTML = renderAutres(table);
            return;
        }

        // Le champ en cours de saisie est reconstruit : on le remet au même endroit.
        const activeItem = document.activeElement?.dataset?.cableItem;

        // Ligne des longueurs et colonne des noms fixes : elles restent visibles en faisant défiler.
        const header = `<tr><th class="sticky left-0 top-0 z-30 bg-slate-50 dark:bg-slate-900 px-2 sm:px-3 py-2 text-left shadow-[0_1px_0_0_rgb(226_232_240)] dark:shadow-[0_1px_0_0_rgb(51_65_85)]">Câble</th>${table.lengths.map((length) => `<th class="sticky top-0 z-20 bg-slate-50 dark:bg-slate-900 px-1 py-2 text-center whitespace-nowrap shadow-[0_1px_0_0_rgb(226_232_240)] dark:shadow-[0_1px_0_0_rgb(51_65_85)]">${formatLength(length)}<span class="block text-[10px] font-normal text-slate-400">m</span></th>`).join('')}<th class="sticky top-0 z-20 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-right shadow-[0_1px_0_0_rgb(226_232_240)] dark:shadow-[0_1px_0_0_rgb(51_65_85)]">Total</th></tr>`;

        const body = table.sections.map((section) => {
            const rows = section.rows.filter((row) => !state.hideEmptyCables || rowTotal(row, quantities) > 0);
            if (!rows.length) {
                return '';
            }
            return `<tr><td colspan="${table.lengths.length + 2}" class="bg-slate-50 dark:bg-slate-900/60 px-0 py-1.5 text-xs font-bold uppercase tracking-wide text-orange-600 dark:text-orange-400"><span class="sticky left-0 inline-block px-2 sm:px-3">${escapeHtml(section.name)}</span></td></tr>`
                + rows.map((row) => `<tr data-cable-row>
                    <th scope="row" class="sticky left-0 z-10 bg-white dark:bg-slate-800 px-2 sm:px-3 py-1 text-left text-xs sm:text-sm leading-tight font-semibold text-slate-800 dark:text-slate-100 w-32 min-w-[8rem] max-w-[8rem] sm:w-auto sm:max-w-none whitespace-normal sm:whitespace-nowrap border-r border-slate-100 dark:border-slate-700">${escapeHtml(row.label)}</th>
                    ${table.lengths.map((length) => {
                        const item = row.cells.get(length);
                        return `<td class="px-1 py-1 text-center">${item ? cellInput(item, quantities.get(item.id) ?? 0) : '<span class="text-slate-300 dark:text-slate-600">–</span>'}</td>`;
                    }).join('')}
                    <td class="px-3 py-1 text-right font-bold tabular-nums text-slate-900 dark:text-white" data-cable-row-total>${rowTotal(row, quantities)}</td>
                </tr>`).join('');
        }).join('');

        const accessories = table.accessories.filter((item) => !state.hideEmptyCables || quantities.get(item.id));

        if (!table.lengths.length && !accessories.length) {
            cableTablesContainer.innerHTML = `<p class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Aucun article ${escapeHtml(table.label)} pour l\'instant.</p>`;
            return;
        }

        cableTablesContainer.innerHTML = `
            ${table.lengths.length ? `<div class="overflow-auto max-h-[calc(100vh-6rem)] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <table class="w-full text-sm">
                    <thead class="text-xs font-semibold text-slate-500 dark:text-slate-400">${header}</thead>
                    <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">${body || `<tr><td colspan="${table.lengths.length + 2}" class="px-3 py-6 text-center text-slate-500">Aucune ligne remplie.</td></tr>`}</tbody>
                </table>
            </div>` : ''}
            ${accessories.length ? `<div class="mt-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
                <h4 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Accessoires ${escapeHtml(table.label)} (sans longueur)</h4>
                <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                    ${accessories.map((item) => `<div class="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm">
                        <span class="min-w-0"><span class="block truncate text-slate-800 dark:text-slate-100">${escapeHtml(item.cable.row || item.name)}${item.unavailable ? ' <span class="text-xs font-semibold text-amber-600">⚠ indispo</span>' : ''}</span><span class="block font-mono text-[11px] text-slate-400">${escapeHtml(item.reference)}</span></span>
                        ${cellInput(item, quantities.get(item.id) ?? 0)}
                    </div>`).join('')}
                </div>
            </div>` : ''}`;

        if (activeItem) {
            cableTablesContainer.querySelector(`[data-cable-item="${activeItem}"]`)?.focus();
        }
    }

    /** Totaux mis à jour pendant la saisie, sans reconstruire le tableau (le curseur reste en place). */
    function refreshCableTotals(input) {
        const quantities = quantitiesByItem([...state.lines.values()]);
        const pendingQuantity = (id) => (cableTimers.has(id) ? Number(cableTablesContainer.querySelector(`[data-cable-item="${id}"]`)?.value) || 0 : quantities.get(id) ?? 0);
        const row = input.closest('[data-cable-row]');
        if (row) {
            row.querySelector('[data-cable-row-total]').textContent = [...row.querySelectorAll('[data-cable-item]')]
                .reduce((sum, cell) => sum + pendingQuantity(Number(cell.dataset.cableItem)), 0);
        }
        const quantity = Number(input.value) || 0;
        input.classList.toggle('border-orange-500', quantity > 0);
        input.classList.toggle('bg-orange-50', quantity > 0);
        input.classList.toggle('text-orange-700', quantity > 0);
    }

    /**
     * Quantité tapée dans une case : crée, modifie ou retire la ligne de la référence
     * (enregistrée après une courte pause, pour ne pas envoyer chaque chiffre).
     */
    function setCableQuantity(itemId, rawValue) {
        clearTimeout(cableTimers.get(itemId));
        pendingTimers.set(`cable:${itemId}`, true);
        cableTimers.set(itemId, setTimeout(async () => {
            cableTimers.delete(itemId);
            pendingTimers.delete(`cable:${itemId}`);
            const quantity = rawValue === '' ? 0 : Math.min(MAX_QUANTITY, Math.max(0, Math.round(Number(rawValue)) || 0));
            const line = [...state.lines.values()].find((candidate) => candidate.itemId === itemId);

            try {
                if (line && quantity === 0) {
                    state.lines.delete(line.id);
                    await request(`remove:${line.id}`, lineUrl(line.id), 'DELETE');
                } else if (line) {
                    line.quantity = quantity;
                    await request(`${line.id}:quantity`, lineUrl(line.id), 'PATCH', { quantity });
                } else if (quantity > 0) {
                    const response = await request(`add:${itemId}`, urls.lines, 'POST', { prep_item_id: itemId, quantity });
                    state.lines.set(response.line.id, response.line);
                }
            } catch {
                state.revision = -1;
            }
            renderExports();
            if (!cableTimers.size) {
                renderCables();
            }
        }, QUANTITY_SAVE_DELAY_MS));
        refreshStatus();
    }

    cableTablesContainer.addEventListener('input', (event) => {
        const input = event.target.closest('[data-cable-item]');
        if (input) {
            setCableQuantity(Number(input.dataset.cableItem), input.value.trim());
            refreshCableTotals(input);
        }
    });

    cableTablesContainer.addEventListener('submit', async (event) => {
        const form = event.target.closest('[data-role="free-line-form"]');
        if (!form) {
            return;
        }
        event.preventDefault();
        const name = form.querySelector('[name="free_name"]').value.trim();
        const quantity = Math.min(MAX_QUANTITY, Math.max(1, Math.round(Number(form.querySelector('[name="free_quantity"]').value) || 1)));
        if (!name) {
            return;
        }
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
            const response = await request(`add-free:${Date.now()}`, urls.lines, 'POST', { name, quantity });
            state.lines.set(response.line.id, response.line);
            render();
        } catch {
            state.revision = -1;
            refreshStatus();
        } finally {
            button.disabled = false;
        }
    });

    cableTablesContainer.addEventListener('change', async (event) => {
        const nameInput = event.target.closest('[data-free-name]');
        if (nameInput) {
            const id = Number(nameInput.dataset.freeName);
            const line = state.lines.get(id);
            if (!line) {
                return;
            }
            const name = nameInput.value.trim();
            if (!name) {
                nameInput.value = line.name;
                return;
            }
            if (name === line.name) {
                return;
            }
            line.name = name;
            try {
                await request(`free:${id}:name`, lineUrl(id), 'PATCH', { name });
                render();
            } catch {
                state.revision = -1;
                refreshStatus();
            }
            return;
        }

        const quantityInput = event.target.closest('[data-free-quantity]');
        if (quantityInput) {
            const id = Number(quantityInput.dataset.freeQuantity);
            const line = state.lines.get(id);
            if (!line) {
                return;
            }
            const quantity = Math.min(MAX_QUANTITY, Math.max(1, Math.round(Number(quantityInput.value) || 1)));
            quantityInput.value = quantity;
            if (quantity === line.quantity) {
                return;
            }
            line.quantity = quantity;
            try {
                await request(`free:${id}:quantity`, lineUrl(id), 'PATCH', { quantity });
                render();
            } catch {
                state.revision = -1;
                refreshStatus();
            }
        }
    });

    cableTablesContainer.addEventListener('click', async (event) => {
        const remove = event.target.closest('[data-free-remove]');
        if (!remove) {
            return;
        }
        const id = Number(remove.dataset.freeRemove);
        if (!window.confirm('Retirer cette ligne ?')) {
            return;
        }
        state.lines.delete(id);
        render();
        try {
            await request(`remove:${id}`, lineUrl(id), 'DELETE');
        } catch {
            state.revision = -1;
            refreshStatus();
        }
    });

    $('[data-role="cable-tabs"]').addEventListener('click', (event) => {
        const tab = event.target.closest('[data-cable-tab]');
        if (tab) {
            state.cableTab = tab.dataset.cableTab;
            renderCables();
        }
    });

    $('[data-field="hide-empty-cables"]').addEventListener('change', (event) => {
        state.hideEmptyCables = event.target.checked;
        renderCables();
    });

    function render() {
        renderExports();
        // Pendant une saisie dans les tableaux, on attend la fin de l'enregistrement pour redessiner.
        if (!cableTimers.size) {
            renderCables();
        }
    }

    // ---------------------------------------------------------------- En-tête

    document.querySelectorAll('[data-header-field]').forEach((input) => {
        const field = input.dataset.headerField;
        const save = (delay = input.tagName === 'SELECT' ? 0 : TEXT_SAVE_DELAY_MS) => {
            const key = `header:${field}`;
            clearTimeout(pendingTimers.get(key));
            pendingTimers.set(key, setTimeout(async () => {
                pendingTimers.delete(key);
                let value = input.value.trim();
                if (field === 'name' && !value) {
                    input.value = state.header.name;
                    return;
                }
                if (field === 'prep_folder_id') {
                    value = value ? Number(value) : null;
                }
                state.header[field] = value || null;
                if (field === 'name') {
                    $('[data-result="title"]').textContent = value;
                }
                try {
                    await request(key, urls.update, 'PATCH', { [field]: value || null });
                } catch {
                    if (!pendingTimers.has(key)) {
                        save(RETRY_DELAY_MS);
                    }
                }
            }, delay));
            refreshStatus();
        };
        input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', () => save());
    });

    // ---------------------------------------------------------------- Synchronisation

    function isPending(prefix) {
        return [...pendingTimers.keys(), ...inFlight].some((key) => key.startsWith(prefix));
    }

    function applyState(remote) {
        state.revision = remote.revision;

        Object.entries(remote.header).forEach(([field, value]) => {
            const input = document.querySelector(`[data-header-field="${field}"]`);
            if (!input || input === document.activeElement || isPending(`header:${field}`)) {
                return;
            }
            state.header[field] = value;
            input.value = value ?? '';
            if (field === 'name') {
                $('[data-result="title"]').textContent = value;
            }
        });

        state.lines = new Map(remote.lines.map((line) => [line.id, line]));
        render();
    }

    async function poll() {
        if (document.hidden || inFlight.size) {
            return;
        }
        const changesAtStart = localChanges;
        try {
            const remote = await sendJson(`${urls.state}?revision=${state.revision}`, 'GET');
            // Une modification locale a eu lieu pendant la synchro : sa réponse est périmée.
            if (changesAtStart !== localChanges || pendingTimers.size) {
                return;
            }
            if (saveErrors && !pendingTimers.size) {
                saveErrors = 0;
                refreshStatus();
            }
            if (!remote.unchanged) {
                applyState(remote);
            }
        } catch {
            // Hors ligne : on réessaie au prochain tour.
        }
    }

    setInterval(poll, POLL_INTERVAL_MS);
    document.addEventListener('visibilitychange', () => !document.hidden && poll());

    // ---------------------------------------------------------------- Profil

    const profileDialog = $('[data-role="profile-dialog"]');

    function openProfile() {
        profileDialog.querySelectorAll('[data-profile-field]').forEach((input) => {
            input.value = state.profile[input.dataset.profileField] ?? '';
        });
        profileDialog.showModal();
    }

    $('[data-role="profile-form"]').addEventListener('submit', (event) => {
        event.preventDefault();
        state.profile = {};
        profileDialog.querySelectorAll('[data-profile-field]').forEach((input) => {
            state.profile[input.dataset.profileField] = input.value.trim();
        });
        storage.saveProfile(state.profile);
        profileDialog.close();
    });

    // ---------------------------------------------------------------- Actions générales

    document.addEventListener('click', async (event) => {
        const action = event.target.closest('[data-action]')?.dataset.action;
        const filename = exportFilename(state.header.name, state.profile);

        if (action === 'export-cables-pdf' || (action === 'export-both' && cableLines().length)) {
            const { generateCablesPdf } = await import('./cables-pdf.js');
            generateCablesPdf({
                header: state.header,
                tables: currentTables(),
                quantities: quantitiesByItem([...state.lines.values()]),
                filename: `cables_${filename}`,
            });
            if (action === 'export-both') {
                downloadFile(buildPreparationTsv(cableLines()), `${filename}.csv`, 'text/csv;charset=utf-8');
            }
        } else if (action === 'export-locmat' && cableLines().length) {
            // Fichier à importer dans Locmat : type de ligne, code article, quantité (tabulations).
            downloadFile(buildPreparationTsv(cableLines()), `${filename}.csv`, 'text/csv;charset=utf-8');
        } else if (action === 'clear-lines') {
            if (state.lines.size && window.confirm('Retirer toutes les lignes de cette liste ? Elles disparaîtront pour tout le monde.')) {
                state.lines.clear();
                render();
                try {
                    await request('clear', urls.clear, 'DELETE');
                } catch {
                    state.revision = -1;
                }
            }
        } else if (action === 'open-profile') {
            openProfile();
        } else if (action === 'close-profile') {
            profileDialog.close();
        } else if (action === 'fill-prepared-by') {
            const signature = storage.profileSignature(state.profile);
            if (!signature) {
                openProfile();
                return;
            }
            const input = $('[data-header-field="prepared_by"]');
            input.value = signature;
            input.dispatchEvent(new Event('input'));
        }
    });

    render();
    refreshStatus();
}

document.addEventListener('DOMContentLoaded', initPrepListEditor);
