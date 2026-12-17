// Listes de câblage — éditeur partagé (vanilla JS). On remplit les tableaux de câbles
// (une ligne par type, une colonne par longueur) ; chaque case est enregistrée aussitôt, et la
// page récupère toutes les 5 secondes ce que les autres postes ont changé.
import { setFamilyOrder } from './catalogue.js';
import { buildCableTables, cablesForLocmat, formatLength, quantitiesByItem, rowTotal, tableTotal, withFreeLines } from './cables.js';
import { buildPreparationTsv, downloadFile, exportFilename } from './export.js';
import { filtersForBrand, nearestByHue, searchGelFilters, sortListGels } from './gels.js';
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
    const gelFilters = data.gelFilters ?? [];
    const gelFormats = data.gelFormats ?? [];
    const consoTypes = data.consoTypes ?? [];
    const gelManufacturers = [...new Set(gelFilters.map((filter) => filter.manufacturer))];
    // Ordre des familles réglé dans l'admin : il range aussi les lignes du fichier Locmat.
    setFamilyOrder(data.familyOrder);

    const $ = (selector) => document.querySelector(selector);
    const syncStatus = $('[data-role="sync-status"]');

    const state = {
        revision: data.state.revision,
        header: { ...data.state.header },
        lines: new Map(data.state.lines.map((line) => [line.id, line])),
        gels: new Map((data.state.gels ?? []).map((gel) => [gel.id, gel])),
        profile: storage.loadProfile(),
        cableTab: null,
        hideEmptyCables: false,
        gelUi: {
            manufacturer: gelManufacturers[0] ?? null,
            range: null,
            mode: 'nuancier',
            filterId: null,
            wheelHue: null,
            query: '',
            formatId: gelFormats[0]?.id ?? null,
            quantity: 1,
            comment: '',
        },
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

    /** Tableaux courants : lignes libres dans « Autres », gélatines dans « Gelats ». */
    function currentTables() {
        const gels = sortListGels([...state.gels.values()]);
        return withFreeLines(cableTables, [...state.lines.values()])
            .map((table) => {
                if (table.value === 'gelats') {
                    return { ...table, gels };
                }
                if (table.value === 'conso') {
                    return { ...table, consoTypes };
                }
                return table;
            });
    }

    /** Onglet « Conso » : références rangées par type, avec une case de quantité par référence. */
    function renderConso(table, quantities) {
        const items = table.accessories.filter((item) => !state.hideEmptyCables || quantities.get(item.id));
        if (!items.length) {
            return `<p class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">${state.hideEmptyCables ? 'Aucune ligne remplie.' : 'Aucune référence Conso pour l\'instant.'}</p>`;
        }
        const order = new Map(consoTypes.map((type, index) => [type.name, index]));
        const groups = new Map();
        items.forEach((item) => {
            const name = item.cable.section || 'Conso';
            if (!groups.has(name)) {
                groups.set(name, []);
            }
            groups.get(name).push(item);
        });
        const sortedGroups = [...groups.entries()].sort(([a], [b]) => (order.get(a) ?? 9999) - (order.get(b) ?? 9999) || a.localeCompare(b, 'fr'));

        return `<div class="space-y-4">${sortedGroups.map(([name, groupItems]) => `<div class="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
            <div class="bg-slate-50 dark:bg-slate-900/60 px-4 py-2 text-xs font-bold uppercase tracking-wide text-orange-600 dark:text-orange-400">${escapeHtml(name)}</div>
            <div class="divide-y divide-slate-100 dark:divide-slate-700/60">
                ${groupItems.sort((a, b) => (a.cable.row || a.name).localeCompare(b.cable.row || b.name, 'fr', { numeric: true })).map((item) => `<div class="flex items-center justify-between gap-3 px-4 py-2">
                    <span class="min-w-0"><span class="block text-sm text-slate-800 dark:text-slate-100">${escapeHtml(item.cable.row || item.name)}${item.unavailable ? ' <span class="text-xs font-semibold text-amber-600">⚠ indispo</span>' : ''}</span><span class="block font-mono text-[11px] text-slate-400">${escapeHtml(item.reference)}</span></span>
                    ${cellInput(item, quantities.get(item.id) ?? 0)}
                </div>`).join('')}
            </div>
        </div>`).join('')}</div>`;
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

    function gelRanges(manufacturer = state.gelUi.manufacturer) {
        return [...new Set(gelFilters.filter((filter) => filter.manufacturer === manufacturer).map((filter) => filter.range))];
    }

    function ensureGelRange() {
        const ranges = gelRanges();
        if (!ranges.includes(state.gelUi.range)) {
            state.gelUi.range = ranges.length > 1 ? ranges[0] : (ranges[0] ?? null);
        }
    }

    function gelSwatch(filter, classes = 'h-5 w-5') {
        return `<span class="inline-block shrink-0 rounded border border-slate-300 dark:border-slate-600 ${classes}" style="background-color:${escapeHtml(filter.hex)}"></span>`;
    }

    function gelPickButton(filter, selected) {
        return `<button type="button" data-gel-pick="${filter.id}" class="flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition ${selected ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10' : 'border-slate-200 dark:border-slate-700 hover:border-orange-400'}">
            ${gelSwatch(filter)}
            <span class="min-w-0"><span class="block font-mono font-semibold text-slate-900 dark:text-white">${escapeHtml(filter.code)}</span><span class="block truncate text-slate-500 dark:text-slate-400">${escapeHtml(filter.name)}</span></span>
        </button>`;
    }

    function gelNumberResults(filters) {
        const query = state.gelUi.query.trim();
        if (!query) {
            return '<p class="text-sm text-slate-500 dark:text-slate-400">Tape un numéro ou un nom de couleur (ex. 106, R02, bleu).</p>';
        }
        const matches = searchGelFilters(filters, query);
        if (!matches.length) {
            return '<p class="text-sm text-slate-500 dark:text-slate-400">Aucune couleur trouvée.</p>';
        }
        return `<div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-auto" data-role="gel-number-results">${matches.map((filter) => gelPickButton(filter, filter.id === state.gelUi.filterId)).join('')}</div>`;
    }

    /** Onglet « Gelats » : choix fabricant, nuancier / roue / numéro, format, quantité, liste. */
    function renderGels(table) {
        ensureGelRange();
        const ui = state.gelUi;
        const ranges = gelRanges();
        const visible = filtersForBrand(gelFilters, ui.manufacturer, ui.range);
        const selected = visible.find((filter) => filter.id === ui.filterId) ?? null;
        const pickerInput = 'py-2 px-3 rounded-xl border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500';
        const modeButton = (mode, label) => `<button type="button" data-gel-mode="${mode}" data-selected="${ui.mode === mode}" class="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400 data-[selected=true]:bg-white data-[selected=true]:text-slate-900 data-[selected=true]:shadow-sm dark:data-[selected=true]:bg-slate-700 dark:data-[selected=true]:text-white">${label}</button>`;

        let picker;
        if (ui.mode === 'roue') {
            const hue = ui.wheelHue;
            const nearest = hue === null ? [] : nearestByHue(visible, hue, 24);
            const marker = hue === null ? '' : `<span class="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow" style="left:${(50 + 43 * Math.sin(hue * Math.PI / 180)).toFixed(2)}%;top:${(50 - 43 * Math.cos(hue * Math.PI / 180)).toFixed(2)}%;background:#0f172a"></span>`;
            picker = `<div class="flex flex-col sm:flex-row gap-4">
                <div class="relative shrink-0 mx-auto h-56 w-56 sm:mx-0">
                    <button type="button" data-gel-wheel class="block h-full w-full rounded-full ring-1 ring-slate-300 dark:ring-slate-600 cursor-crosshair" style="background: conic-gradient(from 0deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)" aria-label="Roue de couleur"></button>
                    ${marker}
                </div>
                <div class="flex-1 min-w-0 space-y-2">
                    <p class="text-xs text-slate-500 dark:text-slate-400">${hue === null ? 'Clique une teinte sur la roue pour voir les couleurs proches.' : 'Couleurs les plus proches de la teinte choisie :'}</p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-auto">${nearest.map((filter) => gelPickButton(filter, filter.id === ui.filterId)).join('')}</div>
                </div>
            </div>`;
        } else if (ui.mode === 'numero') {
            picker = `<div class="space-y-2">
                <input type="text" data-gel-query value="${escapeHtml(ui.query)}" maxlength="60" autocomplete="off" placeholder="Numéro ou nom de couleur (ex. 106, R02, bleu)" class="${pickerInput} w-full" aria-label="Rechercher une gélatine">
                <div data-role="gel-number-wrapper">${gelNumberResults(visible)}</div>
            </div>`;
        } else {
            picker = `<div class="space-y-2">
                <p class="text-xs text-slate-500 dark:text-slate-400">${visible.length} couleur${visible.length > 1 ? 's' : ''} · clique une pastille pour la choisir.</p>
                <div class="grid grid-cols-5 sm:grid-cols-8 gap-1.5 max-h-72 overflow-auto p-1" data-role="gel-nuancier">${visible.map((filter) => `<button type="button" data-gel-pick="${filter.id}" title="${escapeHtml(`${filter.code} · ${filter.name}`)}" class="aspect-square rounded-lg border ${filter.id === ui.filterId ? 'border-orange-500 ring-2 ring-orange-500 ring-offset-1 dark:ring-offset-slate-800' : 'border-slate-300 dark:border-slate-600 hover:ring-1 hover:ring-orange-400'}" style="background-color:${escapeHtml(filter.hex)}" aria-label="${escapeHtml(`${filter.code} ${filter.name}`)}"></button>`).join('')}</div>
            </div>`;
        }

        const fiche = selected
            ? `<div class="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                ${gelSwatch(selected, 'h-14 w-14 rounded-xl')}
                <div class="min-w-0">
                    <div class="font-semibold text-slate-900 dark:text-white">${escapeHtml(selected.code)} · ${escapeHtml(selected.name)}</div>
                    <div class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml([selected.manufacturer, selected.range, selected.hex, selected.transmission !== null ? `transmission ${selected.transmission} %` : null].filter(Boolean).join(' · '))}</div>
                    ${selected.description ? `<p class="mt-1 text-xs text-slate-600 dark:text-slate-300">${escapeHtml(selected.description)}</p>` : ''}
                </div>
            </div>`
            : '<p class="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 px-3 py-2 text-sm text-slate-500 dark:text-slate-400">Choisis une couleur dans le nuancier, sur la roue ou par son numéro.</p>';

        const formatOptions = gelFormats.map((format) => `<option value="${format.id}" ${format.id === ui.formatId ? 'selected' : ''}>${escapeHtml(format.label)}${format.size ? ` (${escapeHtml(format.size)})` : ''}</option>`).join('');
        const addForm = `<form data-role="gel-add-form" class="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_5.5rem_minmax(0,1fr)_auto] gap-2">
            <select data-gel-draft-format class="${pickerInput} w-full" aria-label="Format">${formatOptions}</select>
            <input type="number" data-gel-draft-quantity min="1" max="${MAX_QUANTITY}" value="${ui.quantity}" class="${pickerInput} w-full text-center font-bold tabular-nums" aria-label="Quantité">
            <input type="text" data-gel-draft-comment value="${escapeHtml(ui.comment)}" maxlength="120" placeholder="Commentaire" class="${pickerInput} w-full" aria-label="Commentaire">
            <button type="submit" class="px-4 py-2 rounded-xl text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-40" ${selected ? '' : 'disabled'}>Ajouter</button>
        </form>`;

        const gels = table.gels ?? [];
        const gelRows = gels.map((gel) => {
            const formatOptionsForGel = gelFormats.map((format) => `<option value="${format.id}" ${format.id === gel.formatId ? 'selected' : ''}>${escapeHtml(format.label)}${format.size ? ` (${escapeHtml(format.size)})` : ''}</option>`).join('');
            return `<div data-gel-row class="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2">
                ${gelSwatch(gel, 'h-6 w-6')}
                <span class="min-w-[9rem] flex-1"><span class="block text-sm font-semibold text-slate-900 dark:text-white">${escapeHtml(gel.code)} · ${escapeHtml(gel.name)}</span><span class="block text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml([gel.manufacturer, gel.range].filter(Boolean).join(' · '))}</span></span>
                <select data-gel-format="${gel.id}" class="${pickerInput} text-xs py-1.5" aria-label="Format">${formatOptionsForGel}</select>
                <input type="number" data-gel-quantity="${gel.id}" min="1" max="${MAX_QUANTITY}" value="${gel.quantity}" class="${pickerInput} w-16 py-1.5 text-center font-bold tabular-nums" aria-label="Quantité">
                <input type="text" data-gel-comment="${gel.id}" value="${escapeHtml(gel.comment ?? '')}" maxlength="120" placeholder="Commentaire" class="${pickerInput} w-36 py-1.5 text-xs" aria-label="Commentaire">
                <button type="button" data-gel-remove="${gel.id}" class="px-2 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300">Retirer</button>
            </div>`;
        }).join('');
        const listTotal = gels.reduce((sum, gel) => sum + (Number(gel.quantity) || 0), 0);

        return `<div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
                <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Fabricant</span>
                    ${gelManufacturers.map((manufacturer) => `<button type="button" data-gel-manufacturer="${escapeHtml(manufacturer)}" data-selected="${manufacturer === ui.manufacturer}" class="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 data-[selected=true]:bg-orange-500 data-[selected=true]:text-white border border-slate-200 dark:border-slate-700">${escapeHtml(manufacturer)}</button>`).join('')}
                </div>
                ${ranges.length > 1 ? `<div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Gamme</span>
                    ${ranges.map((range) => `<button type="button" data-gel-range="${escapeHtml(range)}` + `" data-selected="${range === ui.range}" class="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 data-[selected=true]:bg-white data-[selected=true]:text-slate-900 data-[selected=true]:shadow-sm dark:data-[selected=true]:bg-slate-700 dark:data-[selected=true]:text-white border border-slate-200 dark:border-slate-700">${escapeHtml(range)}</button>`).join('')}
                </div>` : ''}
                <div class="flex flex-wrap gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 p-1 w-fit max-w-full">
                    ${modeButton('nuancier', 'Nuancier')}${modeButton('roue', 'Roue de couleur')}${modeButton('numero', 'N°')}
                </div>
                ${picker}
                ${fiche}
                ${addForm}
            </div>
            <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
                <h4 class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Gélatines de la liste${gels.length ? ` · ${listTotal}` : ''}</h4>
                ${gels.length ? `<div class="space-y-2">${gelRows}</div>` : '<p class="text-sm text-slate-500 dark:text-slate-400">Aucune gélatine pour l\'instant : choisis une couleur et un format, puis clique sur Ajouter.</p>'}
            </div>
        </div>`;
    }

    /** Onglet « Résumé » : tous les articles saisis, regroupés par onglet. */
    function renderSummary(tables) {
        const sections = tables.map((table) => {
            let rows = [];
            if (table.value === 'gelats') {
                rows = (table.gels ?? []).map((gel) => ({
                    title: `${gel.code} · ${gel.name}`,
                    detail: [gel.manufacturer, gel.range, gel.formatLabel, gel.formatSize].filter(Boolean).join(' · '),
                    comment: gel.comment,
                    quantity: gel.quantity,
                }));
            } else if (table.value === 'autres') {
                rows = (table.freeLines ?? []).map((line) => ({
                    title: line.name,
                    detail: '',
                    comment: line.comment,
                    quantity: line.quantity,
                }));
            } else {
                rows = [...state.lines.values()]
                    .filter((line) => line.itemId && table.itemIds.has(line.itemId))
                    .sort((a, b) => (a.reference ?? '').localeCompare(b.reference ?? '', 'fr', { numeric: true })
                        || a.name.localeCompare(b.name, 'fr'))
                    .map((line) => ({
                        title: line.name,
                        detail: line.reference,
                        comment: line.comment,
                        quantity: line.quantity,
                    }));
            }
            return { label: table.label, rows, total: rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0) };
        }).filter((section) => section.rows.length);

        const total = sections.reduce((sum, section) => sum + section.total, 0);
        const rowCount = sections.reduce((sum, section) => sum + section.rows.length, 0);
        const countLabel = (value, singular, plural) => `${value} ${value === 1 ? singular : plural}`;

        return `<div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3">
                <div>
                    <h3 class="font-semibold text-slate-900 dark:text-white">Résumé de la liste</h3>
                    <p class="text-xs text-slate-500 dark:text-slate-400">Tous les articles saisis, tous onglets confondus.</p>
                </div>
                <span class="rounded-full bg-orange-100 dark:bg-orange-500/15 px-3 py-1 text-sm font-semibold text-orange-700 dark:text-orange-300">${countLabel(total, 'article', 'articles')} · ${countLabel(rowCount, 'ligne', 'lignes')}</span>
            </div>
            ${sections.length ? sections.map((section) => `<div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
                <div class="flex items-center justify-between gap-2 bg-orange-50 dark:bg-orange-500/10 px-4 py-2">
                    <h4 class="text-xs font-bold uppercase tracking-wide text-orange-700 dark:text-orange-300">${escapeHtml(section.label)}</h4>
                    <span class="text-sm font-bold tabular-nums text-slate-900 dark:text-white">${section.total}</span>
                </div>
                <ul class="divide-y divide-slate-100 dark:divide-slate-700/60">
                    ${section.rows.map((row) => `<li class="flex items-start justify-between gap-3 px-4 py-2">
                        <div class="min-w-0">
                            <div class="text-sm font-medium text-slate-800 dark:text-slate-100">${escapeHtml(row.title)}</div>
                            ${row.detail || row.comment ? `<div class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(row.detail)}${row.detail && row.comment ? ' — ' : ''}${row.comment ? escapeHtml(row.comment) : ''}</div>` : ''}
                        </div>
                        <span class="shrink-0 min-w-[2.5rem] text-right text-sm font-bold tabular-nums text-slate-900 dark:text-white">${row.quantity}</span>
                    </li>`).join('')}
                </ul>
            </div>`).join('') : '<p class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Aucune ligne pour l\'instant : ajoute des articles dans les onglets.</p>'}
        </div>`;
    }

    function renderCables() {
        const tables = currentTables();
        const quantities = quantitiesByItem([...state.lines.values()]);
        const totals = new Map(tables.map((candidate) => [candidate.value, tableTotal(candidate, quantities)]));
        const isSummary = state.cableTab === 'resume';
        const table = isSummary ? null : tables.find((candidate) => candidate.value === state.cableTab) ?? tables[0];

        const tabButton = (value, label, selected, total = 0) => `<button type="button" data-cable-tab="${value}" data-selected="${selected}" class="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 dark:text-slate-400 data-[selected=true]:bg-white data-[selected=true]:text-slate-900 data-[selected=true]:shadow-sm dark:data-[selected=true]:bg-slate-700 dark:data-[selected=true]:text-white">${escapeHtml(label)}${total ? ` · <span class="text-orange-600 dark:text-orange-400" data-cable-tab-total="${value}">${total}</span>` : `<span data-cable-tab-total="${value}"></span>`}</button>`;

        $('[data-role="cable-tabs"]').innerHTML = tabButton('resume', 'Résumé', isSummary, [...totals.values()].reduce((sum, total) => sum + total, 0))
            + tables.map((candidate) => tabButton(candidate.value, candidate.label, candidate === table, totals.get(candidate.value))).join('');

        if (isSummary) {
            cableTablesContainer.innerHTML = renderSummary(tables);
            return;
        }

        if (table.value === 'autres') {
            cableTablesContainer.innerHTML = renderAutres(table);
            return;
        }

        if (table.value === 'conso') {
            const activeItem = document.activeElement?.dataset?.cableItem;
            cableTablesContainer.innerHTML = renderConso(table, quantities);
            if (activeItem) {
                cableTablesContainer.querySelector(`[data-cable-item="${activeItem}"]`)?.focus();
            }
            return;
        }

        if (table.value === 'gelats') {
            cableTablesContainer.innerHTML = renderGels(table);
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

    // ---------------------------------------------------------------- Gélatines

    function activeGelFilters() {
        ensureGelRange();
        return filtersForBrand(gelFilters, state.gelUi.manufacturer, state.gelUi.range);
    }

    cableTablesContainer.addEventListener('click', async (event) => {
        const manufacturer = event.target.closest('[data-gel-manufacturer]');
        if (manufacturer) {
            state.gelUi.manufacturer = manufacturer.dataset.gelManufacturer;
            state.gelUi.range = null;
            state.gelUi.filterId = null;
            state.gelUi.wheelHue = null;
            ensureGelRange();
            renderCables();
            return;
        }

        const range = event.target.closest('[data-gel-range]');
        if (range) {
            state.gelUi.range = range.dataset.gelRange;
            state.gelUi.filterId = null;
            state.gelUi.wheelHue = null;
            renderCables();
            return;
        }

        const mode = event.target.closest('[data-gel-mode]');
        if (mode) {
            state.gelUi.mode = mode.dataset.gelMode;
            renderCables();
            return;
        }

        const wheel = event.target.closest('[data-gel-wheel]');
        if (wheel) {
            const rect = wheel.getBoundingClientRect();
            const dx = event.clientX - (rect.left + rect.width / 2);
            const dy = event.clientY - (rect.top + rect.height / 2);
            state.gelUi.wheelHue = Math.round((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360);
            renderCables();
            return;
        }

        const pick = event.target.closest('[data-gel-pick]');
        if (pick) {
            state.gelUi.filterId = Number(pick.dataset.gelPick);
            renderCables();
            return;
        }

        const remove = event.target.closest('[data-gel-remove]');
        if (remove) {
            const id = Number(remove.dataset.gelRemove);
            if (!window.confirm('Retirer cette gélatine ?')) {
                return;
            }
            state.gels.delete(id);
            render();
            try {
                await request(`remove-gel:${id}`, urls.gel.replace('__GEL__', id), 'DELETE');
            } catch {
                state.revision = -1;
                refreshStatus();
            }
        }
    });

    cableTablesContainer.addEventListener('input', (event) => {
        const query = event.target.closest('[data-gel-query]');
        if (query) {
            state.gelUi.query = query.value;
            const wrapper = cableTablesContainer.querySelector('[data-role="gel-number-wrapper"]');
            if (wrapper) {
                wrapper.innerHTML = gelNumberResults(activeGelFilters());
            }
            return;
        }

        const draftQuantity = event.target.closest('[data-gel-draft-quantity]');
        if (draftQuantity) {
            state.gelUi.quantity = draftQuantity.value;
            return;
        }

        const draftComment = event.target.closest('[data-gel-draft-comment]');
        if (draftComment) {
            state.gelUi.comment = draftComment.value;
        }
    });

    cableTablesContainer.addEventListener('change', async (event) => {
        const draftFormat = event.target.closest('[data-gel-draft-format]');
        if (draftFormat) {
            state.gelUi.formatId = Number(draftFormat.value);
            return;
        }

        const formatSelect = event.target.closest('[data-gel-format]');
        if (formatSelect) {
            const id = Number(formatSelect.dataset.gelFormat);
            const gel = state.gels.get(id);
            if (!gel) {
                return;
            }
            const gelFormatId = Number(formatSelect.value);
            try {
                const response = await request(`gel:${id}:format`, urls.gel.replace('__GEL__', id), 'PATCH', { gel_format_id: gelFormatId });
                state.gels.set(id, response.gel);
                render();
            } catch {
                state.revision = -1;
                refreshStatus();
            }
            return;
        }

        const quantityInput = event.target.closest('[data-gel-quantity]');
        if (quantityInput) {
            const id = Number(quantityInput.dataset.gelQuantity);
            const gel = state.gels.get(id);
            if (!gel) {
                return;
            }
            const quantity = Math.min(MAX_QUANTITY, Math.max(1, Math.round(Number(quantityInput.value) || 1)));
            quantityInput.value = quantity;
            if (quantity === gel.quantity) {
                return;
            }
            gel.quantity = quantity;
            try {
                const response = await request(`gel:${id}:quantity`, urls.gel.replace('__GEL__', id), 'PATCH', { quantity });
                state.gels.set(id, response.gel);
                render();
            } catch {
                state.revision = -1;
                refreshStatus();
            }
            return;
        }

        const commentInput = event.target.closest('[data-gel-comment]');
        if (commentInput) {
            const id = Number(commentInput.dataset.gelComment);
            const gel = state.gels.get(id);
            if (!gel) {
                return;
            }
            const comment = commentInput.value.trim();
            if ((gel.comment ?? '') === comment) {
                return;
            }
            gel.comment = comment;
            try {
                const response = await request(`gel:${id}:comment`, urls.gel.replace('__GEL__', id), 'PATCH', { comment: comment || null });
                state.gels.set(id, response.gel);
                render();
            } catch {
                state.revision = -1;
                refreshStatus();
            }
        }
    });

    cableTablesContainer.addEventListener('submit', async (event) => {
        const form = event.target.closest('[data-role="gel-add-form"]');
        if (!form) {
            return;
        }
        event.preventDefault();
        if (!state.gelUi.filterId || !state.gelUi.formatId) {
            return;
        }
        const quantity = Math.min(MAX_QUANTITY, Math.max(1, Math.round(Number(state.gelUi.quantity) || 1)));
        const comment = String(state.gelUi.comment ?? '').trim();
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
            const response = await request(`add-gel:${Date.now()}`, urls.gels, 'POST', {
                gel_filter_id: state.gelUi.filterId,
                gel_format_id: state.gelUi.formatId,
                quantity,
                comment: comment || null,
            });
            state.gels.set(response.gel.id, response.gel);
            state.gelUi.comment = '';
            state.gelUi.quantity = 1;
            render();
        } catch {
            state.revision = -1;
            refreshStatus();
        } finally {
            button.disabled = false;
        }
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
        state.gels = new Map((remote.gels ?? []).map((gel) => [gel.id, gel]));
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
            if ((state.lines.size || state.gels.size) && window.confirm('Retirer toutes les lignes et gélatines de cette liste ? Elles disparaîtront pour tout le monde.')) {
                state.lines.clear();
                state.gels.clear();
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
