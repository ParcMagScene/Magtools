// Listes de préparation — fiche câbles PDF : A4 portrait, plusieurs catégories par page quand
// elles tiennent. Chaque catégorie a sa couleur et son cadre ; chaque section (type) est cadrée
// dans un tableau à deux colonnes teintées : TYPE et LONGUEUR / DÉSIGNATION DE BASE, puis QTÉ.
// Les câbles sont groupés par type puis par longueur (3 m, 5 m, 10 m…), sans colonne Total.
// Les lignes vides sont masquées et les cases sans quantité restent absentes.
import { jsPDF } from 'jspdf';
import { formatLength, rowTotal } from './cables.js';

const PAGE = { width: 210, height: 297, margin: 12 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const ROW_HEIGHT = 5.5;
const TYPE_WIDTH = 38;
const QTY_WIDTH = 18;
const DESIGN_WIDTH = CONTENT_WIDTH - TYPE_WIDTH - QTY_WIDTH;
const DESIGN_X = PAGE.margin + TYPE_WIDTH;
const QTY_RIGHT_X = PAGE.width - PAGE.margin - 2;
const CATEGORY_BAND_HEIGHT = 9;
const CATEGORY_GAP = 5;
// Bandeau de catégorie + titres + première section + première ligne.
const CATEGORY_MIN_SPACE = CATEGORY_BAND_HEIGHT + ROW_HEIGHT * 4 + 1;

const COLORS = {
    text: [15, 23, 42],
    muted: [100, 116, 139],
    rule: [226, 232, 240],
    headFill: [241, 245, 249],
    sectionFill: [248, 250, 252],
};

// Une couleur par onglet : Son bleu, Light jaune, Structure vert, Vidéo rose, Élec rouge…
const CATEGORY_COLORS = {
    light: { fill: [254, 240, 138], text: [113, 63, 18], accent: [202, 138, 4] },
    son: { fill: [219, 234, 254], text: [30, 64, 175], accent: [37, 99, 235] },
    structure: { fill: [220, 252, 231], text: [22, 101, 52], accent: [22, 163, 74] },
    video: { fill: [252, 231, 243], text: [157, 23, 77], accent: [219, 39, 119] },
    elec: { fill: [254, 226, 226], text: [153, 27, 27], accent: [220, 38, 38] },
    conso: { fill: [243, 232, 255], text: [91, 33, 182], accent: [124, 58, 237] },
    gelats: { fill: [255, 237, 213], text: [154, 52, 18], accent: [234, 88, 12] },
    autres: { fill: [233, 240, 246], text: [51, 65, 85], accent: [100, 116, 139] },
};
function paletteFor(table) {
    return CATEGORY_COLORS[table.value] ?? CATEGORY_COLORS.autres;
}

/** Mélange une couleur avec du blanc : 0 = couleur d'origine, 1 = blanc. */
function tint(rgb, white) {
    return rgb.map((channel) => Math.round(channel + (255 - channel) * white));
}

/** Fonds très clairs des colonnes TYPE et LONGUEUR / DÉSIGNATION DE BASE. */
function columnTints(palette) {
    return {
        type: tint(palette.fill, 0.68),
        base: tint(palette.fill, 0.82),
    };
}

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

function drawPageHeader(doc, header) {
    const rightX = PAGE.width - PAGE.margin;

    // Nom de l'affaire et date / lieu sur la première ligne.
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    setColor(doc, 'setTextColor', COLORS.text);
    doc.text(fit(doc, header.name || 'Liste de préparation', CONTENT_WIDTH - 68), PAGE.margin, PAGE.margin + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    setColor(doc, 'setTextColor', COLORS.muted);
    doc.text(fit(doc, [header.dates, header.venue].filter(Boolean).join(' · '), 64), rightX, PAGE.margin + 4.3, { align: 'right' });

    // Préparé par / vérifié par sur la deuxième ligne.
    doc.setFontSize(7.5);
    doc.text(fit(doc, `Préparé par : ${header.prepared_by || '________________'}`, CONTENT_WIDTH - 68), PAGE.margin, PAGE.margin + 9);
    doc.text('Vérifié par : ____________', rightX, PAGE.margin + 9, { align: 'right' });

    return PAGE.margin + 12;
}

function drawCategoryBand(doc, y, table) {
    const palette = paletteFor(table);
    setColor(doc, 'setFillColor', palette.fill);
    doc.rect(PAGE.margin, y, CONTENT_WIDTH, CATEGORY_BAND_HEIGHT, 'F');
    setColor(doc, 'setFillColor', palette.accent);
    doc.rect(PAGE.margin, y, 1.8, CATEGORY_BAND_HEIGHT, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    setColor(doc, 'setTextColor', palette.text);
    doc.text(fit(doc, categoryTitle(table), CONTENT_WIDTH - 7), PAGE.margin + 4.5, y + 6);

    return y + CATEGORY_BAND_HEIGHT;
}

/** Fonds très clairs et séparateurs des colonnes TYPE et LONGUEUR / DÉSIGNATION DE BASE. */
function drawColumnFills(doc, y, tints) {
    setColor(doc, 'setFillColor', tints.type);
    doc.rect(PAGE.margin, y, TYPE_WIDTH, ROW_HEIGHT, 'F');
    setColor(doc, 'setFillColor', tints.base);
    doc.rect(DESIGN_X, y, DESIGN_WIDTH, ROW_HEIGHT, 'F');
    setColor(doc, 'setDrawColor', COLORS.rule);
    doc.setLineWidth(0.15);
    doc.line(DESIGN_X, y, DESIGN_X, y + ROW_HEIGHT);
    doc.line(DESIGN_X + DESIGN_WIDTH, y, DESIGN_X + DESIGN_WIDTH, y + ROW_HEIGHT);
}

function drawColumnTitles(doc, y, table) {
    const palette = paletteFor(table);
    const tints = columnTints(palette);
    setColor(doc, 'setFillColor', COLORS.headFill);
    doc.rect(PAGE.margin, y, CONTENT_WIDTH, ROW_HEIGHT, 'F');
    drawColumnFills(doc, y, tints);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    setColor(doc, 'setTextColor', COLORS.muted);
    doc.text('TYPE', PAGE.margin + 3, y + ROW_HEIGHT * 0.7);
    doc.text('LONGUEUR / DÉSIGNATION DE BASE', DESIGN_X + 3, y + ROW_HEIGHT * 0.7);
    doc.text('QTÉ', QTY_RIGHT_X, y + ROW_HEIGHT * 0.7, { align: 'right' });

    setColor(doc, 'setDrawColor', palette.accent);
    doc.setLineWidth(0.35);
    doc.line(PAGE.margin, y + ROW_HEIGHT, PAGE.width - PAGE.margin, y + ROW_HEIGHT);
    return y + ROW_HEIGHT + 0.6;
}

/** Une ligne du tableau câbles : désignation dans la deuxième colonne et quantité à droite. */
function drawRow(doc, y, tints, { label, quantity = null, muted = false, bold = false, indent = 3 }) {
    drawColumnFills(doc, y, tints);
    if (label !== null) {
        doc.setFont('helvetica', bold ? 'bold' : 'normal');
        doc.setFontSize(bold ? 8 : 7.8);
        setColor(doc, 'setTextColor', muted ? COLORS.muted : COLORS.text);
        doc.text(fit(doc, label, DESIGN_WIDTH - 6), DESIGN_X + indent, y + ROW_HEIGHT * 0.7);
    }
    if (quantity !== null) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.8);
        setColor(doc, 'setTextColor', COLORS.text);
        doc.text(String(quantity), QTY_RIGHT_X, y + ROW_HEIGHT * 0.7, { align: 'right' });
    }
    drawRule(doc, y + ROW_HEIGHT);
    return y + ROW_HEIGHT;
}

/** Nom de la section (type) dans la colonne de gauche, sur une ou plusieurs lignes. */
function drawSectionLabel(doc, y, label, palette) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.3);
    setColor(doc, 'setTextColor', palette.text);
    doc.splitTextToSize(pdfSafe(label), TYPE_WIDTH - 5)
        .forEach((line, index) => doc.text(line, PAGE.margin + 2.5, y + 3.7 + index * 3.3));
}

