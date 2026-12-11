// Listes de préparation — fichier pour le logiciel de location, au format de MagPrep :
// UTF-8, tabulations, 3 colonnes (type de ligne, code article, quantité), fin de ligne CRLF.
import { groupLines } from './catalogue.js';

/** Même nettoyage que MagPrep : pas de tabulation ni de retour à la ligne, pas de formule. */
export function sanitizeTsvField(value) {
    const text = String(value ?? '').replace(/[\t\r\n]/g, ' ');
    return /^[=+\-@]/.test(text) ? `'${text}` : text;
}

export function buildPreparationTsv(lines) {
    const ordered = groupLines([...lines]).flatMap((group) => group.lines);
    if (!ordered.length) {
        return '';
    }

    return ordered
        .map((line) => [line.lineType, sanitizeTsvField(line.reference), Math.max(1, Number(line.quantity) || 1)].join('\t'))
        .join('\r\n') + '\r\n';
}

/** preparation_<affaire>_<nom>_<AAAA-MM-JJ>, comme dans MagPrep. */
export function exportFilename(listName, profile = {}) {
    const parts = ['preparation'];
    const affaire = String(listName ?? '').replace(/[^a-zA-Z0-9àâéèêëïîôùûüÿçÀÂÉÈÊËÏÎÔÙÛÜŸÇ _-]/g, '').trim().replace(/\s+/g, '-');
    if (affaire) {
        parts.push(affaire);
    }
    if (profile.nom) {
        parts.push(String(profile.nom).replace(/[^a-zA-Z0-9àâéèêëïîôùûüÿçÀÂÉÈÊËÏÎÔÙÛÜŸÇ_-]/g, ''));
    }
    parts.push(new Date().toISOString().slice(0, 10));

    return parts.join('_');
}

export function downloadFile(content, filename, type) {
    const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
    const link = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
