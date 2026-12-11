// Générateur de Mire LED — modal, formulaire et interactions (vanilla JS).
import { buildMireConfig, cloneDefaults } from './logic.js';
import { schedulePreviewUpdate, renderPreview } from './preview.js';
import { exportMirePng } from './export.js';

function formatMeters(value) {
    return `${value.toFixed(1).replace('.', ',')} m`;
}

function selectInGroup(container, selector, value) {
    container.querySelectorAll(selector).forEach((btn) => {
        btn.dataset.selected = btn.dataset.value === String(value) ? 'true' : 'false';
    });
}

function setupMireModal(root) {
    let lastResult = null;
    const state = cloneDefaults();

    const modeGroup = root.querySelector('[data-role="mire-export-mode"]');
    const zoneCheckbox = root.querySelector('[data-field="mire-show-zone"]');
    const cropCheckbox = root.querySelector('[data-field="mire-show-crop"]');
    const cropRow = root.querySelector('[data-role="mire-crop-row"]');

    const numberingCheckbox = root.querySelector('[data-field="mire-numbering-enabled"]');
    const numberingStyleGroup = root.querySelector('[data-role="mire-numbering-style"]');
    const numberingDirectionGroup = root.querySelector('[data-role="mire-numbering-direction"]');

    const outlineCheckbox = root.querySelector('[data-field="mire-outline-enabled"]');
    const outlineColorGroup = root.querySelector('[data-role="mire-outline-color"]');
    const outlineWidthGroup = root.querySelector('[data-role="mire-outline-width"]');

    const zoneColorGroup = root.querySelector('[data-role="mire-zone-color"]');
    const backgroundGroup = root.querySelector('[data-role="mire-background"]');

    const infoShowCheckbox = root.querySelector('[data-field="mire-info-show"]');
    const infoPositionGroup = root.querySelector('[data-role="mire-info-position"]');
    const centerMarksCheckbox = root.querySelector('[data-field="mire-center-marks"]');

    const previewContainer = root.querySelector('[data-role="mire-preview"]');
    const modeWallDims = root.querySelector('[data-result="mire-mode-wall-dims"]');
    const modeZoneDims = root.querySelector('[data-result="mire-mode-zone-dims"]');
    const infoResolution = root.querySelector('[data-result="mire-resolution"]');
    const generateButton = root.querySelector('[data-action="mire-generate"]');
    const resetButton = root.querySelector('[data-action="mire-reset"]');
    const fullscreenButton = root.querySelector('[data-action="mire-fullscreen"]');
    // Hors de `root` : le fullscreen doit rester en dehors du panneau de la modal
    // (qui a un `transform`, ce qui casserait un `position: fixed` imbriqué dedans).
    const fullscreenOverlay = document.querySelector('[data-role="mire-fullscreen-overlay"]');
    const fullscreenContainer = document.querySelector('[data-role="mire-fullscreen-preview"]');

    function currentConfig() {
        return buildMireConfig(lastResult, state);
    }

    function refresh() {
        cropRow.classList.toggle('opacity-40', state.exportMode === 'video-zone');
        cropCheckbox.disabled = state.exportMode === 'video-zone';

        const config = currentConfig();
        infoResolution.textContent = `${config.exportWidth} × ${config.exportHeight} px`;

        schedulePreviewUpdate(previewContainer, config);
    }

    // Format d'export.
    modeGroup.querySelectorAll('[data-value]').forEach((button) => {
        button.addEventListener('click', () => {
            state.exportMode = button.dataset.value;
            selectInGroup(modeGroup, '[data-value]', state.exportMode);
            refresh();
        });
    });

    // Zone vidéo / crop.
    zoneCheckbox.addEventListener('change', () => {
        state.videoZone.show = zoneCheckbox.checked;
        refresh();
    });
    cropCheckbox.addEventListener('change', () => {
        state.cropZones.show = cropCheckbox.checked;
        refresh();
    });

    // Numérotation.
    numberingCheckbox.addEventListener('change', () => {
        state.numbering.enabled = numberingCheckbox.checked;
        refresh();
    });
    numberingStyleGroup.querySelectorAll('[data-value]').forEach((button) => {
        button.addEventListener('click', () => {
            state.numbering.style = button.dataset.value;
            selectInGroup(numberingStyleGroup, '[data-value]', state.numbering.style);
            refresh();
        });
    });
    numberingDirectionGroup.querySelectorAll('[data-value]').forEach((button) => {
        button.addEventListener('click', () => {
            const [directionH, directionV] = button.dataset.value.split('-');
            state.numbering.directionH = directionH;
            state.numbering.directionV = directionV;
            selectInGroup(numberingDirectionGroup, '[data-value]', button.dataset.value);
            refresh();
        });
    });

    // Contours des dalles.
    outlineCheckbox.addEventListener('change', () => {
        state.outline.enabled = outlineCheckbox.checked;
        refresh();
    });
    outlineColorGroup.querySelectorAll('[data-value]').forEach((button) => {
        button.addEventListener('click', () => {
            state.outline.color = button.dataset.value;
            selectInGroup(outlineColorGroup, '[data-value]', state.outline.color);
            refresh();
        });
    });
    outlineWidthGroup.querySelectorAll('[data-value]').forEach((button) => {
        button.addEventListener('click', () => {
            state.outline.width = Number(button.dataset.value);
            selectInGroup(outlineWidthGroup, '[data-value]', state.outline.width);
            refresh();
        });
    });

    // Couleur zone vidéo / fond.
    zoneColorGroup.querySelectorAll('[data-value]').forEach((button) => {
        button.addEventListener('click', () => {
            state.videoZone.color = button.dataset.value;
            selectInGroup(zoneColorGroup, '[data-value]', state.videoZone.color);
            refresh();
        });
    });
    backgroundGroup.querySelectorAll('[data-value]').forEach((button) => {
        button.addEventListener('click', () => {
            state.background = button.dataset.value;
            selectInGroup(backgroundGroup, '[data-value]', state.background);
            refresh();
        });
    });

    // Informations techniques + repères centre.
    infoShowCheckbox.addEventListener('change', () => {
        state.info.show = infoShowCheckbox.checked;
        refresh();
    });
    infoPositionGroup.querySelectorAll('[data-value]').forEach((button) => {
        button.addEventListener('click', () => {
            state.info.position = button.dataset.value;
            selectInGroup(infoPositionGroup, '[data-value]', state.info.position);
            refresh();
        });
    });
    centerMarksCheckbox.addEventListener('change', () => {
        state.centerMarks = centerMarksCheckbox.checked;
        refresh();
    });

    // Réinitialiser aux réglages recommandés.
    resetButton.addEventListener('click', () => {
        Object.assign(state, cloneDefaults());
        applyStateToForm();
        refresh();
    });

    // Génération du PNG (résolution réelle, jamais celle de l'aperçu).
    generateButton.addEventListener('click', () => {
        exportMirePng(currentConfig());
    });

    // Aperçu plein écran (visuel uniquement, ne modifie jamais l'export).
    fullscreenButton?.addEventListener('click', () => {
        renderPreview(fullscreenContainer, currentConfig());
        fullscreenOverlay.classList.remove('hidden');
    });
    fullscreenOverlay?.addEventListener('click', () => {
        fullscreenOverlay.classList.add('hidden');
    });

    function applyStateToForm() {
        selectInGroup(modeGroup, '[data-value]', state.exportMode);
        zoneCheckbox.checked = state.videoZone.show;
        cropCheckbox.checked = state.cropZones.show;
        numberingCheckbox.checked = state.numbering.enabled;
        selectInGroup(numberingStyleGroup, '[data-value]', state.numbering.style);
        selectInGroup(numberingDirectionGroup, '[data-value]', `${state.numbering.directionH}-${state.numbering.directionV}`);
        outlineCheckbox.checked = state.outline.enabled;
        selectInGroup(outlineColorGroup, '[data-value]', state.outline.color);
        selectInGroup(outlineWidthGroup, '[data-value]', state.outline.width);
        selectInGroup(zoneColorGroup, '[data-value]', state.videoZone.color);
        selectInGroup(backgroundGroup, '[data-value]', state.background);
        infoShowCheckbox.checked = state.info.show;
        selectInGroup(infoPositionGroup, '[data-value]', state.info.position);
        centerMarksCheckbox.checked = state.centerMarks;
    }

    function updateReadonlyInfo() {
        modeWallDims.textContent = `${lastResult.native.width} × ${lastResult.native.height} px`;
        modeZoneDims.textContent = `${lastResult.canvas.width} × ${lastResult.canvas.height} px`;
        root.querySelector('[data-result="mire-info-ratio"]').textContent = lastResult.ratioLabel;
        root.querySelector('[data-result="mire-info-zone"]').textContent = `${lastResult.canvas.width} × ${lastResult.canvas.height} px`;
        root.querySelector('[data-result="mire-info-position"]').textContent = lastResult.position.charAt(0).toUpperCase() + lastResult.position.slice(1);
        root.querySelector('[data-result="mire-info-wall"]').textContent = `${formatMeters(lastResult.grid.usedWidth)} × ${formatMeters(lastResult.grid.usedHeight)}`;
    }

    // Point d'entrée appelé à chaque ouverture de la modal : réinitialise l'état
    // aux réglages recommandés et charge le nouveau résultat calculé.
    return function load(newLastResult) {
        lastResult = newLastResult;
        Object.assign(state, cloneDefaults());
        applyStateToForm();
        updateReadonlyInfo();
        refresh();
    };
}

let loadMireModal = null;

/** Ouvre la modal du générateur de mire pour le dernier résultat calculé. */
export function openMireModal(lastResult) {
    const root = document.querySelector('[data-role="mire-modal"]');
    if (!root) {
        return;
    }

    if (!loadMireModal) {
        loadMireModal = setupMireModal(root);
    }

    loadMireModal(lastResult);
    window.dispatchEvent(new CustomEvent('open-modal', { detail: 'mire-generator' }));
}
