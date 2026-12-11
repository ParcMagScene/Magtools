// Presets Calcul Ratio — interface (dropdown, sauvegarde, gestion).
// Ne recalcule jamais rien lui-même : rejoue les interactions déjà existantes
// (saisie + clics sur les boutons segmentés), qui déclenchent le recalcul et
// la mise à jour de la visualisation via le ui.js du calculateur.
import { getPresets, savePreset, updatePreset, deletePreset, loadPreset } from './storage.js';

function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value;
    return div.innerHTML;
}

function readField(field) {
    return document.querySelector(`[data-field="${field}"]`)?.value ?? '';
}

function setField(field, value) {
    const el = document.querySelector(`[data-field="${field}"]`);
    if (el && value !== undefined && value !== '') {
        el.value = value;
    }
    return el;
}

function dispatchInput(el) {
    el?.dispatchEvent(new Event('input', { bubbles: true }));
}

function getSelectedRatio() {
    return document.querySelector('[data-role="ratio-options"] [data-ratio][data-selected="true"]')?.dataset.ratio ?? '16:9';
}

function getSelectedBase() {
    return document.querySelector('[data-role="base-options"] [data-base][data-selected="true"]')?.dataset.base ?? 'height';
}

function getVisiblePositionGroup() {
    return Array.from(document.querySelectorAll('[data-role="position-group"]'))
        .find((group) => !group.classList.contains('hidden'));
}

function getActivePosition() {
    return getVisiblePositionGroup()?.querySelector('[data-position][data-selected="true"]')?.dataset.position ?? 'centre';
}

/** Capture l'état actuel du formulaire du Calcul Ratio (aucune valeur recalculée). */
function readFormState() {
    return {
        wallDimensions: readField('wall-dimensions'),
        panelWidth: readField('panel-width'),
        panelHeight: readField('panel-height'),
        panelResWidth: readField('panel-res-width'),
        panelResHeight: readField('panel-res-height'),
        ratio: getSelectedRatio(),
        customRatioWidth: readField('ratio-custom-width'),
        customRatioHeight: readField('ratio-custom-height'),
        base: getSelectedBase(),
        position: getActivePosition(),
        cropMode: document.querySelector('[data-role="crop-mode-options"] [data-selected="true"]')?.dataset.cropMode ?? 'fit',
    };
}

/** Réapplique un preset en rejouant saisies/clics existants (recalcul inclus). */
function applyFormState(config) {
    setField('wall-dimensions', config.wallDimensions);
    setField('panel-width', config.panelWidth);
    setField('panel-height', config.panelHeight);
    setField('panel-res-width', config.panelResWidth);
    dispatchInput(setField('panel-res-height', config.panelResHeight));

    document.querySelector(`[data-role="ratio-options"] [data-ratio="${config.ratio}"]`)?.click();
    if (config.ratio === 'custom') {
        setField('ratio-custom-width', config.customRatioWidth);
        dispatchInput(setField('ratio-custom-height', config.customRatioHeight));
    }

    document.querySelector(`[data-role="base-options"] [data-base="${config.base}"]`)?.click();
    document.querySelector(`[data-role="crop-mode-options"] [data-crop-mode="${config.cropMode ?? 'fit'}"]`)?.click();
    getVisiblePositionGroup()?.querySelector(`[data-position="${config.position}"]`)?.click();
}

function populateSelect(select, selectedId = '') {
    const presets = getPresets();
    select.innerHTML = [
        '<option value="">Choisir une configuration…</option>',
        ...presets.map((preset) => `<option value="${preset.id}">${escapeHtml(preset.name)}</option>`),
    ].join('');
    select.value = selectedId;
}

/** Initialise le bloc "Configurations enregistrées" (aucun effet si absent de la page). */
export function initPresets() {
    const select = document.querySelector('[data-field="preset-select"]');
    if (!select) {
        return;
    }

    const saveButton = document.querySelector('[data-action="preset-save"]');
    const saveForm = document.querySelector('[data-role="preset-save-form"]');
    const nameInput = document.querySelector('[data-field="preset-name"]');
    const confirmButton = document.querySelector('[data-action="preset-save-confirm"]');
    const cancelButton = document.querySelector('[data-action="preset-save-cancel"]');
    const manageRow = document.querySelector('[data-role="preset-manage"]');
    const updateButton = document.querySelector('[data-action="preset-update"]');
    const deleteButton = document.querySelector('[data-action="preset-delete"]');

    populateSelect(select);

    function showManage(show) {
        manageRow.classList.toggle('hidden', !show);
    }

    function openSaveForm() {
        nameInput.value = '';
        saveForm.classList.remove('hidden');
        nameInput.focus();
    }

    function closeSaveForm() {
        saveForm.classList.add('hidden');
        nameInput.value = '';
    }

    select.addEventListener('change', () => {
        if (!select.value) {
            showManage(false);
            return;
        }

        const preset = loadPreset(select.value);
        if (!preset) {
            return;
        }

        applyFormState(preset.config);
        showManage(true);
    });

    saveButton.addEventListener('click', openSaveForm);
    cancelButton.addEventListener('click', closeSaveForm);

    confirmButton.addEventListener('click', () => {
        const name = nameInput.value.trim();
        if (!name) {
            nameInput.focus();
            return;
        }

        const preset = savePreset(name, readFormState());
        populateSelect(select, preset.id);
        closeSaveForm();
        showManage(true);
    });

    nameInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            confirmButton.click();
        } else if (event.key === 'Escape') {
            closeSaveForm();
        }
    });

    updateButton.addEventListener('click', () => {
        if (!select.value) {
            return;
        }

        const current = loadPreset(select.value);
        if (!current) {
            return;
        }

        updatePreset(select.value, current.name, readFormState());
    });

    deleteButton.addEventListener('click', () => {
        if (!select.value) {
            return;
        }

        const current = loadPreset(select.value);
        if (!current) {
            return;
        }

        if (!window.confirm(`Supprimer la configuration « ${current.name} » ?`)) {
            return;
        }

        deletePreset(select.value);
        populateSelect(select);
        showManage(false);
    });
}
