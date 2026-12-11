// Rack Builder — interactivité (vanilla JS) : projet multi-racks, bibliothèque, glisser-déposer,
// faces avant/arrière, options (profondeur, lignes électriques, fréquences), exports et partage.
// Toutes les options sont facultatives : sans elles, l'outil reste un simple plan de rack.
import {
    CABLE_TYPES,
    canPlace,
    clampRackUnits,
    computePowerLines,
    computeSummary,
    depthConflicts,
    depthIssues,
    deviceName,
    estimateCabling,
    findFreeSlot,
    findNextSlot,
    formatPosition,
    frequencyIssues,
    frequencyRows,
    groupMaterial,
    hasRadioChannels,
    isUnavailable,
    mountOf,
    overflowingItems,
    powerIssues,
    UNAVAILABLE_MESSAGE,
} from './logic.js';
import { pointToSlot, renderRackSvg } from './svg.js';
import { deletePreset, getPresets, loadDraft, loadPreset, saveDraft, savePreset, updatePreset } from './storage.js';
import { formatLinePower, formatPower, formatWeight, generateProjectPdf } from './pdf.js';
import { downloadRackPng } from './image.js';
import {
    buildShareUrl,
    clearShareFragment,
    createProject,
    createRack,
    duplicateRack,
    generateId,
    normalizeProject,
    readSharedProject,
    serializeProject,
} from './project.js';
import { buildRackFromTemplate, TEMPLATES } from './templates.js';

const DRAG_THRESHOLD_PX = 4;
const FACE_LABELS = { front: 'face avant', rear: 'face arrière' };
const SHARE_URL_SOFT_LIMIT = 8000;

function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value ?? '';
    return div.innerHTML;
}

function field(name) {
    return document.querySelector(`[data-field="${name}"]`);
}

function sizeLabel(device) {
    return `${device.rackUnits}U${device.halfWidth ? ' ½' : ''}`;
}

// --- Fenêtre de confirmation -----------------------------------------------------------

let resolvePendingConfirmation = null;

/** Ferme la fenêtre de confirmation et transmet la réponse (sans dépendre de l'événement `close`, différé par certains navigateurs). */
function finishConfirmation(confirmed) {
    const dialog = document.querySelector('[data-role="confirm-dialog"]');
    const resolve = resolvePendingConfirmation;

    resolvePendingConfirmation = null;
    if (dialog?.open) {
        dialog.close();
    }

    resolve?.(confirmed);
}

/**
 * Fenêtre de confirmation "Continuer / Annuler" (remplace window.confirm).
 * Résout `true` sur Continuer, `false` sur Annuler, Échap ou clic hors de la fenêtre.
 */
function askConfirmation(message, { title = 'Confirmation', confirmLabel = 'Continuer', danger = false } = {}) {
    const dialog = document.querySelector('[data-role="confirm-dialog"]');
    if (!dialog || typeof dialog.showModal !== 'function') {
        return Promise.resolve(window.confirm(message));
    }

    finishConfirmation(false);

    dialog.querySelector('[data-result="confirm-title"]').textContent = title;
    dialog.querySelector('[data-result="confirm-message"]').textContent = message;

    const confirmButton = dialog.querySelector('[data-action="confirm-continue"]');
    confirmButton.textContent = confirmLabel;
    confirmButton.dataset.danger = danger ? 'true' : 'false';

    return new Promise((resolve) => {
        resolvePendingConfirmation = resolve;
        dialog.showModal();
        confirmButton.focus();
    });
}

function initConfirmDialog() {
    const dialog = document.querySelector('[data-role="confirm-dialog"]');
    if (!dialog) {
        return;
    }

    dialog.querySelector('[data-action="confirm-continue"]').addEventListener('click', () => finishConfirmation(true));
    dialog.querySelector('[data-action="confirm-cancel"]').addEventListener('click', () => finishConfirmation(false));
    dialog.addEventListener('cancel', () => finishConfirmation(false));
    // Filet de sécurité si la fenêtre est fermée autrement ; ignoré si une nouvelle confirmation est déjà ouverte.
    dialog.addEventListener('close', () => {
        if (!dialog.open) {
            finishConfirmation(false);
        }
    });
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
            finishConfirmation(false);
        }
    });
}

// --- Outil ------------------------------------------------------------------------------

