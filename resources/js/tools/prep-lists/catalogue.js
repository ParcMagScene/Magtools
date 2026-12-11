// Listes de préparation — fonctions pures sur la base matériel (reprise de MagPrep) :
// recherche, arborescence famille › catégorie › type, ordre des lignes.

export const TREE_SEPARATOR = '|||';
export const UNCLASSIFIED_LABEL = 'À classer';
export const FREE_LINES_LABEL = 'Lignes libres';

/** Ordre des familles choisi dans l'admin (les autres suivent par ordre alphabétique). */
let familyOrder = [];

export function setFamilyOrder(order) {
    familyOrder = Array.isArray(order) ? order : [];
}

/** Comparaison de deux familles selon l'ordre de l'admin, puis l'alphabet. */
function compareFamilies(a, b) {
    const rank = (family) => {
        const index = familyOrder.indexOf(family);
        return index === -1 ? Number.MAX_SAFE_INTEGER : index;
    };
    return rank(a) - rank(b) || a.localeCompare(b, 'fr');
}

/** Texte sans accents ni majuscules, pour comparer « Éclairage » et « eclairage ». */
export function normalize(value) {
    return String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function searchWords(terms) {
    return normalize(terms).split(/\s+/).filter(Boolean);
}

/**
 * Références dont le code ou la désignation contient chaque mot (« xlr 10 »). Passent en
 * premier : le code exact, puis les codes et désignations qui commencent par la recherche,
 * puis les désignations les plus courtes (« XLR M/F Long 10M » avant « XLR AES-EBU 4 paires… »).
 */
export function searchItems(items, terms, limit = 30) {
    const words = searchWords(terms);
    if (!words.length) {
        return [];
    }

    const matches = [];
    for (const item of items) {
        const reference = normalize(item.reference);
        const name = normalize(item.name);
        const haystack = `${reference} ${name}`;
        if (words.every((word) => haystack.includes(word))) {
            const score = (reference === words.join(' ') ? 0 : 1000)
                + (reference.startsWith(words[0]) ? 0 : 200)
                + (name.startsWith(words[0]) ? 0 : 100)
                + Math.min(99, name.length);
            matches.push({ item, score });
        }
    }

    return matches
        .sort((a, b) => a.score - b.score || a.item.reference.localeCompare(b.item.reference, 'fr', { numeric: true }))
        .slice(0, limit)
        .map((match) => match.item);
}

/** Met en valeur les mots recherchés (texte déjà échappé en entrée, sans accents comparés). */
export function highlight(escapedText, terms) {
    const words = searchWords(terms).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) {
        return escapedText;
    }

    const plain = normalize(escapedText);
    const ranges = [];
    words.forEach((word) => {
        const pattern = new RegExp(word, 'g');
        let match;
        while ((match = pattern.exec(plain)) !== null) {
            ranges.push([match.index, match.index + match[0].length]);
        }
    });

    if (!ranges.length) {
        return escapedText;
    }

    ranges.sort((a, b) => a[0] - b[0]);
    let result = '';
    let cursor = 0;
    ranges.forEach(([start, end]) => {
        if (start < cursor) {
            return;
        }
        result += escapedText.slice(cursor, start) + '<mark class="bg-transparent text-orange-600 dark:text-orange-400 font-semibold">' + escapedText.slice(start, end) + '</mark>';
        cursor = end;
    });

    return result + escapedText.slice(cursor);
}

/** Chemin d'une référence dans l'arborescence (les niveaux vides sont sautés). */
export function itemPath(item) {
    return [item.family || UNCLASSIFIED_LABEL, item.category, item.kind].filter(Boolean);
}

export function nodeKey(path) {
    return path.join(TREE_SEPARATOR);
}

/**
 * Arborescence : nœuds { key, label, path, children: Map, items: [], count }.
 * « À classer » (références sans famille) est rangé en dernier.
 */
export function buildTree(items) {
    const root = { key: '', label: '', path: [], children: new Map(), items: [], count: 0 };

    items.forEach((item) => {
        let node = root;
        node.count++;
        itemPath(item).forEach((label) => {
            if (!node.children.has(label)) {
                const path = [...node.path, label];
                node.children.set(label, { key: nodeKey(path), label, path, children: new Map(), items: [], count: 0 });
            }
            node = node.children.get(label);
            node.count++;
        });
        node.items.push(item);
    });

    const sortNode = (node) => {
        node.children = new Map([...node.children.entries()].sort(([a], [b]) => {
            if (a === UNCLASSIFIED_LABEL || b === UNCLASSIFIED_LABEL) {
                return a === UNCLASSIFIED_LABEL ? 1 : -1;
            }
            // Les familles (premier niveau) suivent l'ordre de l'admin ; le reste, l'alphabet.
            return node.path.length === 0 ? compareFamilies(a, b) : a.localeCompare(b, 'fr');
        }));
        node.items.sort((a, b) => a.reference.localeCompare(b.reference, 'fr', { numeric: true }));
        node.children.forEach(sortNode);
    };
    sortNode(root);

    return root;
}

/** Retrouve un nœud par sa clé (« Sonorisation|||Micro »). */
export function findNode(root, key) {
    let node = root;
    for (const label of key.split(TREE_SEPARATOR)) {
        node = node.children.get(label);
        if (!node) {
            return null;
        }
    }
    return node;
}

/** Groupe d'affichage d'une ligne : sa famille, « À classer » ou « Lignes libres ». */
export function lineGroup(line) {
    if (!line.itemId && !line.family) {
        return FREE_LINES_LABEL;
    }
    return line.family || UNCLASSIFIED_LABEL;
}

/**
 * Lignes regroupées par famille (ordre choisi dans l'admin, « À classer » puis « Lignes libres »
 * à la fin), triées par code article : c'est l'ordre de la page et des deux exports.
 *
 * @returns {{label: string, lines: object[]}[]}
 */
export function groupLines(lines) {
    const rank = (label) => (label === FREE_LINES_LABEL ? 2 : label === UNCLASSIFIED_LABEL ? 1 : 0);
    const groups = new Map();

    lines.forEach((line) => {
        const label = lineGroup(line);
        if (!groups.has(label)) {
            groups.set(label, []);
        }
        groups.get(label).push(line);
    });

    return [...groups.entries()]
        .sort(([a], [b]) => rank(a) - rank(b) || compareFamilies(a, b))
        .map(([label, groupLinesList]) => ({
            label,
            lines: groupLinesList.sort((a, b) => (a.reference || '').localeCompare(b.reference || '', 'fr', { numeric: true })
                || a.name.localeCompare(b.name, 'fr') || a.id - b.id),
        }));
}

export function totals(lines) {
    return { lines: lines.length, pieces: lines.reduce((sum, line) => sum + line.quantity, 0) };
}
