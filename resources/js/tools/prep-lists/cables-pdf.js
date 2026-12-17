// Listes de préparation — fiche câbles PDF : un A4 paysage par onglet (Light, Son…), toujours
// la même forme. Les lignes vides et les colonnes de longueur non utilisées sont masquées,
// les cases vides ou à 0 restent blanches ; accessoires sous le tableau. Fond blanc, pensé pour
// l'impression.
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
    rule: [203, 213, 225],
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

function categoryTitle(table) {
    return table.pdfOnly ? table.label.toUpperCase() : `CÂBLES ${table.label.toUpperCase()}`;
}

function drawHeader(doc, header, table) {
    let y = PAGE.margin + 3;

    // Nom de l'affaire en premier, au-dessus de la catégorie.
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    setColor(doc, 'setTextColor', COLORS.text);
    doc.text(fit(doc, header.name || 'Liste de préparation', CONTENT_WIDTH * 0.6), PAGE.margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    setColor(doc, 'setTextColor', COLORS.muted);
    doc.text(pdfSafe(`Préparé par : ${header.prepared_by || '________________'}    Vérifié par : ________________`), PAGE.width - PAGE.margin, y, { align: 'right' });

    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    setColor(doc, 'setTextColor', COLORS.accent);
    doc.text(pdfSafe(categoryTitle(table)), PAGE.margin, y);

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

function drawColumnTitles(doc, y, lengths, cellWidth) {
    setColor(doc, 'setFillColor', [241, 245, 249]);
    doc.rect(PAGE.margin, y, CONTENT_WIDTH, ROW_HEIGHT, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    setColor(doc, 'setTextColor', COLORS.muted);
    doc.text('Câble', PAGE.margin + 1.5, y + ROW_HEIGHT * 0.7);
    lengths.forEach((length, index) => {
        doc.text(`${formatLength(length)} m`, PAGE.margin + LABEL_WIDTH + cellWidth * (index + 0.5), y + ROW_HEIGHT * 0.7, { align: 'center' });
    });
    doc.text('Total', PAGE.width - PAGE.margin - 1.5, y + ROW_HEIGHT * 0.7, { align: 'right' });
    return y + ROW_HEIGHT;
}

function drawCable(doc, y, row, lengths, cellWidth, quantities) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    setColor(doc, 'setTextColor', COLORS.text);
    doc.text(fit(doc, row.label, LABEL_WIDTH - 3), PAGE.margin + 1.5, y + ROW_HEIGHT * 0.7);

    let total = 0;
    lengths.forEach((length, index) => {
        const item = row.cells.get(length);
        const quantity = item ? quantities.get(item.id) ?? 0 : 0;
        total += quantity;
        if (!quantity) {
            return;
        }
        const x = PAGE.margin + LABEL_WIDTH + cellWidth * index;
        doc.setFont('helvetica', 'bold');
        setColor(doc, 'setTextColor', COLORS.text);
        doc.text(String(quantity), x + cellWidth / 2, y + ROW_HEIGHT * 0.7, { align: 'center' });
    });

    doc.setFont('helvetica', 'bold');
    setColor(doc, 'setTextColor', COLORS.text);
    doc.text(String(total), PAGE.width - PAGE.margin - 1.5, y + ROW_HEIGHT * 0.7, { align: 'right' });

    setColor(doc, 'setDrawColor', COLORS.rule);
    doc.setLineWidth(0.15);
    doc.line(PAGE.margin, y + ROW_HEIGHT, PAGE.width - PAGE.margin, y + ROW_HEIGHT);
    lengths.forEach((_, index) => {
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

// Colonnes du tableau des gélatines : code, désignation, format, commentaire, quantité.
const GEL_COLUMNS = [
    { key: 'code', label: 'Code', width: 24 },
    { key: 'name', label: 'Désignation', width: 100 },
    { key: 'format', label: 'Format', width: 56 },
    { key: 'comment', label: 'Commentaire', width: 78 },
    { key: 'quantity', label: 'Qté', width: 19, align: 'right' },
];

function drawGelColumnTitles(doc, y) {
    setColor(doc, 'setFillColor', [241, 245, 249]);
    doc.rect(PAGE.margin, y, CONTENT_WIDTH, ROW_HEIGHT, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    setColor(doc, 'setTextColor', COLORS.muted);
    let x = PAGE.margin;
    GEL_COLUMNS.forEach((column) => {
        const textX = column.align === 'right' ? x + column.width - 1.5 : x + 1.5;
        doc.text(column.label, textX, y + ROW_HEIGHT * 0.7, column.align === 'right' ? { align: 'right' } : {});
        x += column.width;
    });
    return y + ROW_HEIGHT;
}

function drawGelRow(doc, y, gel) {
    const values = {
        code: gel.code ?? '',
        name: gel.name,
        format: [gel.formatLabel, gel.formatNote ? `(${gel.formatNote})` : null].filter(Boolean).join(' '),
        comment: gel.comment ?? '',
        quantity: String(gel.quantity),
    };
    let x = PAGE.margin;
    GEL_COLUMNS.forEach((column) => {
        const bold = column.key === 'code' || column.key === 'quantity';
        doc.setFont('helvetica', bold ? 'bold' : 'normal');
        doc.setFontSize(column.key === 'comment' ? 7 : 8);
        setColor(doc, 'setTextColor', column.key === 'comment' ? COLORS.muted : COLORS.text);
        const width = column.width - 3;
        const textX = column.align === 'right' ? x + column.width - 1.5 : x + 1.5;
        doc.text(fit(doc, values[column.key], width), textX, y + ROW_HEIGHT * 0.7, column.align === 'right' ? { align: 'right' } : {});
        x += column.width;
    });
    setColor(doc, 'setDrawColor', COLORS.rule);
    doc.setLineWidth(0.15);
    doc.line(PAGE.margin, y + ROW_HEIGHT, PAGE.width - PAGE.margin, y + ROW_HEIGHT);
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
    const visibleFreeLines = (table) => (table.freeLines ?? []).filter((line) => line.quantity > 0 && line.name?.trim());
    const visibleGels = (table) => (table.gels ?? []).filter((gel) => gel.quantity > 0);
    // Colonnes du tableau : seulement les longueurs qui ont une quantité dans les lignes affichées.
    const usedLengths = (table, sections) => {
        const used = new Set();
        sections.forEach((section) => section.rows.forEach((row) => {
            table.lengths.forEach((length) => {
                const item = row.cells.get(length);
                if (item && quantityOf(item.id) > 0) {
                    used.add(length);
                }
            });
        }));
        return table.lengths.filter((length) => used.has(length));
    };
    let pageCount = 0;

    tables.forEach((table) => {
        const sections = visibleSections(table);
        const accessories = visibleAccessories(table);
        const freeLines = visibleFreeLines(table);
        const gels = visibleGels(table);
        if (!sections.length && !accessories.length && !freeLines.length && !gels.length) {
            return;
        }
        if (pageCount > 0) {
            doc.addPage();
        }
        pageCount++;
        const lengths = usedLengths(table, sections);
        const cellWidth = lengths.length ? (CONTENT_WIDTH - LABEL_WIDTH - TOTAL_WIDTH) / lengths.length : 0;
        let y = drawHeader(doc, header, table);

        if (lengths.length && sections.length) {
            y = drawColumnTitles(doc, y, lengths, cellWidth);
            sections.forEach((section) => {
                if (y + ROW_HEIGHT * 2 > bottom) {
                    doc.addPage();
                    y = drawColumnTitles(doc, drawHeader(doc, header, table), lengths, cellWidth);
                }
                y = drawSection(doc, y, section.name);
                section.rows.forEach((row) => {
                    if (y + ROW_HEIGHT > bottom) {
                        doc.addPage();
                        y = drawColumnTitles(doc, drawHeader(doc, header, table), lengths, cellWidth);
                    }
                    drawCable(doc, y, row, lengths, cellWidth, quantities);
                    y += ROW_HEIGHT;
                });
            });
        }

        // Gélatines : tableau groupé par fabricant et gamme.
        if (gels.length) {
            y = drawGelColumnTitles(doc, y);
            let currentGroup = null;
            gels.forEach((gel) => {
                const group = [gel.manufacturer, gel.range].filter(Boolean).join(' · ');
                if (group !== currentGroup) {
                    currentGroup = group;
                    if (y + ROW_HEIGHT * 2 > bottom) {
                        doc.addPage();
                        y = drawGelColumnTitles(doc, drawHeader(doc, header, table));
                    }
                    y = drawSection(doc, y, group);
                }
                if (y + ROW_HEIGHT > bottom) {
                    doc.addPage();
                    y = drawGelColumnTitles(doc, drawHeader(doc, header, table));
                }
                y = drawGelRow(doc, y, gel);
            });
        }

        // Accessoires (sans longueur) et articles libres : trois colonnes « désignation …… quantité ».
        const entries = [
            ...accessories.map((item) => ({ label: item.cable.row || item.name, quantity: quantityOf(item.id) })),
            ...freeLines.map((line) => ({ label: line.name.trim(), quantity: line.quantity })),
        ];
        if (entries.length) {
            const sectionName = table.pdfOnly ? 'Articles' : 'Accessoires';
            const columnWidth = CONTENT_WIDTH / 3;
            let index = 0;
            while (index < entries.length) {
                if (y + ROW_HEIGHT * 2 > bottom) {
                    doc.addPage();
                    y = drawHeader(doc, header, table);
                } else if (index === 0) {
                    y += 3;
                }
                y = drawSection(doc, y, sectionName);
                const rowsAvailable = Math.max(1, Math.floor((bottom - y) / ROW_HEIGHT));
                const perColumn = Math.min(Math.ceil((entries.length - index) / 3), rowsAvailable);
                const pageEntries = entries.slice(index, index + perColumn * 3);
                pageEntries.forEach((entry, position) => {
                    const column = Math.floor(position / perColumn);
                    const rowY = y + (position % perColumn) * ROW_HEIGHT;
                    const x = PAGE.margin + column * columnWidth;
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7.5);
                    setColor(doc, 'setTextColor', COLORS.text);
                    doc.text(fit(doc, entry.label, columnWidth - 14), x + 1.5, rowY + ROW_HEIGHT * 0.7);
                    doc.setFont('helvetica', 'bold');
                    setColor(doc, 'setTextColor', COLORS.text);
                    doc.text(String(entry.quantity), x + columnWidth - 3, rowY + ROW_HEIGHT * 0.7, { align: 'right' });
                });
                y += perColumn * ROW_HEIGHT;
                index += pageEntries.length;
                if (index < entries.length) {
                    doc.addPage();
                    y = drawHeader(doc, header, table);
                }
            }
        }

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        setColor(doc, 'setTextColor', COLORS.muted);
        const footerLabel = table.value === 'gelats'
            ? `${tableTotal(table, quantities)} gelats`
            : table.pdfOnly
                ? `${tableTotal(table, quantities)} articles`
                : `${tableTotal(table, quantities)} câbles et accessoires`;
        doc.text(footerLabel, PAGE.margin, PAGE.height - PAGE.margin);
        doc.text(pdfSafe(`Magscene Tools · ${new Date().toLocaleDateString('fr-FR')}`), PAGE.width - PAGE.margin, PAGE.height - PAGE.margin, { align: 'right' });
    });

    doc.save(`${filename}.pdf`);
}
