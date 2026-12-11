// Patch DMX — feuille de patch PDF (A4 portrait, fond blanc pour l'impression).
// Machines triées par univers puis adresse, un intertitre par univers, sur autant de pages que nécessaire.
import { jsPDF } from 'jspdf';
import { absoluteAddress, fixtureLabel, formatAddress, sortRows, universeUsage, UNIVERSE_SIZE } from './logic.js';

const PAGE = { width: 210, height: 297, margin: 12 };
const ROW_HEIGHT = 5.6;

const COLORS = {
    text: [15, 23, 42],
    muted: [100, 116, 139],
    rule: [203, 213, 225],
    band: [241, 245, 249],
    accent: [234, 88, 12],
};

/** Colonnes : position x (mm depuis la marge) et alignement. */
const COLUMNS = [
    { key: 'number', label: 'N°', x: 0 },
    { key: 'fixture', label: 'Machine', x: 14 },
    { key: 'mode', label: 'Mode', x: 82 },
    { key: 'channels', label: 'Canaux', x: 128, align: 'right' },
    { key: 'address', label: 'Adresse', x: 134 },
    { key: 'absolute', label: 'Abs.', x: 158, align: 'right' },
    { key: 'group', label: 'Groupe', x: 162 },
];

function setColor(doc, method, rgb) {
    doc[method](rgb[0], rgb[1], rgb[2]);
}

/** jsPDF (polices standard) ne connaît pas certains caractères typographiques. */
function pdfSafe(value) {
    return String(value ?? '').replace(/…/g, '...').replace(/[’‘]/g, '\'').replace(/[“”«»]/g, '"').replace(/[–—]/g, '-');
}

function slugify(value) {
    return (value || 'patch').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'patch';
}

function fit(doc, text, width) {
    return doc.splitTextToSize(pdfSafe(text), width)[0] ?? '';
}

function drawPageHeader(doc, patch, rows, pageNumber) {
    let y = PAGE.margin + 3;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    setColor(doc, 'setTextColor', COLORS.accent);
    doc.text('MAGSCENE · PATCH DMX', PAGE.margin, y);

    if (pageNumber === 1) {
        y += 7;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        setColor(doc, 'setTextColor', COLORS.text);
        doc.text(fit(doc, patch.name || 'Patch DMX', PAGE.width - PAGE.margin * 2), PAGE.margin, y);

        const usage = universeUsage(rows);
        const channels = rows.reduce((sum, row) => sum + row.channels, 0);
        y += 5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        setColor(doc, 'setTextColor', COLORS.muted);
        doc.text(`${rows.length} machines · ${channels} canaux · ${usage.length} univers`, PAGE.margin, y);

        doc.setFontSize(8);
        const summary = usage.map(({ universe, used }) => `U${universe} : ${used}/${UNIVERSE_SIZE}`).join('   ');
        doc.splitTextToSize(summary, PAGE.width - PAGE.margin * 2).slice(0, 2).forEach((line) => {
            y += 4;
            doc.text(line, PAGE.margin, y);
        });
    }

    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    setColor(doc, 'setTextColor', COLORS.muted);
    COLUMNS.forEach((column) => {
        doc.text(column.label.toUpperCase(), PAGE.margin + column.x, y, { align: column.align ?? 'left' });
    });

    y += 1.8;
    setColor(doc, 'setDrawColor', COLORS.rule);
    doc.setLineWidth(0.3);
    doc.line(PAGE.margin, y, PAGE.width - PAGE.margin, y);

    return y + 1;
}

function drawUniverseHeading(doc, universe, y) {
    setColor(doc, 'setFillColor', COLORS.band);
    doc.rect(PAGE.margin, y + 0.8, PAGE.width - PAGE.margin * 2, ROW_HEIGHT, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    setColor(doc, 'setTextColor', COLORS.accent);
    doc.text(`Univers ${universe}`, PAGE.margin + 1.5, y + ROW_HEIGHT * 0.8);
}

function drawRow(doc, row, y) {
    const baseline = y + ROW_HEIGHT * 0.72;
    const values = {
        number: String(row.number),
        fixture: fit(doc, fixtureLabel(row), 66),
        mode: fit(doc, row.mode, 34),
        channels: String(row.channels),
        address: formatAddress(row.universe, row.address),
        absolute: String(absoluteAddress(row.universe, row.address)),
        group: fit(doc, row.group, PAGE.width - PAGE.margin * 2 - 162),
    };

    doc.setFontSize(8.5);
    COLUMNS.forEach((column) => {
        const bold = column.key === 'number' || column.key === 'address';
        doc.setFont(column.key === 'address' ? 'courier' : 'helvetica', bold ? 'bold' : 'normal');
        setColor(doc, 'setTextColor', column.key === 'mode' || column.key === 'absolute' ? COLORS.muted : COLORS.text);
        doc.text(values[column.key], PAGE.margin + column.x, baseline, { align: column.align ?? 'left' });
    });

    setColor(doc, 'setDrawColor', COLORS.band);
    doc.setLineWidth(0.15);
    doc.line(PAGE.margin, y + ROW_HEIGHT, PAGE.width - PAGE.margin, y + ROW_HEIGHT);
}

/** Génère et télécharge la feuille de patch. */
export function generatePatchPdf(patch) {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const rows = sortRows(patch.rows, 'address');
    const bottom = PAGE.height - PAGE.margin - 6;
    let pageNumber = 1;
    let y = drawPageHeader(doc, patch, rows, pageNumber);
    let currentUniverse = null;

    rows.forEach((row) => {
        const needsHeading = row.universe !== currentUniverse;
        const needed = ROW_HEIGHT * (needsHeading ? 2.2 : 1);

        if (y + needed > bottom) {
            doc.addPage();
            pageNumber++;
            y = drawPageHeader(doc, patch, rows, pageNumber);
            if (!needsHeading) {
                drawUniverseHeading(doc, `${row.universe} (suite)`, y);
                y += ROW_HEIGHT * 1.2;
            }
        }

        if (needsHeading) {
            drawUniverseHeading(doc, row.universe, y);
            y += ROW_HEIGHT * 1.2;
            currentUniverse = row.universe;
        }

        drawRow(doc, row, y);
        y += ROW_HEIGHT;
    });

    const footerY = PAGE.height - PAGE.margin;
    for (let page = 1; page <= doc.getNumberOfPages(); page++) {
        doc.setPage(page);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        setColor(doc, 'setTextColor', COLORS.muted);
        doc.text(pdfSafe(`Magscene Tools · ${new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`), PAGE.width - PAGE.margin, footerY, { align: 'right' });
        doc.text(`Page ${page} / ${doc.getNumberOfPages()}`, PAGE.margin, footerY);
    }

    doc.save(`patch_${slugify(patch.name)}.pdf`);
}