async function initRackBuilder() {
    const dataElement = document.querySelector('[data-role="rack-builder-data"]');
    if (!dataElement) {
        return;
    }

    initConfirmDialog();

    const { devices, categories } = JSON.parse(dataElement.textContent);
    const devicesById = new Map(devices.map((device) => [device.id, device]));

    const libraryList = document.querySelector('[data-role="library-list"]');
    const faceContainers = Array.from(document.querySelectorAll('[data-face-container]'));
    const rackViews = document.querySelector('[data-role="rack-views"]');
    const viewOptions = document.querySelector('[data-role="view-options"]');
    const rackTabs = document.querySelector('[data-role="rack-tabs"]');
    const addMenuButton = document.querySelector('[data-action="rack-add-menu"]');
    const addMenu = document.querySelector('[data-role="rack-add-options"]');
    const selectionPanel = document.querySelector('[data-role="selection-panel"]');
    const warningBanner = document.querySelector('[data-role="warning-banner"]');
    const warningMessage = document.querySelector('[data-role="warning-message"]');
    const issuesBox = document.querySelector('[data-role="issues"]');
    const materialList = document.querySelector('[data-role="material-list"]');
    const powerSection = document.querySelector('[data-role="power-section"]');
    const frequencySection = document.querySelector('[data-role="frequency-section"]');
    const frequencyList = document.querySelector('[data-role="frequency-list"]');
    const pdfButton = document.querySelector('[data-action="generate-pdf"]');
    const pngButton = document.querySelector('[data-action="export-png"]');
    const shareButton = document.querySelector('[data-action="share-link"]');
    const shareFeedback = document.querySelector('[data-role="share-feedback"]');
    const clearButton = document.querySelector('[data-action="clear-rack"]');
    const mountButton = document.querySelector('[data-action="selection-mount"]');

    const projectNameInput = field('project-name');
    const projectCommentInput = field('project-comment');
    const nameInput = field('rack-name');
    const unitsInput = field('rack-units');
    const depthInput = field('rack-depth');
    const linesInput = field('rack-power-lines');
    const labelInput = field('selection-label');
    const lineSelect = field('selection-line');

    let project = createProject();
    let selectedUid = null;
    let preview = null;
    let libraryDrag = null; // { device } pendant un glisser depuis la bibliothèque
    let pointerDrag = null; // { uid, pointerId, startX, startY, grabOffset, moved }

    const rack = () => project.racks.find((candidate) => candidate.id === project.activeRackId) ?? project.racks[0];
    const persist = () => saveDraft(serializeProject(project));

    // --- Vérifications ------------------------------------------------------------------

    function currentIssues() {
        return [...depthIssues(rack()), ...powerIssues(rack()), ...frequencyIssues(project.racks)];
    }

    // --- Rendu ------------------------------------------------------------------------

    function showWarning(message) {
        warningMessage.textContent = message ?? '';
        warningBanner.classList.toggle('hidden', !message);
    }

    function renderRacks() {
        const issueUids = new Set(currentIssues().flatMap((issue) => issue.uids));

        faceContainers.forEach((container) => {
            container.innerHTML = renderRackSvg({
                rackUnits: rack().rackUnits,
                items: rack().items,
                face: container.dataset.faceContainer,
                selectedUid,
                preview,
                issueUids,
            });
        });
    }

    function renderIssues() {
        const issues = currentIssues();
        issuesBox.classList.toggle('hidden', issues.length === 0);
        document.querySelector('[data-role="issues-list"]').innerHTML = issues
            .map((issue) => `<li>${escapeHtml(issue.message)}</li>`)
            .join('');
    }

    function renderTabs() {
        const deletable = project.racks.length > 1;

        rackTabs.innerHTML = project.racks.map((candidate) => {
            const active = candidate.id === rack().id;
            const id = escapeHtml(candidate.id);
            const name = escapeHtml(candidate.name || 'Rack');

            // Onglet + petite croix de suppression accolée (absente s'il ne reste qu'un rack).
            return `<div class="inline-flex">
                <button type="button" data-rack-id="${id}" data-selected="${active}"
                    class="option-button !px-3 !py-2 text-xs ${deletable ? '!rounded-r-none' : ''}">${name} <span class="opacity-70">${candidate.rackUnits}U</span></button>
                ${deletable ? `<button type="button" data-rack-remove="${id}" data-selected="${active}" title="Supprimer ${name}" aria-label="Supprimer ${name}"
                    class="option-button !px-2 !py-2 text-xs !rounded-l-none !border-l-0">✕</button>` : ''}
            </div>`;
        }).join('');
    }

    function renderRackFields() {
        const current = rack();
        const setIfIdle = (input, value) => {
            if (document.activeElement !== input) {
                input.value = value ?? '';
            }
        };

        setIfIdle(projectNameInput, project.name);
        setIfIdle(projectCommentInput, project.comment);
        setIfIdle(nameInput, current.name);
        setIfIdle(unitsInput, current.rackUnits);
        setIfIdle(depthInput, current.depthMm ?? '');
        setIfIdle(linesInput, current.powerLines || '');
        document.querySelector('[data-action="rack-delete"]').disabled = project.racks.length < 2;
    }

    function renderSelection() {
        const item = rack().items.find((candidate) => candidate.uid === selectedUid);
        selectionPanel.classList.toggle('hidden', !item);
        document.querySelector('[data-role="selection-empty"]').classList.toggle('hidden', Boolean(item));

        if (!item) {
            return;
        }

        const { rackUnits, items, powerLines } = rack();
        const mount = mountOf(item);
        const otherMount = mount === 'front' ? 'rear' : 'front';

        document.querySelector('[data-result="selection-name"]').textContent = deviceName(item.device);
        document.querySelector('[data-result="selection-position"]').textContent =
            `${formatPosition(item)} · ${sizeLabel(item.device)} · fixé en ${FACE_LABELS[mount]}`;

        if (document.activeElement !== labelInput) {
            labelInput.value = item.label ?? '';
        }

        mountButton.textContent = mount === 'front' ? 'Passer en face arrière' : 'Passer en face avant';
        mountButton.disabled = !canPlace(rackUnits, items, item.device, item.u, item.side, item.uid, otherMount);

        document.querySelector('[data-action="selection-up"]').disabled = findNextSlot(rackUnits, items, item, -1) === null;
        document.querySelector('[data-action="selection-down"]').disabled = findNextSlot(rackUnits, items, item, 1) === null;
        document.querySelector('[data-action="selection-side"]').disabled = !item.device.halfWidth
            || !canPlace(rackUnits, items, item.device, item.u, item.side === 'left' ? 'right' : 'left', item.uid, mount);
        document.querySelector('[data-action="selection-duplicate"]').disabled =
            findFreeSlot(rackUnits, items, item.device, null, mount) === null;

        document.querySelector('[data-role="selection-line-field"]').classList.toggle('hidden', powerLines < 1);
        lineSelect.innerHTML = [
            '<option value="">Non assignée</option>',
            ...Array.from({ length: powerLines }, (_, index) => `<option value="${index + 1}">Ligne ${index + 1}</option>`),
        ].join('');
        lineSelect.value = item.powerLine ? String(item.powerLine) : '';
    }

    function renderResults() {
        const current = rack();
        const summary = computeSummary(current.rackUnits, current.items);
        const setResult = (name, value) => {
            document.querySelector(`[data-result="${name}"]`).textContent = value;
        };

        setResult('rack-title', `${current.name || 'Rack'} · ${current.rackUnits}U`);
        setResult('used-units', `${summary.usedUnits}U`);
        setResult('free-units', `${summary.freeUnits}U`);
        setResult('device-count', String(summary.deviceCount));
        setResult('weight', formatWeight(summary));
        setResult('power', formatPower(summary));
        setResult('depth', summary.maxDepthMm ? `${summary.maxDepthMm} mm` : '–');

        document.querySelector('[data-role="missing-data-note"]').classList.toggle(
            'hidden',
            summary.deviceCount === 0 || (summary.missingWeight === 0 && summary.missingPower === 0),
        );

        const groups = groupMaterial(current.items);
        materialList.innerHTML = groups.length
            ? groups.map((group) => `
                <tr>
                    <td class="px-4 py-2.5 text-right font-semibold">${group.quantity}</td>
                    <td class="px-4 py-2.5">${escapeHtml(deviceName(group.device))}${isUnavailable(group.device) ? ` <span class="ml-1 text-xs font-semibold text-amber-600 dark:text-amber-400" title="${escapeHtml(UNAVAILABLE_MESSAGE)}">⚠ Indisponible</span>` : ''}</td>
                    <td class="px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">${sizeLabel(group.device)}</td>
                </tr>`).join('')
            : '<tr><td colspan="3" class="px-4 py-6 text-center text-slate-500 dark:text-slate-400">Le rack est vide.</td></tr>';

        const projectIsEmpty = project.racks.every((candidate) => candidate.items.length === 0);
        pdfButton.disabled = projectIsEmpty;
        shareButton.disabled = projectIsEmpty;
        pngButton.disabled = current.items.length === 0;
        clearButton.disabled = current.items.length === 0;
    }

    function renderPower() {
        const current = rack();
        powerSection.classList.toggle('hidden', current.powerLines < 1);
        if (current.powerLines < 1) {
            return;
        }

        const { lines, unassigned } = computePowerLines(current);
        const rows = [...lines, ...(unassigned.deviceCount ? [unassigned] : [])];

        document.querySelector('[data-role="power-list"]').innerHTML = rows.map((line) => {
            const percent = Math.round(line.loadRatio * 100);
            const barColor = line.overloaded ? 'bg-red-500' : percent >= 80 ? 'bg-amber-500' : 'bg-emerald-500';
            const gauge = line.number
                ? `<div class="flex items-center gap-2"><div class="h-2 flex-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden"><div class="h-full ${barColor}" style="width:${Math.min(100, percent)}%"></div></div><span class="w-10 text-right text-xs ${line.overloaded ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-slate-500 dark:text-slate-400'}">${percent} %</span></div>`
                : '<span class="text-xs text-slate-500 dark:text-slate-400">À assigner (panneau de l\'appareil)</span>';

            return `<tr>
                <td class="px-4 py-2.5 font-medium">${line.number ? `Ligne ${line.number}` : 'Non assignés'}</td>
                <td class="px-4 py-2.5 text-right">${line.deviceCount}</td>
                <td class="px-4 py-2.5 text-right">${formatLinePower(line)}</td>
                <td class="px-4 py-2.5 text-right">${line.amps.toFixed(1).replace('.', ',')} A</td>
                <td class="px-4 py-2.5">${gauge}</td>
            </tr>`;
        }).join('');
    }

    function renderFrequencies() {
        const rows = frequencyRows(project.racks);
        const multipleRacks = project.racks.length > 1;
        frequencySection.classList.toggle('hidden', rows.length === 0);

        const input = (row, name, placeholder, extra = '') => `<input type="text" data-rf-uid="${escapeHtml(row.item.uid)}" data-rf-index="${row.index}" data-rf-field="${name}"
            value="${escapeHtml(row[name])}" placeholder="${placeholder}" ${extra}
            class="w-full min-w-0 py-1.5 px-2 rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white text-sm focus:border-orange-500 focus:ring-orange-500">`;

        frequencyList.innerHTML = rows.map((row) => `<tr>
            <td class="px-3 py-2 whitespace-nowrap">${multipleRacks ? `<span class="text-slate-500 dark:text-slate-400">${escapeHtml(row.rack.name)} · </span>` : ''}${escapeHtml(deviceName(row.item.device))} <span class="text-slate-500 dark:text-slate-400">${formatPosition(row.item)}</span></td>
            <td class="px-3 py-2 whitespace-nowrap text-slate-500 dark:text-slate-400">CH ${row.index + 1}</td>
            <td class="px-3 py-2">${input(row, 'name', 'Chant lead', 'maxlength="30"')}</td>
            <td class="px-3 py-2 w-32">${input(row, 'frequency', '518.200', 'inputmode="decimal" maxlength="12"')}</td>
            <td class="px-3 py-2 w-24">${input(row, 'group', 'G1', 'maxlength="12"')}</td>
        </tr>`).join('');
    }

    function renderCabling() {
        const totals = estimateCabling(rack().items);
        document.querySelector('[data-role="cabling-list"]').innerHTML = CABLE_TYPES.map((type) => `
            <div class="p-4 bg-white dark:bg-slate-800">
                <div class="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">${escapeHtml(type.label)}</div>
                <div class="mt-1 text-2xl font-bold text-slate-900 dark:text-white">${totals[type.key]}</div>
            </div>`).join('');
    }

    /** Re-rend tout ; `save` enregistre aussi le brouillon (désactivé pendant une simple sélection). */
    function render({ save = true } = {}) {
        renderTabs();
        renderRackFields();
        renderRacks();
        renderIssues();
        renderSelection();
        renderResults();
        renderPower();
        renderFrequencies();
        renderCabling();

        if (save) {
            persist();
        }
    }

    function renderLibrary() {
        const query = field('library-search').value.trim().toLowerCase();
        const category = field('library-category').value;

        const matches = devices.filter((device) => {
            if (category && device.category !== category) {
                return false;
            }

            const haystack = `${device.brand} ${device.model} ${device.description ?? ''}`.toLowerCase();
            return query.split(/\s+/).every((word) => haystack.includes(word));
        });

        if (matches.length === 0) {
            libraryList.innerHTML = '<p class="py-6 text-center text-sm text-slate-500 dark:text-slate-400">Aucun appareil trouvé.</p>';
            return;
        }

        libraryList.innerHTML = categories
            .map(({ value, label }) => {
                const group = matches.filter((device) => device.category === value);
                if (group.length === 0) {
                    return '';
                }

                return `
                    <div>
                        <div class="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">${escapeHtml(label)}</div>
                        <div class="space-y-1.5">
                            ${group.map((device) => `
                                <div draggable="true" data-device-id="${device.id}"
                                    class="group flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 cursor-grab active:cursor-grabbing hover:border-orange-400 dark:hover:border-orange-500 transition">
                                    <span class="h-7 w-2 shrink-0 rounded-sm ring-1 ring-black/20" style="background-color:${escapeHtml(device.color)}"></span>
                                    <div class="min-w-0 flex-1">
                                        <div class="flex items-center gap-1.5 min-w-0">
                                            <span class="truncate text-sm font-medium text-slate-900 dark:text-white">${escapeHtml(deviceName(device))}</span>
                                            ${isUnavailable(device) ? `<span class="shrink-0 rounded-full bg-amber-50 dark:bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400" title="${escapeHtml(UNAVAILABLE_MESSAGE)}">⚠ Indisponible</span>` : ''}
                                        </div>
                                        <div class="truncate text-xs text-slate-500 dark:text-slate-400">${sizeLabel(device)}${device.description ? ` · ${escapeHtml(device.description)}` : ''}</div>
                                    </div>
                                    <button type="button" data-action="library-add" data-device-id="${device.id}"
                                        aria-label="Ajouter ${escapeHtml(deviceName(device))} au rack"
                                        class="shrink-0 h-8 w-8 rounded-lg text-lg font-semibold leading-none text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-500/10 transition">+</button>
                                </div>`).join('')}
                        </div>
                    </div>`;
            })
            .join('');
    }

    function renderAddMenu() {
        const option = (action, value, label, hint) => `<button type="button" data-${action}="${escapeHtml(value)}"
            class="block w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition">
            ${escapeHtml(label)}${hint ? `<span class="block text-xs text-slate-500 dark:text-slate-400">${escapeHtml(hint)}</span>` : ''}</button>`;

        addMenu.innerHTML = option('new-rack', 'empty', 'Rack vide', '12U, à remplir')
            + '<div class="my-1 border-t border-slate-200 dark:border-slate-700"></div>'
            + '<div class="px-4 pt-1 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Modèles</div>'
            + TEMPLATES.map((template) => option('template', template.id, template.name, `${template.rackUnits}U, modifiable ensuite`)).join('');
    }

    // --- Actions sur le rack ------------------------------------------------------------

    /**
     * Demande confirmation si la position partage un U avec un appareil fixé sur l'autre face.
     * Renvoie true si on peut placer (aucun conflit, ou l'utilisateur a choisi Continuer).
     */
    async function confirmDepthConflicts(device, u, mount, exceptUid = null) {
        const conflicts = depthConflicts(rack().items, device, u, mount, exceptUid);
        if (conflicts.length === 0) {
            return true;
        }

        const otherFace = FACE_LABELS[mount === 'front' ? 'rear' : 'front'];
        const names = conflicts.map((item) => `${deviceName(item.device)} (${formatPosition(item)})`).join(', ');

        return askConfirmation(
            `${names} est déjà fixé en ${otherFace} sur ce U. Vérifie que la profondeur du rack permet d'installer ${deviceName(device)} en ${FACE_LABELS[mount]}.`,
            { title: 'Appareil déjà présent de l\'autre côté' },
        );
    }

    /**
     * Premier emplacement libre : de préférence sans rien de l'autre côté du rack,
     * sinon le premier libre sur la face demandée.
     */
    function findBestSlot(device, mount) {
        const { rackUnits, items } = rack();
        const bothFacesBusy = items.map((item) => ({ ...item, mount }));

        return findFreeSlot(rackUnits, bothFacesBusy, device, null, mount)
            ?? findFreeSlot(rackUnits, items, device, null, mount);
    }

    async function addDevice(device, slot = null, mount = 'front') {
        const target = slot ?? findBestSlot(device, mount);
        if (!target) {
            showWarning(`Plus de place libre en ${FACE_LABELS[mount]} pour ${deviceName(device)} (${sizeLabel(device)}).`);
            return;
        }

        if (!(await confirmDepthConflicts(device, target.u, mount))) {
            return;
        }

        const item = {
            uid: generateId('item'),
            device: { ...device },
            u: target.u,
            side: device.halfWidth ? target.side : null,
            mount,
            label: '',
            powerLine: null,
            rf: [],
        };

        rack().items.push(item);
        selectedUid = item.uid;
        showWarning(null);
        render();
    }

    function selectedItem() {
        return rack().items.find((item) => item.uid === selectedUid) ?? null;
    }

    function removeSelected() {
        if (!selectedUid) {
            return;
        }

        rack().items = rack().items.filter((item) => item.uid !== selectedUid);
        selectedUid = null;
        render();
    }

    async function moveItem(item, u, side, mount) {
        if (!(await confirmDepthConflicts(item.device, u, mount, item.uid))) {
            return;
        }

        item.u = u;
        item.side = side;
        item.mount = mount;
        render();
    }

    function moveSelected(direction) {
        const item = selectedItem();
        const target = item ? findNextSlot(rack().rackUnits, rack().items, item, direction) : null;

        if (target !== null) {
            moveItem(item, target, item.side, mountOf(item));
        }
    }

    async function setRackUnits(value) {
        const current = rack();
        const rackUnits = clampRackUnits(value);
        if (rackUnits === null || rackUnits === current.rackUnits) {
            unitsInput.value = current.rackUnits;
            return;
        }

        // Les appareils qui ne tiennent plus sont replacés au premier U libre de leur face, sinon retirés (après confirmation).
        const nextItems = current.items.filter((item) => item.u + item.device.rackUnits - 1 <= rackUnits);
        const displaced = overflowingItems(rackUnits, current.items);
        const removed = [];

        displaced.forEach((item) => {
            const slot = findFreeSlot(rackUnits, nextItems, item.device, null, mountOf(item));
            if (slot) {
                nextItems.push({ ...item, u: slot.u, side: item.device.halfWidth ? slot.side : null });
            } else {
                removed.push(item);
            }
        });

        if (removed.length > 0) {
            const names = removed.map((item) => deviceName(item.device)).join(', ');
            const confirmed = await askConfirmation(
                `Réduire le rack à ${rackUnits}U retirera ${removed.length} appareil(s) faute de place : ${names}.`,
                { title: 'Réduire la hauteur du rack', danger: true },
            );

            if (!confirmed) {
                unitsInput.value = current.rackUnits;
                return;
            }
        }

        current.rackUnits = rackUnits;
        current.items = nextItems;
        unitsInput.value = rackUnits;

        if (!current.items.some((item) => item.uid === selectedUid)) {
            selectedUid = null;
        }

        showWarning(displaced.length > removed.length
            ? `${displaced.length - removed.length} appareil(s) ont été replacés pour tenir dans ${rackUnits}U.`
            : null);
        render();
    }

    function switchRack(rackId) {
        if (rackId === project.activeRackId) {
            return;
        }

        project.activeRackId = rackId;
        selectedUid = null;
        preview = null;
        showWarning(null);
        render();
    }

    function addRack(newRack) {
        project.racks.push(newRack);
        switchRack(newRack.id);
    }

    function hydrate(config) {
        const { project: loaded, dropped } = normalizeProject(config, devicesById);
        project = loaded;
        selectedUid = null;

        showWarning(dropped.length
            ? `${dropped.length} appareil(s) n'ont pas pu être replacés : ${dropped.map(deviceName).join(', ')}.`
            : null);
        render();
    }

    // --- Glisser-déposer ----------------------------------------------------------------

    function slotFromEvent(container, event, device, grabOffset) {
        const svg = container.querySelector('svg');
        const slot = svg ? pointToSlot(svg, event.clientX, event.clientY, rack().rackUnits, grabOffset) : null;

        if (!slot) {
            return null;
        }

        const maxTop = Math.max(1, rack().rackUnits - device.rackUnits + 1);
        return { u: Math.min(slot.u, maxTop), side: device.halfWidth ? slot.side : null };
    }

    function updatePreview(nextPreview) {
        const same = preview && nextPreview
            && preview.item.u === nextPreview.item.u
            && preview.item.side === nextPreview.item.side
            && preview.item.mount === nextPreview.item.mount
            && preview.valid === nextPreview.valid;

        if (same || (!preview && !nextPreview)) {
            return;
        }

        preview = nextPreview;
        renderRacks();
    }

    libraryList.addEventListener('dragstart', (event) => {
        const row = event.target.closest('[data-device-id]');
        const device = row ? devicesById.get(Number(row.dataset.deviceId)) : null;
        if (!device) {
            return;
        }

        libraryDrag = { device };
        event.dataTransfer.effectAllowed = 'copy';
        event.dataTransfer.setData('text/plain', deviceName(device));
    });

    libraryList.addEventListener('dragend', () => {
        libraryDrag = null;
        updatePreview(null);
    });

    faceContainers.forEach((container) => {
        const face = container.dataset.faceContainer;

        container.addEventListener('dragover', (event) => {
            if (!libraryDrag) {
                return;
            }

            event.preventDefault();
            const { device } = libraryDrag;
            const slot = slotFromEvent(container, event, device, (device.rackUnits - 1) / 2);
            if (!slot) {
                return;
            }

            // Un appareil déposé sur la vue arrière est fixé sur les rails arrière.
            const valid = canPlace(rack().rackUnits, rack().items, device, slot.u, slot.side, null, face);
            event.dataTransfer.dropEffect = valid ? 'copy' : 'none';
            updatePreview({ item: { uid: 'preview', device, mount: face, ...slot }, valid });
        });

        container.addEventListener('dragleave', (event) => {
            if (!container.contains(event.relatedTarget)) {
                updatePreview(null);
            }
        });

        container.addEventListener('drop', (event) => {
            event.preventDefault();
            const target = preview?.valid ? { u: preview.item.u, side: preview.item.side } : null;
            const device = libraryDrag?.device;

            libraryDrag = null;
            preview = null;
            renderRacks();

            if (device && target) {
                addDevice(device, target, face);
            }
        });

        // Déplacement des appareils déjà placés (pointeur : souris, tactile, stylet) ; l'appareil garde sa face.
        container.addEventListener('pointerdown', (event) => {
            if (event.button !== 0) {
                return;
            }

            const group = event.target.closest('[data-item-uid]');
            if (!group) {
                if (selectedUid) {
                    selectedUid = null;
                    render({ save: false });
                }
                return;
            }

            const item = rack().items.find((candidate) => candidate.uid === group.dataset.itemUid);
            const slot = pointToSlot(container.querySelector('svg'), event.clientX, event.clientY, rack().rackUnits);
            if (!item || !slot) {
                return;
            }

            event.preventDefault();
            container.setPointerCapture(event.pointerId);
            pointerDrag = {
                uid: item.uid,
                pointerId: event.pointerId,
                startX: event.clientX,
                startY: event.clientY,
                grabOffset: Math.max(0, slot.unitFloat - (item.u - 1)),
                moved: false,
            };

            selectedUid = item.uid;
            render({ save: false });
        });

        container.addEventListener('pointermove', (event) => {
            if (!pointerDrag || pointerDrag.pointerId !== event.pointerId) {
                return;
            }

            if (!pointerDrag.moved && Math.hypot(event.clientX - pointerDrag.startX, event.clientY - pointerDrag.startY) < DRAG_THRESHOLD_PX) {
                return;
            }

            pointerDrag.moved = true;
            const item = rack().items.find((candidate) => candidate.uid === pointerDrag.uid);
            const slot = item ? slotFromEvent(container, event, item.device, pointerDrag.grabOffset) : null;

            if (slot) {
                const valid = canPlace(rack().rackUnits, rack().items, item.device, slot.u, slot.side, item.uid, mountOf(item));
                updatePreview({ item: { ...item, uid: 'preview', ...slot }, valid });
            }
        });

        const endPointerDrag = (event, cancelled) => {
            if (!pointerDrag || pointerDrag.pointerId !== event.pointerId) {
                return;
            }

            const item = rack().items.find((candidate) => candidate.uid === pointerDrag.uid);
            const target = !cancelled && pointerDrag.moved && preview?.valid ? preview.item : null;

            pointerDrag = null;
            preview = null;
            renderRacks();

            if (item && target && (target.u !== item.u || target.side !== item.side)) {
                moveItem(item, target.u, target.side, mountOf(item));
            }
        };

        container.addEventListener('pointerup', (event) => endPointerDrag(event, false));
        container.addEventListener('pointercancel', (event) => endPointerDrag(event, true));
    });

    // --- Contrôles : bibliothèque, rack, sélection ----------------------------------------

    libraryList.addEventListener('click', (event) => {
        const button = event.target.closest('[data-action="library-add"]');
        const device = button ? devicesById.get(Number(button.dataset.deviceId)) : null;
        if (device) {
            // Sur téléphone, la bibliothèque est sous le rack : on remonte voir l'appareil ajouté.
            addDevice(device).then(() => {
                if (window.matchMedia('(max-width: 1023px)').matches) {
                    rackViews.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        }
    });

    field('library-search').addEventListener('input', renderLibrary);
    field('library-category').addEventListener('change', renderLibrary);

    projectNameInput.addEventListener('input', () => {
        project.name = projectNameInput.value.trim();
        persist();
    });

    projectCommentInput.addEventListener('input', () => {
        project.comment = projectCommentInput.value;
        persist();
    });

    nameInput.addEventListener('input', () => {
        rack().name = nameInput.value.trim();
        renderTabs();
        renderResults();
        persist();
    });

    unitsInput.addEventListener('change', () => setRackUnits(unitsInput.value));
    unitsInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            setRackUnits(unitsInput.value);
        }
    });

    document.querySelector('[data-role="rack-size-options"]').addEventListener('click', (event) => {
        const button = event.target.closest('[data-rack-size]');
        if (button) {
            setRackUnits(button.dataset.rackSize);
        }
    });

    depthInput.addEventListener('change', () => {
        const depth = Math.round(Number(depthInput.value));
        rack().depthMm = depth > 0 ? Math.min(2000, depth) : null;
        render();
    });

    linesInput.addEventListener('change', () => {
        const lines = Math.min(12, Math.max(0, Math.round(Number(linesInput.value) || 0)));
        rack().powerLines = lines;
        rack().items.forEach((item) => {
            if (item.powerLine && item.powerLine > lines) {
                item.powerLine = null;
            }
        });
        render();
    });

    /** Supprime un rack du projet après confirmation (le dernier rack ne peut pas être supprimé). */
    async function deleteRack(rackId) {
        const target = project.racks.find((candidate) => candidate.id === rackId);
        if (!target || project.racks.length < 2) {
            return;
        }

        const confirmed = await askConfirmation(
            `Supprimer « ${target.name || 'Rack'} » et ses ${target.items.length} appareil(s) ?`,
            { title: 'Supprimer le rack', confirmLabel: 'Supprimer', danger: true },
        );

        if (!confirmed) {
            return;
        }

        const index = project.racks.indexOf(target);
        project.racks = project.racks.filter((candidate) => candidate.id !== rackId);

        if (project.activeRackId === rackId) {
            project.activeRackId = project.racks[Math.max(0, index - 1)].id;
            selectedUid = null;
        }

        render();
    }

    rackTabs.addEventListener('click', (event) => {
        const removeButton = event.target.closest('[data-rack-remove]');
        if (removeButton) {
            deleteRack(removeButton.dataset.rackRemove);
            return;
        }

        const tab = event.target.closest('[data-rack-id]');
        if (tab) {
            switchRack(tab.dataset.rackId);
        }
    });

    addMenuButton.addEventListener('click', () => {
        const open = addMenu.classList.toggle('hidden') === false;
        addMenuButton.setAttribute('aria-expanded', String(open));
    });

    document.addEventListener('click', (event) => {
        if (!addMenu.classList.contains('hidden') && !event.target.closest('[data-role="rack-add-options"], [data-action="rack-add-menu"]')) {
            addMenu.classList.add('hidden');
            addMenuButton.setAttribute('aria-expanded', 'false');
        }
    });

    addMenu.addEventListener('click', (event) => {
        const emptyOption = event.target.closest('[data-new-rack]');
        const templateOption = event.target.closest('[data-template]');
        const template = templateOption ? TEMPLATES.find((candidate) => candidate.id === templateOption.dataset.template) : null;

        if (!emptyOption && !template) {
            return;
        }

        addMenu.classList.add('hidden');
        addMenuButton.setAttribute('aria-expanded', 'false');
        addRack(template ? buildRackFromTemplate(template, devices) : createRack(`Rack ${project.racks.length + 1}`, 12));
    });

    document.querySelector('[data-action="rack-duplicate"]').addEventListener('click', () => addRack(duplicateRack(rack())));

    document.querySelector('[data-action="rack-delete"]').addEventListener('click', () => deleteRack(rack().id));

    viewOptions.addEventListener('click', (event) => {
        const button = event.target.closest('[data-view]');
        if (!button) {
            return;
        }

        const view = button.dataset.view;
        viewOptions.querySelectorAll('[data-view]').forEach((option) => {
            option.dataset.selected = option === button ? 'true' : 'false';
        });

        faceContainers.forEach((container) => {
            container.classList.toggle('hidden', view !== 'both' && container.dataset.faceContainer !== view);
        });
        // Une seule face : elle prend toute la largeur, pour lire les détails en grand.
        rackViews.classList.toggle('md:grid-cols-2', view === 'both');
    });

    labelInput.addEventListener('input', () => {
        const item = selectedItem();
        if (item) {
            item.label = labelInput.value;
            renderRacks();
            persist();
        }
    });

    lineSelect.addEventListener('change', () => {
        const item = selectedItem();
        if (item) {
            item.powerLine = lineSelect.value ? Number(lineSelect.value) : null;
            render();
        }
    });

    // Plan de fréquences : saisie directe dans le tableau (sans re-rendre le tableau pour garder le focus).
    frequencyList.addEventListener('input', (event) => {
        const input = event.target.closest('[data-rf-uid]');
        const item = input ? project.racks.flatMap((candidate) => candidate.items).find((candidate) => candidate.uid === input.dataset.rfUid) : null;
        if (!item || !hasRadioChannels(item.device)) {
            return;
        }

        const index = Number(input.dataset.rfIndex);
        item.rf = Array.isArray(item.rf) ? item.rf : [];
        while (item.rf.length <= index) {
            item.rf.push({ name: '', frequency: '', group: '' });
        }

        item.rf[index][input.dataset.rfField] = input.value;
        renderRacks();
        renderIssues();
        persist();
    });

    document.querySelector('[data-action="selection-up"]').addEventListener('click', () => moveSelected(-1));
    document.querySelector('[data-action="selection-down"]').addEventListener('click', () => moveSelected(1));
    document.querySelector('[data-action="selection-remove"]').addEventListener('click', removeSelected);

    document.querySelector('[data-action="selection-side"]').addEventListener('click', () => {
        const item = selectedItem();
        const side = item?.side === 'left' ? 'right' : 'left';

        if (item?.device.halfWidth && canPlace(rack().rackUnits, rack().items, item.device, item.u, side, item.uid, mountOf(item))) {
            moveItem(item, item.u, side, mountOf(item));
        }
    });

    mountButton.addEventListener('click', () => {
        const item = selectedItem();
        const mount = item && mountOf(item) === 'front' ? 'rear' : 'front';

        if (item && canPlace(rack().rackUnits, rack().items, item.device, item.u, item.side, item.uid, mount)) {
            moveItem(item, item.u, item.side, mount);
        }
    });

    document.querySelector('[data-action="selection-duplicate"]').addEventListener('click', () => {
        const item = selectedItem();
        if (item) {
            addDevice(item.device, null, mountOf(item));
        }
    });

    document.addEventListener('keydown', (event) => {
        const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
        const dialogOpen = document.querySelector('[data-role="confirm-dialog"]')?.open;
        if (!selectedUid || typing || dialogOpen) {
            return;
        }

        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();
            removeSelected();
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault();
            moveSelected(event.key === 'ArrowUp' ? -1 : 1);
        } else if (event.key === 'Escape') {
            selectedUid = null;
            render({ save: false });
        }
    });

    document.querySelector('[data-action="custom-add"]').addEventListener('click', () => {
        const model = field('custom-model').value.trim();
        if (!model) {
            field('custom-model').focus();
            return;
        }

        const rackUnits = Math.min(20, Math.max(1, Math.round(Number(field('custom-units').value) || 1)));
        addDevice({
            id: null,
            category: field('custom-category').value,
            brand: field('custom-brand').value.trim() || 'Générique',
            model,
            description: null,
            rackUnits,
            halfWidth: field('custom-half').checked && rackUnits === 1,
            channels: null,
            depthMm: null,
            weightKg: null,
            powerW: null,
            color: field('custom-color').value,
        });
    });

    // --- Exports et partage ---------------------------------------------------------------

    clearButton.addEventListener('click', async () => {
        if (!rack().items.length) {
            return;
        }

        if (await askConfirmation(`Retirer tous les appareils de « ${rack().name || 'Rack'} » ?`, { title: 'Vider le rack', confirmLabel: 'Vider', danger: true })) {
            rack().items = [];
            selectedUid = null;
            showWarning(null);
            render();
        }
    });

    async function runExport(button, task, errorMessage) {
        button.disabled = true;
        try {
            await task();
        } catch (error) {
            showWarning(errorMessage);
            console.error(error);
        } finally {
            renderResults();
        }
    }

    pdfButton.addEventListener('click', () => runExport(
        pdfButton,
        () => generateProjectPdf(project),
        'La génération du PDF a échoué. Réessaie, ou utilise un autre navigateur.',
    ));

    pngButton.addEventListener('click', () => runExport(
        pngButton,
        () => downloadRackPng(rack(), project.name),
        'L\'export de l\'image a échoué. Réessaie, ou utilise un autre navigateur.',
    ));

    shareButton.addEventListener('click', () => runExport(shareButton, async () => {
        const url = await buildShareUrl(project);
        let copied = false;

        try {
            await navigator.clipboard.writeText(url);
            copied = true;
        } catch {
            window.prompt('Copie ce lien :', url);
        }

        shareFeedback.textContent = (copied ? 'Lien copié : il contient tout le projet, rien n\'est stocké sur le serveur.' : 'Lien prêt.')
            + (url.length > SHARE_URL_SOFT_LIMIT ? ' Attention : projet volumineux, le lien est très long et certaines messageries peuvent le couper.' : '');
        shareFeedback.classList.remove('hidden');
        setTimeout(() => shareFeedback.classList.add('hidden'), 6000);
    }, 'Impossible de créer le lien de partage.'));

    initPresets({ serialize: () => serializeProject(project), hydrate });

    renderLibrary();
    renderAddMenu();

    // Sur téléphone, une seule face à la fois (la face avant par défaut) pour limiter le défilement.
    if (window.matchMedia('(max-width: 767px)').matches) {
        viewOptions.querySelector('[data-view="front"]').click();
    }

    // Ouverture : lien partagé (après confirmation), sinon brouillon local, sinon projet vide.
    const shared = await readSharedProject(devicesById);
    const draft = loadDraft();

    if (draft) {
        hydrate(draft);
    } else {
        render({ save: false });
    }

    if (shared) {
        const confirmed = !draft || await askConfirmation(
            'Ouvrir le projet reçu par lien ? Il remplacera le projet en cours dans ce navigateur (pense à le sauvegarder avant si besoin).',
            { title: 'Projet partagé', confirmLabel: 'Ouvrir' },
        );

        if (confirmed) {
            hydrate(shared);
        }

        clearShareFragment();
    }
}

