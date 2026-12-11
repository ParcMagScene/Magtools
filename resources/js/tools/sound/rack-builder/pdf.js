// Rack Builder — génération PDF du projet : pour chaque rack, vues avant/arrière, implantation
// et matériel ; puis, selon les options utilisées, plan de fréquences, bilan électrique,
// vérifications et câblage estimé. Fond blanc et racks en version « plan » : pensé pour l'impression.
import { jsPDF } from 'jspdf';
import {
    CABLE_TYPES,
    computePowerLines,
    computeSummary,
    depthIssues,
    deviceName,
    estimateCabling,
    formatFrequency,
    formatPosition,
    frequencyIssues,
    frequencyRows,
    groupMaterial,
    isUnavailable,
    mountOf,
    powerIssues,
    sortedPlacements,
} from './logic.js';
import { renderPrintRackSvg } from './svg.js';
import { fileSlug, svgSize, svgToJpeg } from './image.js';

const COLORS = {
    pageBg: [255, 255, 255], // blanc : pas d'encre sur le fond
    panelBg: [241, 245, 249], // slate-100
    divider: [203, 213, 225], // slate-300
    textPrimary: [15, 23, 42], // slate-900
    textMuted: [71, 85, 105], // slate-600
    textFaint: [100, 116, 139], // slate-500
    accent: [234, 88, 12], // orange-600
    accentSoft: [194, 65, 12], // orange-700
    danger: [220, 38, 38], // red-600
};

const PAGE = { width: 210, height: 297, margin: 18 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const CONTENT_BOTTOM = PAGE.height - PAGE.margin - 12;

function setColor(doc, method, rgb) {
    doc[method](rgb[0], rgb[1], rgb[2]);
}

function formatNumber(value, decimals = 0) {
    return value.toFixed(decimals).replace('.', ',');
}

export function formatWeight(summary) {
    if (summary.deviceCount === 0) {
        return '–';
    }

    if (summary.missingWeight === summary.deviceCount) {
        return 'n.c.';
    }

    return `${summary.missingWeight > 0 ? '≥ ' : ''}${formatNumber(summary.weightKg, 1)} kg`;
}

export function formatPower(summary) {
    if (summary.deviceCount === 0) {
        return '–';
    }

    if (summary.missingPower === summary.deviceCount) {
        return 'n.c.';
    }

    return `${summary.missingPower > 0 ? '≥ ' : ''}${formatNumber(summary.powerW)} W`;
}

/** Puissance d'une ligne : "n.c." si aucun appareil n'a de consommation renseignée, "≥" s'il en manque. */
export function formatLinePower(line) {
    if (line.deviceCount > 0 && line.missing === line.deviceCount) {
        return 'n.c.';
    }

    return `${line.missing ? '≥ ' : ''}${Math.round(line.powerW)} W`;
}

/** jsPDF (polices standard) ne connaît pas "≥" ni "…" : version texte pour le PDF. */
function pdfSafe(value) {
    return String(value).replace(/≥ /g, '> ').replace(/…/g, '...');
}

function paintBackground(doc) {
    setColor(doc, 'setFillColor', COLORS.pageBg);
    doc.rect(0, 0, PAGE.width, PAGE.height, 'F');
}

function newPage(doc) {
    doc.addPage();
    paintBackground(doc);
    return PAGE.margin + 4;
}

/** Passe à la page suivante si `needed` mm ne tiennent plus. */
function ensureSpace(doc, y, needed) {
    return y + needed > CONTENT_BOTTOM ? newPage(doc) : y;
}

function drawDivider(doc, y) {
    setColor(doc, 'setDrawColor', COLORS.divider);
    doc.setLineWidth(0.3);
    doc.line(PAGE.margin, y, PAGE.width - PAGE.margin, y);
}

function drawSectionTitle(doc, y, title) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    setColor(doc, 'setTextColor', COLORS.accent);
    doc.text(pdfSafe(title.toUpperCase()), PAGE.margin, y);
    return y + 9;
}

