// Calcul Ratio LED — génération PDF (fiche de configuration, client-side).
// Thème toujours sombre, indépendant du mode clair/sombre du site.
import { jsPDF } from 'jspdf';
import { videoZoneOffset } from './logic.js';

const COLORS = {
    pageBg: [15, 23, 42], // slate-900
    panelBg: [30, 41, 59], // slate-800
    divider: [51, 65, 85], // slate-700
    cropBand: [71, 85, 105], // slate-600
    textPrimary: [241, 245, 249], // slate-100
    textMuted: [148, 163, 184], // slate-400
    textFaint: [100, 116, 139], // slate-500
    accent: [249, 115, 22], // orange-500
    accentSoft: [251, 146, 60], // orange-400
    success: [16, 185, 129], // emerald-500
    lost: [239, 68, 68], // red-500
};

const PAGE = { width: 210, height: 297, margin: 18 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;

function setColor(doc, method, rgb) {
    doc[method](rgb[0], rgb[1], rgb[2]);
}

function formatMeters(value) {
    return `${value.toFixed(1).replace('.', ',')} m`;
}

function drawStatRow(doc, y, stats) {
    const columnWidth = CONTENT_WIDTH / stats.length;

    stats.forEach((stat, index) => {
        const x = PAGE.margin + columnWidth * index;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        setColor(doc, 'setTextColor', COLORS.textMuted);
        doc.text(stat.label.toUpperCase(), x, y);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13.5);
        setColor(doc, 'setTextColor', COLORS.textPrimary);
        doc.text(stat.value, x, y + 7);
    });
}

function drawSectionTitle(doc, y, title) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    setColor(doc, 'setTextColor', COLORS.accent);
    doc.text(title.toUpperCase(), PAGE.margin, y);
}

function drawDivider(doc, y) {
    setColor(doc, 'setDrawColor', COLORS.divider);
    doc.setLineWidth(0.3);
    doc.line(PAGE.margin, y, PAGE.width - PAGE.margin, y);
}

function drawHeader(doc) {
    let y = PAGE.margin + 2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    setColor(doc, 'setTextColor', COLORS.textMuted);
    doc.text('MAGSCENE TOOLS', PAGE.margin, y);

    setColor(doc, 'setTextColor', COLORS.accentSoft);
    doc.text('VIDÉO', PAGE.margin + doc.getTextWidth('MAGSCENE TOOLS ') + 2, y);

    y += 11;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    setColor(doc, 'setTextColor', COLORS.textPrimary);
    doc.text('Calcul Ratio', PAGE.margin, y);

    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    setColor(doc, 'setTextColor', COLORS.textMuted);
    doc.text('Synthèse de configuration', PAGE.margin, y);

    y += 6;
    drawDivider(doc, y);

    return y + 12;
}

function drawWallSection(doc, y, result) {
    const { grid, native, wallWidth, wallHeight } = result;

    drawSectionTitle(doc, y, 'Mur LED');

    const requested = `${formatMeters(wallWidth)} × ${formatMeters(wallHeight)}`;
    const used = `${formatMeters(grid.usedWidth)} × ${formatMeters(grid.usedHeight)}`;
    const dimensionsValue = grid.widthAdjusted || grid.heightAdjusted
        ? `${used} (demandé ${requested})`
        : used;

    drawStatRow(doc, y + 10, [
        { label: 'Dimensions', value: dimensionsValue },
        { label: 'Dalles', value: `${grid.countWidth} × ${grid.countHeight}` },
        { label: 'Total', value: `${grid.countWidth * grid.countHeight} dalles` },
    ]);

    drawStatRow(doc, y + 24, [
        { label: 'Résolution native', value: `${native.width} × ${native.height} px` },
    ]);

    const bottom = y + 32;
    drawDivider(doc, bottom);
    return bottom + 12;
}

function drawFormatSection(doc, y, result) {
    const { ratioLabel, base, canvas } = result;

    drawSectionTitle(doc, y, 'Format vidéo');

    drawStatRow(doc, y + 10, [
        { label: 'Ratio', value: ratioLabel },
        { label: 'Base de calcul', value: `${base === 'width' ? 'Largeur' : 'Hauteur'}${result.crop.fill ? ' (remplir le mur)' : ''}` },
        { label: 'Zone vidéo', value: `${canvas.width} × ${canvas.height} px` },
    ]);

    const bottom = y + 18;
    drawDivider(doc, bottom);
    return bottom + 12;
}

function drawCropSection(doc, y, result) {
    const { crop } = result;

    drawSectionTitle(doc, y, 'Crop');

    if (crop.none) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        setColor(doc, 'setTextColor', COLORS.success);
        doc.text('✓ Aucun crop nécessaire', PAGE.margin, y + 11);

        const bottom = y + 18;
        drawDivider(doc, bottom);
        return bottom + 12;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    setColor(doc, 'setTextColor', COLORS.textPrimary);
    doc.text(crop.fill ? `${crop.total} px d'image rognés · mur entièrement utilisé` : `${crop.total} px retirés`, PAGE.margin, y + 10);

    const labels = crop.axis === 'width' ? ['Gauche', 'Droite'] : ['Haut', 'Bas'];
    drawStatRow(doc, y + 22, [
        { label: labels[0], value: `${crop.before} px` },
        { label: labels[1], value: `${crop.after} px` },
    ]);

    const bottom = y + 30;
    drawDivider(doc, bottom);
    return bottom + 12;
}

