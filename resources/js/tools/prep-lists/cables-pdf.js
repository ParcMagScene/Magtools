// Listes de préparation — fiche câbles PDF : un A4 paysage par onglet (Light, Son…), toujours
// la même forme. Les lignes vides (quantité 0 partout) sont masquées automatiquement, 0 en gris
// dans les lignes remplies, case grisée quand la longueur n'existe pas au dépôt ; accessoires
// sous le tableau. Fond blanc, pensé pour l'impression.
import { jsPDF } from 'jspdf';
import { formatLength, rowTotal, tableTotal } from './cables.js';

const PAGE = { width: 297, height: 210, margin: 10 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const ROW_HEIGHT = 5.4;
const LABEL_WIDTH = 62;
const TOTAL_WIDTH = 14;

const COLORS = {
    text: [15, 23, 42],
    muted: [100, 116, 139],
    zero: [190, 197, 207],
    rule: [203, 213, 225],
    missing: [226, 232, 240],
    band: [255, 247, 237],
    accent: [234, 88, 12],
    accentDark: [194, 65, 12],
};

function setColor(doc, method, rgb) {
    doc[method](rgb[0], rgb[1], rgb[2]);
}

/** jsPDF (polices standard) ne connaît pas certains caractères typographiques. */
function pdfSafe(value) {
    return String(value ?? '').replace(/…/g, '...').replace(/[’‘]/g, '\'').replace(/[“”«»]/g, '"').replace(/[–—]/g, '-').replace(/•/g, '-');
}

function fit(doc, text, width) {
    return doc.splitTextToSize(pdfSafe(text), width)[0] ?? '';
}

function drawHeader(doc, header, table) {
    let y = PAGE.margin + 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    setColor(doc, 'setTextColor', COLORS.accent);
    doc.text(pdfSafe(`MAGSCENE · CÂBLES ${table.label.toUpperCase()}`), PAGE.margin, y);

    doc.setFont('helvetica', 'normal');
    setColor(doc, 'setTextColor', COLORS.muted);
    doc.text(pdfSafe(`Préparé par : ${header.prepared_by || '________________'}    Vérifié par : ________________`), PAGE.width - PAGE.margin, y, { align: 'right' });

    y += 6.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    setColor(doc, 'setTextColor', COLORS.text);
    doc.text(fit(doc, header.name || 'Liste de préparation', CONTENT_WIDTH * 0.6), PAGE.margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    setColor(doc, 'setTextColor', COLORS.muted);
    doc.text(pdfSafe([header.dates, header.venue].filter(Boolean).join(' · ')), PAGE.width - PAGE.margin, y, { align: 'right' });

    y += 3;
    setColor(doc, 'setDrawColor', COLORS.accent);
    doc.setLineWidth(0.5);
    doc.line(PAGE.margin, y, PAGE.width - PAGE.margin, y);

    return y + 3;
}

function drawColumnTitles(doc, y, table, cellWidth) {
    setColor(doc, 'setFillColor', [241, 245, 249]);
    doc.rect(PAGE.margin, y, CONTENT_WIDTH, ROW_HEIGHT, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    setColor(doc, 'setTextColor', COLORS.muted);
    doc.text('Câble', PAGE.margin + 1.5, y + ROW_HEIGHT * 0.7);
    table.lengths.forEach((length, index) => {
        doc.text(`${formatLength(length)} m`, PAGE.margin + LABEL_WIDTH + cellWidth * (index + 0.5), y + ROW_HEIGHT * 0.7, { align: 'center' });
    });
    doc.text('Total', PAGE.width - PAGE.margin - 1.5, y + ROW_HEIGHT * 0.7, { align: 'right' });
    return y + ROW_HEIGHT;
}

function drawCable(doc, y, row, table, cellWidth, quantities) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    setColor(doc, 'setTextColor', COLORS.text);
    doc.text(fit(doc, row.label, LABEL_WIDTH - 3), PAGE.margin + 1.5, y + ROW_HEIGHT * 0.7);

    let total = 0;
    table.lengths.forEach((length, index) => {
        const x = PAGE.margin + LABEL_WIDTH + cellWidth * index;
        const item = row.cells.get(length);
        if (!item) {
            setColor(doc, 'setFillColor', COLORS.missing);
            doc.rect(x, y, cellWidth, ROW_HEIGHT, 'F');
            return;
        }
        const quantity = quantities.get(item.id) ?? 0;
        total += quantity;
        doc.setFont('helvetica', quantity ? 'bold' : 'normal');
        setColor(doc, 'setTextColor', quantity ? COLORS.text : COLORS.zero);
        doc.text(String(quantity), x + cellWidth / 2, y + ROW_HEIGHT * 0.7, { align: 'center' });
    });

    doc.setFont('helvetica', total ? 'bold' : 'normal');
    setColor(doc, 'setTextColor', total ? COLORS.text : COLORS.zero);
    doc.text(String(total), PAGE.width - PAGE.margin - 1.5, y + ROW_HEIGHT * 0.7, { align: 'right' });

    setColor(doc, 'setDrawColor', COLORS.rule);
    doc.setLineWidth(0.15);
    doc.line(PAGE.margin, y + ROW_HEIGHT, PAGE.width - PAGE.margin, y + ROW_HEIGHT);
    table.lengths.forEach((_, index) => {
        const x = PAGE.margin + LABEL_WIDTH + cellWidth * index;
        doc.line(x, y, x, y + ROW_HEIGHT);
    });
}

function drawSection(doc, y, name) {
    setColor(doc, 'setFillColor', COLORS.band);
    doc.rect(PAGE.margin, y, CONTENT_WIDTH, ROW_HEIGHT, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    setColor(doc, 'setTextColor', COLORS.accentDark);
    doc.text(pdfSafe(name.toUpperCase()), PAGE.margin + 1.5, y + ROW_HEIGHT * 0.7);
    return y + ROW_HEIGHT;
}

/**
 * Génère et télécharge la fiche câbles (un ou plusieurs onglets).
 *
 * @param {{header: object, tables: object[], quantities: Map<number, number>, filename: string}} options
 */
export function generateCablesPdf({ header, tables, quantities, filename }) {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const bottom = PAGE.height - PAGE.margin - 6;
    const quantityOf = (id) => quantities.get(id) ?? 0;
    // Lignes vides masquées automatiquement dans le PDF : lignes sans quantité, sections et
    // accessoires sans quantité, et onglets entièrement vides.
    const visibleSections = (table) => table.sections
        .map((section) => ({ ...section, rows: section.rows.filter((row) => rowTotal(row, quantities) > 0) }))
        .filter((section) => section.rows.length);
    const visibleAccessories = (table) => table.accessories.filter((item) => quantityOf(item.id) > 0);
    let pageCount = 0;

    tables.forEach((table) => {
        const sections = visibleSections(table);
        const accessories = visibleAccessories(table);
        if (!sections.length && !accessories.length) {
            return;
        }
        if (pageCount > 0) {
            doc.addPage();
        }
        pageCount++;
        const cellWidth = table.lengths.length ? (CONTENT_WIDTH - LABEL_WIDTH - TOTAL_WIDTH) / table.lengths.length : 0;
        let y = drawHeader(doc, header, table);

        if (table.lengths.length && sections.length) {
            y = drawColumnTitles(doc, y, table, cellWidth);
            sections.forEach((section) => {
                if (y + ROW_HEIGHT * 2 > bottom) {
                    doc.addPage();
                    y = drawColumnTitles(doc, drawHeader(doc, header, table), table, cellWidth);
                }
                y = drawSection(doc, y, section.name);
                section.rows.forEach((row) => {
                    if (y + ROW_HEIGHT > bottom) {
                        doc.addPage();
                        y = drawColumnTitles(doc, drawHeader(doc, header, table), table, cellWidth);
                    }
                    drawCable(doc, y, row, table, cellWidth, quantities);
                    y += ROW_HEIGHT;
                });
            });
        }

        // Accessoires (sans longueur) : trois colonnes « désignation …… quantité ».
        if (accessories.length) {
            y += 3;
            if (y + ROW_HEIGHT * 2 > bottom) {
                doc.addPage();
                y = drawHeader(doc, header, table);
            }
            y = drawSection(doc, y, 'Accessoires');
            const columnWidth = CONTENT_WIDTH / 3;
            const perColumn = Math.ceil(accessories.length / 3);
            const startY = y;
            accessories.forEach((item, index) => {
                const column = Math.floor(index / perColumn);
                const rowY = startY + (index % perColumn) * ROW_HEIGHT;
                if (rowY + ROW_HEIGHT > bottom) {
                    return;
                }
                const x = PAGE.margin + column * columnWidth;
                const quantity = quantityOf(item.id);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7.5);
                setColor(doc, 'setTextColor', COLORS.text);
                doc.text(fit(doc, item.cable.row || item.name, columnWidth - 14), x + 1.5, rowY + ROW_HEIGHT * 0.7);
                doc.setFont('helvetica', 'bold');
                setColor(doc, 'setTextColor', COLORS.text);
                doc.text(String(quantity), x + columnWidth - 3, rowY + ROW_HEIGHT * 0.7, { align: 'right' });
            });
        }

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        setColor(doc, 'setTextColor', COLORS.muted);
        doc.text(`${tableTotal(table, quantities)} câbles et accessoires · case grisée = longueur absente du dépôt`, PAGE.margin, PAGE.height - PAGE.margin);
        doc.text(pdfSafe(`Magscene Tools · ${new Date().toLocaleDateString('fr-FR')}`), PAGE.width - PAGE.margin, PAGE.height - PAGE.margin, { align: 'right' });
    });

    doc.save(`${filename}.pdf`);
}