function drawHeader(doc, title, subtitle) {
    let y = PAGE.margin + 2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    setColor(doc, 'setTextColor', COLORS.textMuted);
    doc.text('MAGSCENE TOOLS', PAGE.margin, y);

    setColor(doc, 'setTextColor', COLORS.accentSoft);
    doc.text('SON', PAGE.margin + doc.getTextWidth('MAGSCENE TOOLS ') + 2, y);

    y += 11;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    setColor(doc, 'setTextColor', COLORS.textPrimary);
    doc.text(pdfSafe(title || 'Rack'), PAGE.margin, y);

    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    setColor(doc, 'setTextColor', COLORS.textMuted);
    doc.text(pdfSafe(subtitle), PAGE.margin, y);

    y += 6;
    drawDivider(doc, y);

    return y + 10;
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
        doc.text(pdfSafe(stat.value), x, y + 7);
    });

    return y + 14;
}

/**
 * Une face par page, à la plus grande taille possible : côte à côte, les vues
 * étaient trop réduites pour lire les noms et les étiquettes.
 */
async function drawViews(doc, y, rack, issueUids) {
    for (const [index, face] of ['front', 'rear'].entries()) {
        if (index > 0) {
            y = drawSectionTitle(doc, newPage(doc), `${rack.name || 'Rack'} · Face arrière`);
        }

        const markup = renderPrintRackSvg({ rackUnits: rack.rackUnits, items: rack.items, face, issueUids });
        const size = svgSize(markup);
        const scale = Math.min(CONTENT_WIDTH / size.width, (CONTENT_BOTTOM - y) / size.height);
        const drawWidth = size.width * scale;
        const drawHeight = size.height * scale;

        doc.addImage(await svgToJpeg(markup, 3200), 'JPEG', PAGE.margin + (CONTENT_WIDTH - drawWidth) / 2, y, drawWidth, drawHeight);
    }
}

/**
 * Tableau simple paginé. `columns` : [{ header, width, align? }], `rows` : tableaux de chaînes.
 */
function drawTable(doc, y, columns, rows) {
    const rowHeight = 7;
    const scale = CONTENT_WIDTH / columns.reduce((sum, column) => sum + column.width, 0);
    const sized = columns.map((column) => ({ ...column, width: column.width * scale }));

    const drawHeaderRow = (rowY) => {
        let x = PAGE.margin;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        setColor(doc, 'setTextColor', COLORS.textMuted);
        sized.forEach((column) => {
            const right = column.align === 'right';
            doc.text(pdfSafe(column.header.toUpperCase()), right ? x + column.width - 2 : x + 2, rowY, { align: right ? 'right' : 'left' });
            x += column.width;
        });
        drawDivider(doc, rowY + 2.5);
        return rowY + rowHeight;
    };

    let rowY = drawHeaderRow(ensureSpace(doc, y, rowHeight * 2));

    rows.forEach((row, rowIndex) => {
        if (rowY > CONTENT_BOTTOM) {
            rowY = drawHeaderRow(newPage(doc));
        }

        if (rowIndex % 2 === 0) {
            setColor(doc, 'setFillColor', COLORS.panelBg);
            doc.rect(PAGE.margin, rowY - 4.8, CONTENT_WIDTH, rowHeight, 'F');
        }

        let x = PAGE.margin;
        doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
        doc.setFontSize(9);
        setColor(doc, 'setTextColor', row.danger ? COLORS.danger : COLORS.textPrimary);

        sized.forEach((column, columnIndex) => {
            const value = pdfSafe(row[columnIndex] ?? '');
            const fitted = doc.splitTextToSize(value, column.width - 4)[0] ?? '';
            const right = column.align === 'right';
            doc.text(fitted, right ? x + column.width - 2 : x + 2, rowY, { align: right ? 'right' : 'left' });
            x += column.width;
        });

        rowY += rowHeight;
    });

    return rowY + 6;
}

function drawIssues(doc, y, issues) {
    y = drawSectionTitle(doc, ensureSpace(doc, y, 20), 'Vérifications');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    setColor(doc, 'setTextColor', COLORS.danger);

    issues.forEach((issue) => {
        doc.splitTextToSize(pdfSafe(`• ${issue.message}`), CONTENT_WIDTH).forEach((line) => {
            y = ensureSpace(doc, y, 6);
            doc.text(line, PAGE.margin, y);
            y += 5;
        });
    });

    return y + 6;
}