function drawSectionBand(doc, y, name, palette) {
    setColor(doc, 'setFillColor', COLORS.sectionFill);
    doc.rect(PAGE.margin, y, CONTENT_WIDTH, ROW_HEIGHT, 'F');
    setColor(doc, 'setFillColor', palette.accent);
    doc.rect(PAGE.margin, y, 1.2, ROW_HEIGHT, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    setColor(doc, 'setTextColor', palette.text);
    doc.text(fit(doc, name.toUpperCase(), CONTENT_WIDTH - 6), PAGE.margin + 3, y + ROW_HEIGHT * 0.7);
    drawRule(doc, y + ROW_HEIGHT);
    return y + ROW_HEIGHT;
}

function drawRule(doc, y) {
    setColor(doc, 'setDrawColor', COLORS.rule);
    doc.setLineWidth(0.15);
    doc.line(PAGE.margin, y, PAGE.width - PAGE.margin, y);
}

// Colonnes du tableau des gélatines : code, désignation, format, commentaire, quantité.
const GEL_COLUMNS = [
    { key: 'code', label: 'Code', width: 18, bold: true, size: 8 },
    { key: 'name', label: 'Désignation', width: 64, size: 8 },
    { key: 'format', label: 'Format', width: 58, size: 7.5 },
    { key: 'comment', label: 'Commentaire', width: 34, size: 7, muted: true },
    { key: 'quantity', label: 'Qté', width: 12, align: 'right', bold: true, size: 8 },
];

function drawGelColumnTitles(doc, y, table) {
    const palette = paletteFor(table);
    setColor(doc, 'setFillColor', COLORS.headFill);
    doc.rect(PAGE.margin, y, CONTENT_WIDTH, ROW_HEIGHT, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    setColor(doc, 'setTextColor', COLORS.muted);
    let x = PAGE.margin;
    GEL_COLUMNS.forEach((column) => {
        const textX = column.align === 'right' ? x + column.width - 2 : x + 2;
        doc.text(column.label, textX, y + ROW_HEIGHT * 0.7, column.align === 'right' ? { align: 'right' } : {});
        x += column.width;
    });
    setColor(doc, 'setDrawColor', palette.accent);
    doc.setLineWidth(0.35);
    doc.line(PAGE.margin, y + ROW_HEIGHT, PAGE.width - PAGE.margin, y + ROW_HEIGHT);
    return y + ROW_HEIGHT + 0.6;
}

function drawGelRow(doc, y, gel) {
    const values = {
        code: gel.code ?? '',
        name: gel.name,
        format: [
            gel.formatLabel,
            gel.formatSize ? `(${gel.formatSize})` : null,
            gel.formatNote ? `(${gel.formatNote})` : null,
        ].filter(Boolean).join(' '),
        comment: gel.comment ?? '',
        quantity: String(gel.quantity),
    };
    let x = PAGE.margin;
    GEL_COLUMNS.forEach((column) => {
        doc.setFont('helvetica', column.bold ? 'bold' : 'normal');
        doc.setFontSize(column.size);
        setColor(doc, 'setTextColor', column.muted ? COLORS.muted : COLORS.text);
        const textX = column.align === 'right' ? x + column.width - 2 : x + 2;
        doc.text(fit(doc, values[column.key], column.width - 4), textX, y + ROW_HEIGHT * 0.7, column.align === 'right' ? { align: 'right' } : {});
        x += column.width;
    });
    drawRule(doc, y + ROW_HEIGHT);
    return y + ROW_HEIGHT;
}

/**
 * Génère et télécharge la fiche câbles (un ou plusieurs onglets).
 *
 * @param {{header: object, tables: object[], quantities: Map<number, number>, filename: string}} options
 */
export function generateCablesPdf({ header, tables, quantities, filename }) {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const bottom = PAGE.height - PAGE.margin - 6;
    const quantityOf = (id) => quantities.get(id) ?? 0;
    const today = pdfSafe(`Magscene Tools · ${new Date().toLocaleDateString('fr-FR')}`);

    // Lignes vides masquées automatiquement dans le PDF : lignes sans quantité, sections et
    // accessoires sans quantité, et onglets entièrement vides.
    const visibleSections = (table) => table.sections
        .map((section) => ({ ...section, rows: section.rows.filter((row) => rowTotal(row, quantities) > 0) }))
        .filter((section) => section.rows.length);
    const visibleAccessories = (table) => table.accessories.filter((item) => quantityOf(item.id) > 0);
    const visibleFreeLines = (table) => (table.freeLines ?? []).filter((line) => line.quantity > 0 && line.name?.trim());
    const visibleGels = (table) => (table.gels ?? []).filter((gel) => gel.quantity > 0);
    const pages = [];
    let pageStarted = false;
    let y = 0;
    const startPage = () => {
        if (pageStarted) {
            doc.addPage();
        }
        pageStarted = true;
        pages.push(0);
        return drawPageHeader(doc, header);
    };
    const addQuantity = (quantity) => {
        pages[pages.length - 1] += Number(quantity) || 0;
    };

    tables.forEach((table) => {
        const sections = visibleSections(table);
        const accessories = visibleAccessories(table);
        const freeLines = visibleFreeLines(table);
        const gels = visibleGels(table);
        const consoOrder = new Map((table.consoTypes ?? []).map((type, index) => [type.name, index]));
        const consoGroups = table.value === 'conso'
            ? [...accessories.reduce((groups, item) => {
                const name = item.cable.section || 'Conso';
                if (!groups.has(name)) {
                    groups.set(name, []);
                }
                groups.get(name).push(item);
                return groups;
            }, new Map())]
                .map(([name, items]) => ({ name, rows: items.map((item) => ({ label: item.cable.row || item.name, quantity: quantityOf(item.id) })) }))
                .sort((a, b) => (consoOrder.get(a.name) ?? 9999) - (consoOrder.get(b.name) ?? 9999) || a.name.localeCompare(b.name, 'fr'))
            : [];
        const entries = [
            ...(table.value === 'conso' ? [] : accessories.map((item) => ({ label: item.cable.row || item.name, quantity: quantityOf(item.id) }))),
            ...freeLines.map((line) => ({ label: line.name.trim(), quantity: line.quantity })),
        ];
        const hasCables = sections.length > 0 || consoGroups.length > 0 || entries.length > 0;
        const hasGels = gels.length > 0;
        if (!hasCables && !hasGels) {
            return;
        }

        const palette = paletteFor(table);
        const tints = columnTints(palette);
        let categoryFrameTop = null;
        let sectionFrameTop = null;
        let sectionLabel = null;

        const drawFrame = (top, endY, width) => {
            if (endY <= top) {
                return;
            }
            setColor(doc, 'setDrawColor', palette.accent);
            doc.setLineWidth(width);
            doc.rect(PAGE.margin, top, CONTENT_WIDTH, endY - top, 'S');
        };
        const closeCategoryFrame = (endY) => {
            if (categoryFrameTop !== null) {
                drawFrame(categoryFrameTop, endY, 0.5);
                categoryFrameTop = null;
            }
        };
        const closeSectionFrame = (endY) => {
            if (sectionFrameTop !== null) {
                drawFrame(sectionFrameTop, endY, 0.4);
                sectionFrameTop = null;
            }
        };
        const startSection = (topY, label, continued) => {
            sectionFrameTop = topY;
            sectionLabel = `${label.toUpperCase()}${continued ? ' (suite)' : ''}`;
        };
        const renderRow = (rowY, options) => {
            const nextY = drawRow(doc, rowY, tints, options);
            if (sectionLabel) {
                drawSectionLabel(doc, rowY, sectionLabel, palette);
                sectionLabel = null;
            }
            return nextY;
        };

        const materialTitles = (top) => drawColumnTitles(doc, top, table);
        const gelTitles = (top) => drawGelColumnTitles(doc, top, table);
        let titlesForNextPage = hasCables ? materialTitles : gelTitles;

        if (!pageStarted || y + CATEGORY_GAP + CATEGORY_MIN_SPACE > bottom) {
            y = startPage();
        } else {
            y += CATEGORY_GAP;
        }
        categoryFrameTop = y;
        y = titlesForNextPage(drawCategoryBand(doc, y, table));
        const nextPage = () => {
            closeSectionFrame(y);
            closeCategoryFrame(y);
            y = startPage();
            categoryFrameTop = y;
            return titlesForNextPage(drawCategoryBand(doc, y, table));
        };
        const breakSectionPage = (label) => {
            closeSectionFrame(y);
            y = nextPage();
            startSection(y, label, true);
        };

        // Câbles : section (type) cadrée, puis type de câble, puis une ligne par longueur demandée.
        sections.forEach((section) => {
            const rows = section.rows
                .map((row) => ({
                    label: row.label,
                    entries: table.lengths
                        .map((length) => {
                            const item = row.cells.get(length);
                            return { length, quantity: item ? quantityOf(item.id) : 0 };
                        })
                        .filter((entry) => entry.quantity > 0),
                }))
                .filter((row) => row.entries.length);
            if (!rows.length) {
                return;
            }
            if (y + ROW_HEIGHT * 3 > bottom) {
                y = nextPage();
            }
            startSection(y, section.name, false);
            rows.forEach((row) => {
                if (y + ROW_HEIGHT * 2 > bottom) {
                    breakSectionPage(section.name);
                }
                y = renderRow(y, { label: row.label, bold: true });
                row.entries.forEach((entry) => {
                    if (y + ROW_HEIGHT > bottom) {
                        breakSectionPage(section.name);
                        y = renderRow(y, { label: `${row.label} (suite)`, bold: true });
                    }
                    addQuantity(entry.quantity);
                    y = renderRow(y, { label: `${formatLength(entry.length)} m`, quantity: entry.quantity, muted: true, indent: 6 });
                });
            });
            closeSectionFrame(y);
        });

        // Conso : un cadre par type, puis une ligne par référence demandée.
        consoGroups.forEach((group) => {
            if (y + ROW_HEIGHT * 2 > bottom) {
                y = nextPage();
            }
            startSection(y, group.name, false);
            group.rows.forEach((row) => {
                if (y + ROW_HEIGHT > bottom) {
                    breakSectionPage(group.name);
                }
                addQuantity(row.quantity);
                y = renderRow(y, { label: row.label, quantity: row.quantity });
            });
            closeSectionFrame(y);
        });

        // Accessoires (sans longueur) et articles libres : type puis désignation exacte, quantité.
        if (entries.length) {
            const sectionName = table.pdfOnly ? 'Articles' : 'Accessoires';
            if (y + ROW_HEIGHT * 2 > bottom) {
                y = nextPage();
            }
            startSection(y, sectionName, false);
            entries.forEach((entry) => {
                if (y + ROW_HEIGHT > bottom) {
                    breakSectionPage(sectionName);
                }
                addQuantity(entry.quantity);
                y = renderRow(y, { label: entry.label, quantity: entry.quantity });
            });
            closeSectionFrame(y);
        }

        // Gélatines : tableau groupé par fabricant et gamme.
        if (hasGels) {
            if (hasCables) {
                titlesForNextPage = gelTitles;
                if (y + ROW_HEIGHT * 2 > bottom) {
                    y = nextPage();
                } else {
                    y += 2;
                    y = gelTitles(y);
                }
            }
            let currentGroup = null;
            gels.forEach((gel) => {
                const group = [gel.manufacturer, gel.range].filter(Boolean).join(' · ') || 'Gélatines';
                if (group !== currentGroup) {
                    currentGroup = group;
                    if (y + ROW_HEIGHT * 2 > bottom) {
                        y = nextPage();
                    }
                    y = drawSectionBand(doc, y, group, palette);
                } else if (y + ROW_HEIGHT > bottom) {
                    y = nextPage();
                    y = drawSectionBand(doc, y, group, palette);
                }
                addQuantity(gel.quantity);
                y = drawGelRow(doc, y, gel);
            });
        }

        closeCategoryFrame(y);
    });

    // Pied de page sur chaque page : total des articles de la page, numéro de page et date.
    const totalPages = pages.length;
    pages.forEach((total, index) => {
        doc.setPage(index + 1);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        setColor(doc, 'setTextColor', COLORS.muted);
        doc.text(`${total} article${total > 1 ? 's' : ''}`, PAGE.margin, PAGE.height - PAGE.margin + 0.5);
        doc.text(`Page ${index + 1} / ${totalPages}`, PAGE.width / 2, PAGE.height - PAGE.margin + 0.5, { align: 'center' });
        doc.text(today, PAGE.width - PAGE.margin, PAGE.height - PAGE.margin + 0.5, { align: 'right' });
    });

    doc.save(`${filename}.pdf`);
}
