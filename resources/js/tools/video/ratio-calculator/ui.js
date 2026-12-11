// Calcul Ratio LED — interactivité temps réel (vanilla JS, aucune dépendance).
// Relie l'interface (data-attributes) aux fonctions pures de logic.js.
import {
    parseWallDimensions,
    computePanelGrid,
    computeNativeResolution,
    resolveRatio,
    computeCanvas,
    computeCrop,
    computeFillCrop,
    fillBase,
    isBaseFeasible,
    ValidationError,
} from './logic.js';
import { renderWallVisualization, clearWallVisualization } from './svg.js';
import { initPresets } from './presets/ui.js';

function readNumber(field) {
    const input = document.querySelector(`[data-field="${field}"]`);
    return input ? Number(input.value) : NaN;
}

function readText(field) {
    return document.querySelector(`[data-field="${field}"]`)?.value ?? '';
}

function formatMeters(value) {
    return value.toFixed(1).replace('.', ',');
}

function formatRatioNumber(value) {
    return Number.isInteger(value) ? String(value) : String(value).replace('.', ',');
}

function getSelected(container) {
    return container?.querySelector('[data-selected="true"]') ?? null;
}

function initRatioCalculator() {
    const ratioOptions = document.querySelector('[data-role="ratio-options"]');
    const baseOptions = document.querySelector('[data-role="base-options"]');
    const cropModeOptions = document.querySelector('[data-role="crop-mode-options"]');

    // La page ne contient pas le calculateur (garde défensive).
    if (!ratioOptions || !baseOptions) {
        return;
    }

    const ratioCustomFields = document.querySelector('[data-role="ratio-custom-fields"]');
    const positionGroups = Array.from(document.querySelectorAll('[data-role="position-group"]'));

    const warningBanner = document.querySelector('[data-role="warning-banner"]');
    const warningMessage = document.querySelector('[data-role="warning-message"]');
    const errorBanner = document.querySelector('[data-role="error-banner"]');
    const errorMessage = document.querySelector('[data-role="error-message"]');
    const resultsSection = document.querySelector('[data-role="results"]');
    const exportActions = document.querySelector('[data-role="export-actions"]');
    const pdfButton = document.querySelector('[data-action="generate-pdf"]');
    const mireButton = document.querySelector('[data-action="generate-mire"]');
    const cropDetail = document.querySelector('[data-role="crop-detail"]');
    const visualizationSection = document.querySelector('[data-role="visualization"]');
    const visualizationCanvas = document.querySelector('[data-role="visualization-canvas"]');

    const resultFields = {
        grid: document.querySelector('[data-result="grid"]'),
        gridTotal: document.querySelector('[data-result="grid-total"]'),
        wallUsed: document.querySelector('[data-result="wall-used"]'),
        native: document.querySelector('[data-result="native"]'),
        canvas: document.querySelector('[data-result="canvas"]'),
        cropTotal: document.querySelector('[data-result="crop-total"]'),
    };

    function currentCropAxis() {
        const selectedBase = getSelected(baseOptions)?.dataset.base ?? 'height';
        return selectedBase === 'width' ? 'height' : 'width';
    }

    function updatePositionVisibility() {
        const cropAxis = currentCropAxis();
        positionGroups.forEach((group) => {
            group.classList.toggle('hidden', group.dataset.axis !== cropAxis);
        });
    }

    function syncPositionRole(role) {
        positionGroups.forEach((group) => {
            group.querySelectorAll('[data-position-role]').forEach((btn) => {
                btn.dataset.selected = btn.dataset.positionRole === role ? 'true' : 'false';
            });
        });
    }

    function getActivePosition() {
        const cropAxis = currentCropAxis();
        const activeGroup = positionGroups.find((group) => group.dataset.axis === cropAxis);
        return getSelected(activeGroup)?.dataset.position ?? 'centre';
    }

    function showWarning(message) {
        warningMessage.textContent = message;
        warningBanner.classList.remove('hidden');
    }

    function hideWarning() {
        warningBanner.classList.add('hidden');
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorBanner.classList.remove('hidden');
    }

    function hideError() {
        errorBanner.classList.add('hidden');
    }

    function setBaseLock(validity) {
        baseOptions.querySelectorAll('[data-base]').forEach((button) => {
            button.disabled = validity ? !validity[button.dataset.base] : false;
        });
    }

    function selectBase(base) {
        baseOptions.querySelectorAll('[data-base]').forEach((btn) => {
            btn.dataset.selected = btn.dataset.base === base ? 'true' : 'false';
        });
        updatePositionVisibility();
    }

    function isFillMode() {
        return getSelected(cropModeOptions)?.dataset.cropMode === 'fill';
    }

    function hideOutput() {
        resultsSection.classList.add('hidden');
        exportActions.classList.add('hidden');
        visualizationSection.classList.add('hidden');
        clearWallVisualization(visualizationCanvas);
        lastResult = null;
    }

    function showOutput() {
        resultsSection.classList.remove('hidden');
        exportActions.classList.remove('hidden');
        visualizationSection.classList.remove('hidden');
    }

    function renderCropDetail(crop) {
        if (crop.none) {
            cropDetail.textContent = '✓ Aucun crop nécessaire';
            cropDetail.classList.remove('text-slate-600', 'dark:text-slate-300');
            cropDetail.classList.add('text-emerald-600', 'dark:text-emerald-400');
            return;
        }

        cropDetail.classList.remove('text-emerald-600', 'dark:text-emerald-400');
        cropDetail.classList.add('text-slate-600', 'dark:text-slate-300');
        const sides = crop.axis === 'width'
            ? `${crop.before} px à gauche · ${crop.after} px à droite`
            : `${crop.before} px en haut · ${crop.after} px en bas`;
        cropDetail.textContent = crop.fill
            ? `Mur entièrement utilisé · image rognée de ${sides}`
            : `Mur non utilisé : ${sides}`;
    }

    // Dernier résultat calculé avec succès, utilisé par le bouton "Générer le PDF".
    let lastResult = null;

    function recalculate() {
        const panelWidth = readNumber('panel-width');
        const panelHeight = readNumber('panel-height');
        const panelResWidth = readNumber('panel-res-width');
        const panelResHeight = readNumber('panel-res-height');

        let wallWidth;
        let wallHeight;
        let grid;
        let native;

        try {
            ({ width: wallWidth, height: wallHeight } = parseWallDimensions(readText('wall-dimensions')));
            grid = computePanelGrid(wallWidth, wallHeight, panelWidth, panelHeight);
            native = computeNativeResolution(grid, panelResWidth, panelResHeight);
        } catch (error) {
            hideWarning();
            setBaseLock(null);
            showError(error instanceof ValidationError ? error.message : 'Valeurs invalides.');
            hideOutput();
            return;
        }

        if (grid.widthAdjusted || grid.heightAdjusted) {
            const requested = `${formatMeters(wallWidth)} × ${formatMeters(wallHeight)} m`;
            const used = `${formatMeters(grid.usedWidth)} × ${formatMeters(grid.usedHeight)} m`;
            showWarning(
                `Dimension demandée : ${requested}. Ajustée à ${used} (${grid.countWidth} × ${grid.countHeight} dalles) — un mur LED ne peut être composé que d'un nombre entier de dalles.`
            );
        } else {
            hideWarning();
        }

        const selectedRatioValue = getSelected(ratioOptions)?.dataset.ratio ?? '16:9';

        const ratioInput = selectedRatioValue === 'custom'
            ? { width: readNumber('ratio-custom-width'), height: readNumber('ratio-custom-height') }
            : selectedRatioValue;

        let resolvedRatio;

        try {
            resolvedRatio = resolveRatio(ratioInput);
        } catch (error) {
            setBaseLock(null);
            showError(error instanceof ValidationError ? error.message : 'Configuration invalide.');
            hideOutput();
            return;
        }

        // Bascule automatique : si la base choisie est impossible pour ce mur/ratio,
        // on utilise l'autre base (une seule des deux peut être infaisable à la fois)
        // et on verrouille le bouton de la base non disponible.
        const validity = {
            width: isBaseFeasible(native, resolvedRatio, 'width'),
            height: isBaseFeasible(native, resolvedRatio, 'height'),
        };

        // « Remplir le mur » : on prend justement la base refusée, la zone vidéo déborde
        // et l'image est rognée. Sans objet si le mur a déjà le bon ratio.
        const overflowBase = fillBase(native, resolvedRatio);
        const fill = isFillMode() && overflowBase !== null;
        cropModeOptions.querySelector('[data-crop-mode="fill"]').disabled = overflowBase === null;

        let selectedBase = getSelected(baseOptions)?.dataset.base ?? 'height';

        if (fill) {
            selectedBase = overflowBase;
            selectBase(selectedBase);
            // Les deux bases restent cliquables : en choisir une revient au crop « zone dans le mur ».
            setBaseLock({ width: true, height: true });
        } else {
            if (!validity[selectedBase] && validity[selectedBase === 'width' ? 'height' : 'width']) {
                selectedBase = selectedBase === 'width' ? 'height' : 'width';
                selectBase(selectedBase);
            }
            setBaseLock(validity);
        }

        let canvas;
        let crop;

        try {
            canvas = computeCanvas(native, resolvedRatio, selectedBase);
            crop = fill
                ? computeFillCrop(native, canvas, selectedBase, getActivePosition())
                : computeCrop(native, canvas, selectedBase, getActivePosition());
        } catch (error) {
            showError(error instanceof ValidationError ? error.message : 'Configuration invalide.');
            hideOutput();
            return;
        }

        hideError();
        showOutput();
        renderWallVisualization(visualizationCanvas, { native, canvas, crop, grid });

        const ratioLabel = selectedRatioValue === 'custom'
            ? `${formatRatioNumber(resolvedRatio.width)}:${formatRatioNumber(resolvedRatio.height)}`
            : selectedRatioValue;

        resultFields.grid.textContent = `${grid.countWidth} × ${grid.countHeight}`;
        resultFields.gridTotal.textContent = `${grid.countWidth * grid.countHeight}`;
        resultFields.wallUsed.textContent = `${formatMeters(grid.usedWidth)} × ${formatMeters(grid.usedHeight)} m`;
        resultFields.native.textContent = `${native.width} × ${native.height} px`;
        resultFields.canvas.textContent = `${canvas.width} × ${canvas.height} px (${ratioLabel})`;
        resultFields.cropTotal.textContent = `${crop.total} px`;

        renderCropDetail(crop);

        lastResult = {
            wallWidth,
            wallHeight,
            grid,
            native,
            ratioLabel,
            base: selectedBase,
            position: getActivePosition(),
            fill,
            canvas,
            crop,
        };
    }

    // Champs numériques : recalcul en temps réel, sans bouton "Calculer".
    document.querySelectorAll('[data-field]').forEach((input) => {
        input.addEventListener('input', recalculate);
    });

    // Génère la fiche PDF à partir du dernier résultat calculé avec succès.
    // jsPDF n'est chargé qu'au clic (code-splitting), pour ne pas alourdir la page tant que
    // l'export n'est pas utilisé.
    pdfButton?.addEventListener('click', async () => {
        if (!lastResult) {
            return;
        }

        const { generateRatioPdf } = await import('./pdf.js');
        generateRatioPdf(lastResult);
    });

    // Ouvre la modal du générateur de mire (code chargé paresseusement, comme le PDF).
    mireButton?.addEventListener('click', async () => {
        if (!lastResult) {
            return;
        }

        const { openMireModal } = await import('./mire/index.js');
        openMireModal(lastResult);
    });

    // Ratio : sélection + affichage conditionnel des champs personnalisés.
    ratioOptions.querySelectorAll('[data-ratio]').forEach((button) => {
        button.addEventListener('click', () => {
            ratioOptions.querySelectorAll('[data-ratio]').forEach((btn) => {
                btn.dataset.selected = btn === button ? 'true' : 'false';
            });
            ratioCustomFields.classList.toggle('hidden', button.dataset.ratio !== 'custom');
            recalculate();
        });
    });

    // Base de calcul : sélection + bascule vers le groupe de position pertinent.
    baseOptions.querySelectorAll('[data-base]').forEach((button) => {
        button.addEventListener('click', () => {
            // Choisir une base à la main revient au crop « zone dans le mur ».
            cropModeOptions.querySelectorAll('[data-crop-mode]').forEach((btn) => {
                btn.dataset.selected = btn.dataset.cropMode === 'fit' ? 'true' : 'false';
            });
            baseOptions.querySelectorAll('[data-base]').forEach((btn) => {
                btn.dataset.selected = btn === button ? 'true' : 'false';
            });
            updatePositionVisibility();
            recalculate();
        });
    });

    // Mode de crop : zone dans le mur (par défaut) ou remplir le mur (image rognée).
    cropModeOptions.querySelectorAll('[data-crop-mode]').forEach((button) => {
        button.addEventListener('click', () => {
            cropModeOptions.querySelectorAll('[data-crop-mode]').forEach((btn) => {
                btn.dataset.selected = btn === button ? 'true' : 'false';
            });
            recalculate();
        });
    });

    // Position de la zone vidéo : les groupes horizontal/vertical restent synchronisés
    // (même intention "début/centre/fin" conservée si l'utilisateur change de base ensuite).
    positionGroups.forEach((group) => {
        group.querySelectorAll('[data-position-role]').forEach((button) => {
            button.addEventListener('click', () => {
                syncPositionRole(button.dataset.positionRole);
                recalculate();
            });
        });
    });

    updatePositionVisibility();
    recalculate();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRatioCalculator);
    document.addEventListener('DOMContentLoaded', initPresets);
} else {
    initRatioCalculator();
    initPresets();
}