/** Bloc "Configurations enregistrées" : sauvegarde locale de projets complets. */
function initPresets({ serialize, hydrate }) {
    const select = field('preset-select');
    const saveForm = document.querySelector('[data-role="preset-save-form"]');
    const nameInput = field('preset-name');
    const manageRow = document.querySelector('[data-role="preset-manage"]');

    function populate(selectedId = '') {
        select.innerHTML = [
            '<option value="">Choisir une configuration…</option>',
            ...getPresets().map((preset) => `<option value="${preset.id}">${escapeHtml(preset.name)}</option>`),
        ].join('');
        select.value = selectedId;
        manageRow.classList.toggle('hidden', !selectedId);
    }

    function closeSaveForm() {
        saveForm.classList.add('hidden');
        nameInput.value = '';
    }

    populate();

    select.addEventListener('change', () => {
        const preset = select.value ? loadPreset(select.value) : null;
        manageRow.classList.toggle('hidden', !preset);
        if (preset) {
            hydrate(preset.config);
        }
    });

    document.querySelector('[data-action="preset-save"]').addEventListener('click', () => {
        nameInput.value = field('project-name').value.trim() || field('rack-name').value.trim();
        saveForm.classList.remove('hidden');
        nameInput.focus();
        nameInput.select();
    });

    document.querySelector('[data-action="preset-save-cancel"]').addEventListener('click', closeSaveForm);

    document.querySelector('[data-action="preset-save-confirm"]').addEventListener('click', () => {
        const name = nameInput.value.trim();
        if (!name) {
            nameInput.focus();
            return;
        }

        const preset = savePreset(name, serialize());
        closeSaveForm();
        populate(preset.id);
    });

    nameInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            document.querySelector('[data-action="preset-save-confirm"]').click();
        } else if (event.key === 'Escape') {
            closeSaveForm();
        }
    });

    document.querySelector('[data-action="preset-update"]').addEventListener('click', () => {
        if (select.value) {
            updatePreset(select.value, serialize());
        }
    });

    document.querySelector('[data-action="preset-delete"]').addEventListener('click', async () => {
        const preset = select.value ? loadPreset(select.value) : null;
        if (preset && await askConfirmation(`Supprimer la configuration « ${preset.name} » ?`, { title: 'Supprimer', confirmLabel: 'Supprimer', danger: true })) {
            deletePreset(preset.id);
            populate();
        }
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRackBuilder);
} else {
    initRackBuilder();
}
