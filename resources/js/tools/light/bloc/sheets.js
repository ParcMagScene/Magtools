// Bloc — feuilles imprimables (fond blanc) : récap par emplacement et plan bloc.
// Le même HTML sert à l'aperçu dans la page et à la fenêtre d'impression (PDF via le navigateur).
import {
    BLOCK_TYPES,
    blockSummary,
    connectionChecks,
    formatNumber,
    formatUnivAddress,
    groupByPlace,
    PHASES,
    socketLoad,
} from './logic.js';

export const PHASE_COLORS = { L1: '#c8a27a', L2: '#4b5563', L3: '#cbd5e1' };
const PHASE_TEXT = { L1: '#3b2a17', L2: '#ffffff', L3: '#1e293b' };
const LEVEL_COLORS = { ok: ['#ecfdf5', '#047857'], warn: ['#fef3c7', '#b45309'], over: ['#fee2e2', '#b91c1c'] };

export const SHEET_CSS = `
.bs { font-family: Figtree, Helvetica, Arial, sans-serif; color: #0f172a; font-size: 12px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.bs * { box-sizing: border-box; }
.bs-title { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 8px; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 10px; }
.bs-title b { font-size: 17px; }
.bs-muted { color: #64748b; }
.bs-legend { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-bottom: 12px; color: #475569; }
.bs-legend span { display: inline-flex; align-items: center; gap: 5px; }
.bs-sw { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
.bs-places { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr)); gap: 10px; align-items: start; }
.bs table { width: 100%; border-collapse: collapse; }
.bs-place { border: 1px solid #0f172a; }
.bs-place th { background: #0f172a; color: #fff; text-align: left; padding: 5px 7px; font-size: 11.5px; }
.bs-place th small { font-weight: 400; opacity: .75; }
.bs-place td { padding: 3px 7px; border-top: 1px solid #e2e8f0; }
.bs-place td.bs-addr { text-align: right; font-family: "JetBrains Mono", Consolas, monospace; font-variant-numeric: tabular-nums; }
.bs-none { color: #94a3b8; font-style: italic; }
.bs-blocks { display: grid; grid-template-columns: repeat(auto-fill, minmax(22rem, 1fr)); gap: 14px; align-items: start; }
.bs-block { border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; break-inside: avoid; }
.bs-block h3 { margin: 0; padding: 6px 10px; background: #0f172a; color: #fff; font-size: 13px; display: flex; justify-content: space-between; }
.bs-block td, .bs-block th { padding: 3px 6px; border-top: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
.bs-block th { font-size: 10px; text-transform: uppercase; color: #64748b; }
.bs-num { text-align: right !important; font-variant-numeric: tabular-nums; white-space: nowrap; }
.bs-phase { display: inline-block; min-width: 24px; text-align: center; border-radius: 4px; font-weight: 700; font-size: 10.5px; padding: 1px 3px; }
.bs-over { color: #b91c1c; font-weight: 700; }
.bs-alert { color: #b91c1c; font-size: 10.5px; }
.bs-phases { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 8px 10px; border-top: 1px solid #cbd5e1; }
.bs-phases div { border-radius: 6px; padding: 4px 6px; }
.bs-foot { padding: 4px 10px 8px; color: #475569; }
.bs-summary { margin-top: 16px; break-inside: avoid; }
.bs-summary td, .bs-summary th { padding: 4px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; }
.bs-summary tr.bs-total td { font-weight: 800; border-top: 2px solid #0f172a; }
.bs-cell { display: inline-block; padding: 1px 6px; border-radius: 5px; font-weight: 700; }
.bs-checks { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
.bs-checks div { padding: 8px 10px; border-radius: 8px; }
`;

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[character]));
}

export function modelLabel(model) {
    return model ? [model.manufacturer, model.model].filter(Boolean).join(' ') : 'Modèle inconnu';
}