/** Commentaire du projet dans un encadré, en haut de la première page (retours à la ligne conservés). */
function drawComment(doc, y, comment) {
    const padding = 4;
    const lineHeight = 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(pdfSafe(comment), CONTENT_WIDTH - padding * 2);
    const boxHeight = padding * 2 + 6 + lines.length * lineHeight;

    setColor(doc, 'setFillColor', COLORS.panelBg);
    doc.roundedRect(PAGE.margin, y - 2, CONTENT_WIDTH, boxHeight, 2, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    setColor(doc, 'setTextColor', COLORS.accent);
    doc.text('COMMENTAIRE', PAGE.margin + padding, y + padding + 1);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    setColor(doc, 'setTextColor', COLORS.textPrimary);
    doc.text(lines, PAGE.margin + padding, y + padding + 7.5, { lineHeightFactor: lineHeight / (10 * 0.3528) });

    return y + boxHeight + 8;
}

function drawFooters(doc) {
    const timestamp = new Date().toLocaleString('fr-FR', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
    const pageCount = doc.getNumberOfPages();

    for (let page = 1; page <= pageCount; page++) {
        doc.setPage(page);
        const y = PAGE.height - PAGE.margin;
        drawDivider(doc, y - 6);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        setColor(doc, 'setTextColor', COLORS.textFaint);
        doc.text('Généré avec Magscene Tools', PAGE.margin, y);
        doc.text(`${timestamp} · ${page}/${pageCount}`, PAGE.width - PAGE.margin, y, { align: 'right' });
    }
}

async function drawRack(doc, project, rack, index) {
    const summary = computeSummary(rack.rackUnits, rack.items);
    const rackIssues = [...depthIssues(rack), ...powerIssues(rack)];
    const issueUids = new Set(rackIssues.flatMap((issue) => issue.uids));
    const subtitle = [project.name, project.racks.length > 1 ? `Rack ${index + 1} / ${project.racks.length}` : 'Plan de rack']
        .filter(Boolean)
        .join(' · ');

    let y = drawHeader(doc, rack.name, subtitle);

    if (index === 0 && project.comment?.trim()) {
        y = drawComment(doc, y, project.comment.trim());
    }

    y = drawStatRow(doc, y, [
        { label: 'Hauteur', value: `${summary.rackUnits}U` },
        { label: 'Occupés', value: `${summary.usedUnits}U` },
        { label: 'Poids', value: formatWeight(summary) },
        { label: 'Consommation', value: formatPower(summary) },
    ]);
    drawDivider(doc, y);
    await drawViews(doc, y + 8, rack, issueUids);

    y = newPage(doc);
    y = drawSectionTitle(doc, y, `${rack.name} · Implantation`);

    const withLines = rack.powerLines > 0;
    y = drawTable(doc, y, [
        { header: 'Position', width: 22 },
        { header: 'Face', width: 18 },
        { header: 'Appareil', width: 58 },
        { header: 'Étiquette', width: 38 },
        ...(withLines ? [{ header: 'Ligne', width: 14 }] : []),
        { header: 'Poids', width: 15, align: 'right' },
        { header: 'Conso', width: 15, align: 'right' },
    ], sortedPlacements(rack.items).map((item) => [
        formatPosition(item),
        mountOf(item) === 'rear' ? 'Arrière' : 'Avant',
        deviceName(item.device),
        item.label ?? '',
        ...(withLines ? [item.powerLine ? `L${item.powerLine}` : '-'] : []),
        item.device.weightKg ? `${formatNumber(item.device.weightKg, 1)} kg` : '',
        item.device.powerW ? `${item.device.powerW} W` : '',
    ]));

    y = drawSectionTitle(doc, ensureSpace(doc, y, 24), 'Liste du matériel');
    y = drawTable(doc, y, [
        { header: 'Qté', width: 14, align: 'right' },
        { header: 'Marque', width: 50 },
        { header: 'Modèle', width: 80 },
        { header: 'Hauteur', width: 30, align: 'right' },
    ], groupMaterial(rack.items).map((group) => [
        String(group.quantity),
        group.brand,
        isUnavailable(group.device) ? `${group.model} (indisponible chez MagScene)` : group.model,
        `${group.device.rackUnits}U${group.device.halfWidth ? ' ½' : ''}`,
    ]));

    if (withLines) {
        const { lines, unassigned } = computePowerLines(rack);
        y = drawSectionTitle(doc, ensureSpace(doc, y, 24), 'Bilan électrique (16 A / 230 V par ligne)');
        y = drawTable(doc, y, [
            { header: 'Ligne', width: 40 },
            { header: 'Appareils', width: 30, align: 'right' },
            { header: 'Puissance', width: 35, align: 'right' },
            { header: 'Courant', width: 35, align: 'right' },
            { header: 'Charge', width: 34, align: 'right' },
        ], [...lines, ...(unassigned.deviceCount ? [unassigned] : [])].map((line) => Object.assign([
            line.number ? `Ligne ${line.number}` : 'Non assignés',
            String(line.deviceCount),
            formatLinePower(line),
            `${formatNumber(line.amps, 1)} A`,
            line.number ? `${Math.round(line.loadRatio * 100)} %` : '',
        ], { danger: line.overloaded })));
    }

    if (rackIssues.length) {
        y = drawIssues(doc, y, rackIssues);
    }
}

function drawProjectPages(doc, project) {
    const radioRows = frequencyRows(project.racks);
    const multipleRacks = project.racks.length > 1;
    let y = newPage(doc);

    y = drawHeader(doc, project.name || 'Projet', 'Synthèse du projet');

    if (radioRows.length) {
        y = drawSectionTitle(doc, y, 'Plan de fréquences');
        y = drawTable(doc, y, [
            ...(multipleRacks ? [{ header: 'Rack', width: 30 }] : []),
            { header: 'Appareil', width: 45 },
            { header: 'Canal', width: 16 },
            { header: 'Nom', width: 45 },
            { header: 'Fréquence', width: 28, align: 'right' },
            { header: 'Groupe', width: 20 },
        ], radioRows.map((row) => [
            ...(multipleRacks ? [row.rack.name] : []),
            `${deviceName(row.item.device)} ${formatPosition(row.item)}`,
            `CH ${row.index + 1}`,
            row.name,
            formatFrequency(row.frequency) ? `${formatFrequency(row.frequency)} MHz` : '-',
            row.group,
        ]));

        const issues = frequencyIssues(project.racks);
        if (issues.length) {
            y = drawIssues(doc, y, issues);
        }
    }

    const cablingRows = project.racks.map((rack) => ({ rack, totals: estimateCabling(rack.items) }));
    const grandTotal = estimateCabling(project.racks.flatMap((rack) => rack.items));

    y = drawSectionTitle(doc, ensureSpace(doc, y, 24), 'Câblage estimé (ordre de grandeur)');
    y = drawTable(doc, y, [
        { header: 'Rack', width: 44 },
        ...CABLE_TYPES.map((type) => ({ header: type.label, width: 26, align: 'right' })),
    ], [
        ...cablingRows.map(({ rack, totals }) => [rack.name, ...CABLE_TYPES.map((type) => String(totals[type.key]))]),
        ...(multipleRacks ? [Object.assign(['Total', ...CABLE_TYPES.map((type) => String(grandTotal[type.key]))], { bold: true })] : []),
    ]);

    if (multipleRacks) {
        y = drawSectionTitle(doc, ensureSpace(doc, y, 24), 'Liste du matériel (tous les racks)');
        drawTable(doc, y, [
            { header: 'Qté', width: 14, align: 'right' },
            { header: 'Marque', width: 50 },
            { header: 'Modèle', width: 80 },
            { header: 'Hauteur', width: 30, align: 'right' },
        ], groupMaterial(project.racks.flatMap((rack) => rack.items)).map((group) => [
            String(group.quantity),
            group.brand,
            isUnavailable(group.device) ? `${group.model} (indisponible chez MagScene)` : group.model,
            `${group.device.rackUnits}U${group.device.halfWidth ? ' ½' : ''}`,
        ]));
    }
}

/** Génère et télécharge le PDF du projet (tous les racks). */
export async function generateProjectPdf(project) {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    paintBackground(doc);

    for (const [index, rack] of project.racks.entries()) {
        if (index > 0) {
            newPage(doc);
        }
        await drawRack(doc, project, rack, index);
    }

    drawProjectPages(doc, project);
    drawFooters(doc);

    doc.save(`plan-rack_${fileSlug(project.name || project.racks[0]?.name)}.pdf`);
}
