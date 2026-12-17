// Listes de préparation — tableaux des câbles : une ligne par type de câble, une colonne par
// longueur, par onglet (Light, Son, Structure, Vidéo, Élec). Fonctions pures.
export const ACCESSORIES_SECTION = 'Accessoires';

/** « 1,5 » pour 1.5 m, « 10 » pour 10 m. */
export function formatLength(length) {
    return String(Math.round(length * 100) / 100).replace('.', ',');
}

/**
 * Tableaux par onglet à partir des références de la base (champ `cable`).
 *
 * @returns {{value: string, label: string, lengths: number[], sections: {name: string, rows: {label: string, cells: Map<number, object>}[]}[], accessories: object[], itemIds: Set<number>}[]}
 */
export function buildCableTables(items, categories) {
    return categories.map((category) => {
        const cableItems = items.filter((item) => item.cable?.category === category.value);
        const sections = new Map();
        const accessories = [];
        const lengths = new Set();

        cableItems.forEach((item) => {
            const length = item.cable.length ? Number(item.cable.length) : null;
            if (!length) {
                accessories.push(item);
                return;
            }

            const sectionName = item.cable.section || 'Câbles';
            const rowLabel = item.cable.row || item.name;
            if (!sections.has(sectionName)) {
                sections.set(sectionName, new Map());
            }
            const rows = sections.get(sectionName);
            if (!rows.has(rowLabel)) {
                rows.set(rowLabel, new Map());
            }
            // Deux références pour la même case (doublon au dépôt) : la première gagne, l'admin tranche.
            if (!rows.get(rowLabel).has(length)) {
                rows.get(rowLabel).set(length, item);
            }
            lengths.add(length);
        });

        return {
            ...category,
            lengths: [...lengths].sort((a, b) => a - b),
            sections: [...sections.entries()]
                .sort(([a], [b]) => a.localeCompare(b, 'fr'))
                .map(([name, rows]) => ({
                    name,
                    rows: [...rows.entries()]
                        .sort(([a], [b]) => a.localeCompare(b, 'fr', { numeric: true }))
                        .map(([label, cells]) => ({ label, cells })),
                })),
            accessories: accessories.sort((a, b) => (a.cable.row || a.name).localeCompare(b.cable.row || b.name, 'fr')),
            itemIds: new Set(cableItems.map((item) => item.id)),
        };
    }).filter((table) => table.itemIds.size > 0 || table.pdfOnly);
}

/** Quantité demandée par référence de la base (somme des lignes de la liste). */
export function quantitiesByItem(lines) {
    const quantities = new Map();
    lines.forEach((line) => {
        if (line.itemId) {
            quantities.set(line.itemId, (quantities.get(line.itemId) ?? 0) + line.quantity);
        }
    });
    return quantities;
}

/** Quantité totale d'une ligne de câbles : somme de ses cases. */
export function rowTotal(row, quantities) {
    let total = 0;
    row.cells.forEach((item) => {
        total += quantities.get(item.id) ?? 0;
    });
    return total;
}

export function tableTotal(table, quantities) {
    let total = 0;
    table.itemIds.forEach((id) => {
        total += quantities.get(id) ?? 0;
    });
    (table.freeLines ?? []).forEach((line) => {
        total += Number(line.quantity) || 0;
    });
    (table.gels ?? []).forEach((gel) => {
        total += Number(gel.quantity) || 0;
    });
    return total;
}

/** Lignes libres (articles « Autres » saisis par les utilisateurs). */
export function withFreeLines(tables, lines) {
    const freeLines = lines.filter((line) => !line.itemId);
    return tables.map((table) => (table.value === 'autres' ? { ...table, freeLines } : table));
}

/**
 * Lignes exportées dans Locmat : uniquement les références des catégories câbles.
 * Les catégories PDF-only (Conso, Gelats, Autres) et les lignes libres sont exclues.
 */
export function cablesForLocmat(lines, tables) {
    const itemIds = new Set(tables
        .filter((table) => !table.pdfOnly)
        .flatMap((table) => [
            ...table.sections.flatMap((section) => section.rows.flatMap((row) => [...row.cells.values()])),
            ...table.accessories,
        ])
        .map((item) => item.id));

    return lines.filter((line) => line.itemId && itemIds.has(line.itemId));
}