function legend(models, usedKeys) {
    return `<div class="bs-legend">${models.filter((model) => usedKeys.has(model.key))
        .map((model) => `<span><i class="bs-sw" style="background:${model.color}"></i>${escapeHtml(modelLabel(model))}</span>`).join('')}</div>`;
}

function generatedAt() {
    return new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Récap par emplacement : un tableau par emplacement, couleur du modèle sur chaque ligne. */
export function placesSheetHtml(show) {
    const models = Object.values(show.models);
    const modelsByKey = new Map(models.map((model) => [model.key, model]));
    const usedKeys = new Set(show.fixtures.map((fixture) => fixture.modelKey));

    const tables = groupByPlace(show.fixtures).filter((group) => group.place || group.fixtures.length).map((group) => `
        <table class="bs-place">
            <tr><th colspan="2">${escapeHtml(group.label)} <small>· ${group.fixtures.length}</small></th></tr>
            <tr><th>ID</th><th style="text-align:right">Univ.Adr</th></tr>
            ${group.fixtures.map((fixture) => {
                const color = modelsByKey.get(fixture.modelKey)?.color ?? '#94a3b8';
                const address = formatUnivAddress(fixture.universe, fixture.address);
                return `<tr style="background:${color}2e"><td><b>${fixture.id}</b></td><td class="bs-addr">${address ?? '<span class="bs-none">—</span>'}</td></tr>`;
            }).join('')}
        </table>`).join('');

    return `<div class="bs">
        <div class="bs-title"><b>${escapeHtml(show.name || 'Spectacle')} — ${show.fixtures.length} machine${show.fixtures.length > 1 ? 's' : ''}</b><span class="bs-muted">Généré le ${generatedAt()}</span></div>
        ${legend(models, usedKeys)}
        <div class="bs-places">${tables}</div>
    </div>`;
}

function levelCell(value, level, decimals = 2) {
    const [background, color] = LEVEL_COLORS[level];
    return `<span class="bs-cell" style="background:${background};color:${color}">${formatNumber(value, decimals)}</span>`;
}

/** Plan bloc complet + récap général, pour l'impression. */
export function blocksSheetHtml(show, context) {
    const blocks = show.blocks.map((block) => {
        const summary = blockSummary(block, context);
        const rows = block.sockets.map((socket, index) => {
            const load = socketLoad(socket, context);
            const alerts = [
                ...load.unknown.map((id) => `ID ${id} inconnu`),
                ...load.noPower.map((label) => `${escapeHtml(label)} : conso non renseignée`),
            ];
            const items = [
                ...load.groups.map((group) => `${group.count}× ${escapeHtml(group.label)}`),
                ...load.externals.map((external) => `<i>${escapeHtml(external.label)}</i>`),
            ];
            return `<tr>
                <td class="bs-num">${index + 1}</td>
                <td><span class="bs-phase" style="background:${PHASE_COLORS[socket.phase]};color:${PHASE_TEXT[socket.phase]}">${socket.phase}</span></td>
                <td>${escapeHtml(socket.ids)}</td>
                <td>${items.join(', ')}${alerts.length ? `<div class="bs-alert">${alerts.join(' · ')}</div>` : ''}</td>
                <td class="bs-num">${load.watts ? formatNumber(load.watts) : ''}</td>
                <td class="bs-num ${load.over ? 'bs-over' : ''}">${load.watts ? formatNumber(load.amps, 2) : ''}</td>
            </tr>`;
        }).join('');

        return `<div class="bs-block">
            <h3><span>${escapeHtml(block.name)}</span><span>${BLOCK_TYPES[block.type].label}</span></h3>
            <table><tr><th>PC</th><th>Ph.</th><th>ID</th><th>Machines</th><th class="bs-num">W</th><th class="bs-num">A</th></tr>${rows}</table>
            <div class="bs-phases">${PHASES.map((phase) => {
                const entry = summary.phases[phase];
                const [background, color] = LEVEL_COLORS[entry.level];
                return `<div style="background:${background};color:${color}"><b>${phase}</b> ${formatNumber(entry.watts)} W · ${formatNumber(entry.amps, 2)} A · ${formatNumber(entry.percent)} %</div>`;
            }).join('')}</div>
            <div class="bs-foot">Total ${formatNumber(summary.totalWatts)} W · phase la plus chargée ${formatNumber(summary.maxAmps, 2)} A · déséquilibre ${formatNumber(summary.imbalance, 2)} A</div>
        </div>`;
    }).join('');

    return `<div class="bs">
        <div class="bs-title"><b>${escapeHtml(show.name || 'Spectacle')} — plan bloc</b><span class="bs-muted">${show.settings.voltage} V · cos φ ${String(show.settings.cosPhi).replace('.', ',')} · généré le ${generatedAt()}</span></div>
        <div class="bs-blocks">${blocks}</div>
        <div class="bs-summary">${summaryHtml(show, context)}</div>
    </div>`;
}

/** Tableau de tous les blocs + contrôles (page et impression). */
export function summaryHtml(show, context) {
    if (!show.blocks.length) {
        return '<p class="bs-muted">Aucun bloc pour l\'instant : ajoute un bloc 63A ou 32A ci-dessus.</p>';
    }

    const totals = { L1: 0, L2: 0, L3: 0, watts: 0 };
    const rows = show.blocks.map((block) => {
        const summary = blockSummary(block, context);
        PHASES.forEach((phase) => {
            totals[phase] += summary.phases[phase].amps;
        });
        totals.watts += summary.totalWatts;
        return `<tr><td>${escapeHtml(block.name)}</td><td>${BLOCK_TYPES[block.type].label}</td>${PHASES.map((phase) => `<td>${levelCell(summary.phases[phase].amps, summary.phases[phase].level)}</td>`).join('')}<td class="bs-num">${formatNumber(summary.totalWatts)}</td></tr>`;
    }).join('');

    const checks = connectionChecks(show.fixtures, show.blocks);
    const check = (title, items) => {
        const [background, color] = LEVEL_COLORS[items.length ? 'over' : 'ok'];
        return `<div style="background:${background};color:${color}"><b>${title}${items.length ? ` : ${items.length}` : ''}</b><br>${items.length ? escapeHtml(items.join(', ')) : 'Aucune ✅'}</div>`;
    };

    return `<div class="bs" style="overflow-x:auto"><table>
            <tr><th>Bloc</th><th>Type</th><th>L1 (A)</th><th>L2 (A)</th><th>L3 (A)</th><th class="bs-num">Total (W)</th></tr>
            ${rows}
            <tr class="bs-total"><td>TOTAL</td><td></td>${PHASES.map((phase) => `<td>${formatNumber(totals[phase], 2)}</td>`).join('')}<td class="bs-num">${formatNumber(totals.watts)}</td></tr>
        </table>
        <div class="bs-checks">
            ${check('Machines non branchées', checks.unplugged.map(String))}
            ${check('Branchées sur plusieurs prises', checks.multiple.map((entry) => `${entry.id} (${entry.places.join(', ')})`))}
        </div>
    </div>`;
}

/**
 * Imprime la feuille seule, depuis un cadre caché dans la page (pas de fenêtre pop-up à
 * autoriser). Le navigateur propose aussi « Enregistrer au format PDF ».
 */
export function printSheet(title, html, landscape = false) {
    document.querySelector('iframe[data-role="print-frame"]')?.remove();

    const frame = document.createElement('iframe');
    frame.dataset.role = 'print-frame';
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.append(frame);

    const frameDocument = frame.contentWindow?.document;
    if (!frameDocument) {
        frame.remove();
        return false;
    }

    frameDocument.open();
    frameDocument.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
        <style>@page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 10mm; } body { margin: 0; } ${SHEET_CSS}</style>
        </head><body>${html}</body></html>`);
    frameDocument.close();

    setTimeout(() => {
        frame.contentWindow.focus();
        frame.contentWindow.print();
    }, 150);

    return true;
}