function drawVisualization(doc, y, result) {
    const { native, canvas, crop } = result;

    drawSectionTitle(doc, y, 'Visualisation');

    const frameX = PAGE.margin;
    const frameY = y + 8;
    const frameWidth = CONTENT_WIDTH;
    const frameHeight = 70;

    setColor(doc, 'setFillColor', COLORS.panelBg);
    doc.roundedRect(frameX, frameY, frameWidth, frameHeight, 3, 3, 'F');

    const padding = 6;
    const availableWidth = frameWidth - padding * 2;
    const availableHeight = frameHeight - padding * 2;
    // En mode « remplir le mur », l'image déborde du mur : on cadre l'ensemble.
    const offset = videoZoneOffset(crop);
    const boxMinX = Math.min(0, offset.x);
    const boxMinY = Math.min(0, offset.y);
    const boxWidth = Math.max(native.width, offset.x + canvas.width) - boxMinX;
    const boxHeight = Math.max(native.height, offset.y + canvas.height) - boxMinY;
    const scale = Math.min(availableWidth / boxWidth, availableHeight / boxHeight);

    const wallWidthMm = native.width * scale;
    const wallHeightMm = native.height * scale;
    const wallX = frameX + (frameWidth - boxWidth * scale) / 2 - boxMinX * scale;
    const wallY = frameY + (frameHeight - boxHeight * scale) / 2 - boxMinY * scale;

    // Mur LED complet
    setColor(doc, 'setFillColor', COLORS.divider);
    doc.rect(wallX, wallY, wallWidthMm, wallHeightMm, 'F');

    // Parties de l'image perdues (mode « remplir le mur »)
    if (crop.fill && !crop.none) {
        const horizontal = crop.axis === 'width';
        setColor(doc, 'setDrawColor', COLORS.lost);
        doc.setLineWidth(0.4);
        doc.setLineDashPattern([1.2, 0.9], 0);
        [[-crop.before, crop.before], [native[crop.axis], crop.after]].filter(([, size]) => size > 0).forEach(([start, size]) => {
            doc.rect(
                horizontal ? wallX + start * scale : wallX,
                horizontal ? wallY : wallY + start * scale,
                horizontal ? size * scale : canvas.width * scale,
                horizontal ? canvas.height * scale : size * scale,
                'S'
            );
        });
        doc.setLineDashPattern([], 0);
    }

    // Bandes de crop retirées
    if (!crop.none && !crop.fill) {
        const horizontal = crop.axis === 'width';
        setColor(doc, 'setFillColor', COLORS.cropBand);

        if (crop.before > 0) {
            doc.rect(
                wallX,
                wallY,
                horizontal ? crop.before * scale : wallWidthMm,
                horizontal ? wallHeightMm : crop.before * scale,
                'F'
            );
        }

        if (crop.after > 0) {
            doc.rect(
                horizontal ? wallX + wallWidthMm - crop.after * scale : wallX,
                horizontal ? wallY : wallY + wallHeightMm - crop.after * scale,
                horizontal ? crop.after * scale : wallWidthMm,
                horizontal ? wallHeightMm : crop.after * scale,
                'F'
            );
        }
    }

    // Zone vidéo conservée
    const zoneX = wallX + offset.x * scale;
    const zoneY = wallY + offset.y * scale;
    const zoneWidthMm = canvas.width * scale;
    const zoneHeightMm = canvas.height * scale;

    setColor(doc, 'setDrawColor', COLORS.accent);
    doc.setLineWidth(0.8);
    doc.rect(zoneX, zoneY, zoneWidthMm, zoneHeightMm, 'S');

    return frameY + frameHeight + 12;
}

function drawFooter(doc) {
    const y = PAGE.height - PAGE.margin;
    drawDivider(doc, y - 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    setColor(doc, 'setTextColor', COLORS.textFaint);
    doc.text('Généré avec Magscene Tools', PAGE.margin, y);

    const timestamp = new Date().toLocaleString('fr-FR', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
    doc.text(timestamp, PAGE.width - PAGE.margin, y, { align: 'right' });
}

/**
 * Génère et télécharge la fiche PDF "Calcul Ratio" à partir du dernier
 * résultat calculé avec succès (voir ui.js : `lastResult`).
 */
export function generateRatioPdf(result) {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    setColor(doc, 'setFillColor', COLORS.pageBg);
    doc.rect(0, 0, PAGE.width, PAGE.height, 'F');

    let y = drawHeader(doc);
    y = drawWallSection(doc, y, result);
    y = drawFormatSection(doc, y, result);
    y = drawCropSection(doc, y, result);
    drawVisualization(doc, y, result);
    drawFooter(doc);

    const fileName = `calcul-ratio_${result.grid.usedWidth}x${result.grid.usedHeight}m_${result.ratioLabel.replace(':', '-')}.pdf`;
    doc.save(fileName);
}
