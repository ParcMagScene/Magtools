// Rack Builder — rendu SVG stylisé des faces avant / arrière (1 unité SVG = 1 mm).
// Les couleurs sont fixes (un rack reste noir quel que soit le thème du site),
// ce qui permet aussi de réutiliser le même SVG tel quel dans le PDF.
import { channelCount, formatFrequency, isUnavailable, mirrorSide, mountOf, UNAVAILABLE_MESSAGE } from './logic.js';

export const GEOMETRY = {
    faceWidth: 482.6, // 19"
    unitHeight: 44.45, // 1U
    ear: 15.9,
    post: 26,
    cap: 26,
};

const COLORS = {
    frame: '#0b0f17',
    post: '#161c27',
    rail: '#2a3240',
    railHole: '#05070b',
    emptyRow: '#0f141d',
    unitNumber: '#64748b',
    capText: '#94a3b8',
    text: '#f1f5f9',
    textMuted: '#94a3b8',
    label: '#fb923c',
    selected: '#f97316',
    dropOk: '#f97316',
    dropKo: '#ef4444',
    connector: '#0b0f17',
    connectorRing: '#9ca3af',
    bezel: '#05070b',
    ledGreen: '#34d399',
    ledAmber: '#fbbf24',
    ledRed: '#f87171',
    ledBlue: '#60a5fa',
};

const FONT = 'Helvetica, Arial, sans-serif';
/** Contour sombre sous le texte : reste lisible sur toutes les couleurs de façade, même réduit dans le PDF. */
const TEXT_HALO = 'paint-order="stroke" stroke="#000" stroke-opacity="0.5" stroke-width="0.8" stroke-linejoin="round"';
const MONO = 'Consolas, Menlo, monospace';

const ACCENTS = {
    wireless: '#34d399',
    iem: '#60a5fa',
    processing: '#fbbf24',
    effects: '#a78bfa',
    inserts: '#fbbf24',
    lighting: '#22d3ee',
    amplifier: '#60a5fa',
    stagebox: '#e2e8f0',
    power: '#f87171',
};

function escapeXml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/** Tronque un texte pour qu'il tienne (approximativement) dans `maxWidth` mm. */
function fitText(value, fontSize, maxWidth) {
    const text = String(value ?? '');
    const maxChars = Math.max(1, Math.floor(maxWidth / (fontSize * 0.62)));

    return text.length > maxChars ? `${text.slice(0, Math.max(1, maxChars - 1))}…` : text;
}

/** Éclaircit (amount > 0) ou assombrit (amount < 0) une couleur hexadécimale. */
function shade(hex, amount) {
    const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#1f2937';
    const channels = [1, 3, 5].map((index) => parseInt(value.slice(index, index + 2), 16));
    const target = amount > 0 ? 255 : 0;
    const ratio = Math.abs(amount);

    return `#${channels
        .map((channel) => Math.round(channel + (target - channel) * ratio).toString(16).padStart(2, '0'))
        .join('')}`;
}

function accessoryKind(device) {
    const name = `${device.model} ${device.description ?? ''}`.toLowerCase();

    if (name.includes('tiroir')) {
        return 'drawer';
    }
    if (name.includes('ventil')) {
        return 'vent';
    }
    if (name.includes('patch') || name.includes('brassage')) {
        return 'patch';
    }
    if (name.includes('tablette')) {
        return 'shelf';
    }

    return 'blank';
}

/** Répartit `count` éléments sur la largeur disponible ; renvoie leurs abscisses centrales. */
function spread(count, x, width, maxStep) {
    const step = Math.min(maxStep, width / count);
    const start = x + (width - step * count) / 2 + step / 2;

    return Array.from({ length: count }, (_, index) => start + step * index);
}

// --- Dégradés (identifiants propres à chaque face : un SVG masqué ne doit pas casser l'autre) ----

function defs(face) {
    return `<defs>
        <linearGradient id="rb-${face}-sheen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fff" stop-opacity="0.13"/>
            <stop offset="0.45" stop-color="#fff" stop-opacity="0.02"/>
            <stop offset="1" stop-color="#000" stop-opacity="0.22"/>
        </linearGradient>
        <radialGradient id="rb-${face}-knob" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stop-color="#71717a"/>
            <stop offset="0.6" stop-color="#27272a"/>
            <stop offset="1" stop-color="#09090b"/>
        </radialGradient>
        <linearGradient id="rb-${face}-lcd" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#111a2b"/>
            <stop offset="1" stop-color="#05080f"/>
        </linearGradient>
        <linearGradient id="rb-${face}-rail" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#1c2330"/>
            <stop offset="0.5" stop-color="#2f3847"/>
            <stop offset="1" stop-color="#1c2330"/>
        </linearGradient>
    </defs>`;
}

// --- Éléments de façade --------------------------------------------------------------

function knob(face, cx, cy, r) {
    return `<circle cx="${cx}" cy="${cy}" r="${r + 0.8}" fill="#000" opacity="0.5"/>`
        + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#rb-${face}-knob)" stroke="#000" stroke-width="0.4"/>`
        + `<line x1="${cx}" y1="${cy - r * 0.85}" x2="${cx}" y2="${cy - r * 0.35}" stroke="#e4e4e7" stroke-width="0.8" stroke-linecap="round"/>`;
}

function button(x, y, width, height, color = '#3f3f46') {
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${Math.min(width, height) / 3}" fill="${color}" stroke="#000" stroke-width="0.35"/>`
        + `<rect x="${x + 0.5}" y="${y + 0.4}" width="${width - 1}" height="${height * 0.35}" rx="${Math.min(width, height) / 4}" fill="#fff" opacity="0.12"/>`;
}

function led(cx, cy, color, r = 1.1) {
    return `<circle cx="${cx}" cy="${cy}" r="${r + 0.9}" fill="${color}" opacity="0.18"/>`
        + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>`;
}

function powerButton(cx, cy) {
    return `<circle cx="${cx}" cy="${cy}" r="3.6" fill="#18181b" stroke="#52525b" stroke-width="0.5"/>`
        + `<path d="M${cx - 1.4} ${cy - 1.2}a2 2 0 1 0 2.8 0" fill="none" stroke="#a1a1aa" stroke-width="0.55" stroke-linecap="round"/>`
        + `<line x1="${cx}" y1="${cy - 2.1}" x2="${cx}" y2="${cy - 0.6}" stroke="#a1a1aa" stroke-width="0.55" stroke-linecap="round"/>`;
}

function rocker(x, y) {
    return `<rect x="${x}" y="${y}" width="9" height="13" rx="1.5" fill="#09090b" stroke="#52525b" stroke-width="0.5"/>`
        + `<rect x="${x + 1.5}" y="${y + 1.5}" width="6" height="5" rx="0.8" fill="#b91c1c"/>`
        + `<rect x="${x + 1.5}" y="${y + 6.5}" width="6" height="5" rx="0.8" fill="#7f1d1d"/>`;
}

/** Barregraphe vertical : `level` entre 0 et 1. */
function meter(x, y, width, height, level) {
    const segments = 8;
    const segmentHeight = height / segments;
    let markup = `<rect x="${x - 0.4}" y="${y - 0.4}" width="${width + 0.8}" height="${height + 0.8}" fill="${COLORS.bezel}"/>`;

    for (let index = 0; index < segments; index++) {
        const fromBottom = segments - 1 - index;
        const lit = fromBottom < Math.round(level * segments);
        const color = fromBottom >= 7 ? COLORS.ledRed : fromBottom >= 5 ? COLORS.ledAmber : COLORS.ledGreen;
        markup += `<rect x="${x}" y="${y + index * segmentHeight + 0.25}" width="${width}" height="${segmentHeight - 0.5}" fill="${color}" opacity="${lit ? 0.95 : 0.15}"/>`;
    }

    return markup;
}

/** Écran LCD : ligne principale + ligne secondaire + petites barres RF. */
function lcd(face, x, y, width, height, accent, main, secondary) {
    const mainSize = Math.min(height * 0.46, width / (Math.max(4, main.length) * 0.6));
    const subSize = Math.min(height * 0.27, 6);
    let markup = `<rect x="${x - 0.8}" y="${y - 0.8}" width="${width + 1.6}" height="${height + 1.6}" rx="1.4" fill="${COLORS.bezel}"/>`
        + `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="0.8" fill="url(#rb-${face}-lcd)"/>`
        + `<text x="${x + 2}" y="${y + height * 0.38}" font-family="${MONO}" font-size="${subSize}" font-weight="bold" fill="${accent}" opacity="0.85">${escapeXml(secondary)}</text>`
        + `<text x="${x + 2}" y="${y + height * 0.82}" font-family="${MONO}" font-size="${mainSize}" font-weight="bold" fill="${accent}">${escapeXml(main)}</text>`;

    if (width > 24) {
        [0.35, 0.55, 0.75, 0.95].forEach((ratio, index) => {
            const barHeight = height * 0.3 * ratio;
            markup += `<rect x="${x + width - 9 + index * 2}" y="${y + height * 0.4 - barHeight}" width="1.3" height="${barHeight}" fill="${accent}" opacity="${index < 3 ? 0.9 : 0.3}"/>`;
        });
    }

    return markup;
}

function xlr(cx, cy, r = 6.5) {
    return `<circle cx="${cx}" cy="${cy}" r="${r + 0.8}" fill="#52525b"/>`
        + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${COLORS.connector}" stroke="${COLORS.connectorRing}" stroke-width="0.6"/>`
        + `<circle cx="${cx - r * 0.38}" cy="${cy - r * 0.2}" r="0.9" fill="${COLORS.connectorRing}"/>`
        + `<circle cx="${cx + r * 0.38}" cy="${cy - r * 0.2}" r="0.9" fill="${COLORS.connectorRing}"/>`
        + `<circle cx="${cx}" cy="${cy + r * 0.4}" r="0.9" fill="${COLORS.connectorRing}"/>`;
}

function bnc(cx, cy) {
    return `<circle cx="${cx}" cy="${cy}" r="4.5" fill="#d4d4d8" stroke="#52525b" stroke-width="0.6"/>`
        + `<circle cx="${cx}" cy="${cy}" r="1.6" fill="${COLORS.connector}"/>`;
}

function speakon(cx, cy) {
    return `<circle cx="${cx}" cy="${cy}" r="9" fill="${COLORS.connector}" stroke="${COLORS.connectorRing}" stroke-width="0.8"/>`
        + `<circle cx="${cx}" cy="${cy}" r="4" fill="none" stroke="${COLORS.connectorRing}" stroke-width="0.6"/>`
        + `<rect x="${cx - 1}" y="${cy - 9}" width="2" height="3" fill="${COLORS.connectorRing}"/>`;
}

function rj45(x, y, withLeds = false) {
    return `<rect x="${x}" y="${y}" width="9" height="8" rx="0.8" fill="${COLORS.connector}" stroke="${COLORS.connectorRing}" stroke-width="0.6"/>`
        + `<rect x="${x + 2.5}" y="${y + 5.5}" width="4" height="2" fill="${COLORS.connectorRing}"/>`
        + (withLeds ? `<rect x="${x + 0.8}" y="${y + 0.8}" width="1.8" height="1.2" fill="${COLORS.ledGreen}"/><rect x="${x + 6.4}" y="${y + 0.8}" width="1.8" height="1.2" fill="${COLORS.ledAmber}"/>` : '');
}

function iec(x, y) {
    return `<rect x="${x}" y="${y}" width="20" height="14" rx="2" fill="${COLORS.connector}" stroke="${COLORS.connectorRing}" stroke-width="0.8"/>`
        + [5, 10, 15].map((dx) => `<rect x="${x + dx - 0.8}" y="${y + 5}" width="1.6" height="4" fill="${COLORS.connectorRing}"/>`).join('');
}

function socket(cx, cy) {
    return `<circle cx="${cx}" cy="${cy}" r="9" fill="#18181b" stroke="#71717a" stroke-width="0.8"/>`
        + `<circle cx="${cx - 3.5}" cy="${cy}" r="1.3" fill="#71717a"/>`
        + `<circle cx="${cx + 3.5}" cy="${cy}" r="1.3" fill="#71717a"/>`;
}

function fan(cx, cy, r) {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0b0f17" stroke="#3f3f46" stroke-width="0.8"/>`
        + `<path d="M${cx - r * 0.7} ${cy}H${cx + r * 0.7}M${cx} ${cy - r * 0.7}V${cy + r * 0.7}" stroke="#3f3f46" stroke-width="0.8"/>`;
}

function headphoneJack(cx, cy) {
    return `<circle cx="${cx}" cy="${cy}" r="3" fill="#a1a1aa"/><circle cx="${cx}" cy="${cy}" r="1.6" fill="#09090b"/>`;
}

function vents(x, y, width, height) {
    const lines = Math.max(3, Math.floor(height / 4));
    return Array.from({ length: lines }, (_, index) => {
        const lineY = y + 2 + index * ((height - 4) / Math.max(1, lines - 1));
        return `<rect x="${x}" y="${lineY - 0.8}" width="${width}" height="1.6" rx="0.8" fill="#000" opacity="0.6"/>`;
    }).join('');
}

// --- Décor des façades par catégorie -------------------------------------------------

/** Tranche "canal" d'un récepteur HF ou d'un émetteur ears : écran, vu-mètre, encodeur, boutons. */
function channelStrip(face, item, index, stripX, y, width, height) {
    const { device } = item;
    const channel = item.rf?.[index] ?? {};
    const accent = ACCENTS[device.category] ?? COLORS.ledGreen;
    const lcdWidth = Math.min(52, width * 0.55);
    const lcdHeight = Math.min(22, height - 11);
    const knobRadius = Math.min(5.5, width * 0.07, height * 0.16);
    // Le contenu (écran + vu-mètre + encodeur) est centré dans la largeur allouée au canal.
    const contentWidth = lcdWidth + 12 + knobRadius * 2;
    const x = stripX + Math.max(0, (width - contentWidth) / 2);
    const meterX = x + lcdWidth + 3;
    const knobX = Math.min(x + width - knobRadius - 2, meterX + 4 + knobRadius + 3);
    let markup = lcd(
        face, x, y + 2, lcdWidth, lcdHeight, accent,
        formatFrequency(channel.frequency) || '---.---',
        fitText(channel.name || `CH ${index + 1}`, 6.5, lcdWidth - 12),
    );

    markup += meter(meterX, y + 2, 2.4, lcdHeight, 0.55 + (index % 3) * 0.12);
    markup += knob(face, knobX, y + 2 + lcdHeight / 2, knobRadius);

    const buttonY = y + lcdHeight + 5;
    [0, 1, 2].forEach((buttonIndex) => {
        markup += button(x + buttonIndex * 8, buttonY, 6, 3.4);
    });

    if (device.category === 'iem') {
        markup += headphoneJack(x + lcdWidth - 3, buttonY + 1.7);
    } else {
        // Fenêtre infrarouge de synchronisation des émetteurs.
        markup += `<rect x="${x + lcdWidth - 9}" y="${buttonY - 0.2}" width="9" height="4" rx="1" fill="#450a0a" stroke="#000" stroke-width="0.3"/>`;
    }

    markup += led(knobX, buttonY + 1.7, index % 2 ? COLORS.ledGreen : accent, 0.9);

    return markup;
}

function frontDecor(face, item, x, y, width, height) {
    const { device } = item;
    const midY = y + height / 2;

    switch (device.category) {
        case 'wireless':
        case 'iem': {
            const channels = channelCount(device);
            const stripWidth = width / channels;
            let markup = '';

            for (let index = 0; index < channels; index++) {
                const stripX = x + index * stripWidth;
                if (index > 0) {
                    markup += `<line x1="${stripX - 1.5}" y1="${y + 2}" x2="${stripX - 1.5}" y2="${y + height - 2}" stroke="#000" stroke-width="0.6" opacity="0.6"/>`;
                }
                markup += channelStrip(face, item, index, stripX, y + (height - 34) / 2, stripWidth - 4, 34);
            }

            return markup;
        }
        case 'antenna': {
            const leds = spread(8, x, width - 18, 14);
            return leds.map((cx, index) => led(cx, midY - 3, index < 5 ? COLORS.ledGreen : COLORS.ledBlue)
                + `<text x="${cx}" y="${midY + 7}" text-anchor="middle" font-family="${FONT}" font-size="5" font-weight="bold" fill="${COLORS.textMuted}">${index < 5 ? `RF ${index + 1}` : ['A', 'B', 'PWR'][index - 5]}</text>`).join('')
                + rocker(x + width - 12, midY - 6.5);
        }
        case 'charger':
            return spread(channelCount(device), x, width, 70).map((cx) => {
                const bayWidth = Math.min(60, width / channelCount(device) - 6);
                return `<rect x="${cx - bayWidth / 2}" y="${y + 4}" width="${bayWidth}" height="${height - 8}" rx="3" fill="#09090b" stroke="#3f3f46" stroke-width="0.6"/>`
                    + spread(2, cx - bayWidth / 2, bayWidth, bayWidth / 2).map((slotX) => `<rect x="${slotX - 9}" y="${y + 8}" width="18" height="${height - 18}" rx="2" fill="#18181b"/>`).join('')
                    + led(cx - bayWidth / 4, y + height - 7, COLORS.ledGreen, 0.8)
                    + led(cx + bayWidth / 4, y + height - 7, COLORS.ledAmber, 0.8);
            }).join('');
        case 'stagebox': {
            const rows = Math.max(1, device.rackUnits - 1);
            const columns = Math.max(4, Math.min(16, Math.floor(width / 17)));
            const rowStep = (height - 12) / rows;
            return Array.from({ length: rows }, (_, row) => spread(columns, x, width, 17)
                .map((cx, column) => {
                    const cy = y + 6 + rowStep * (row + 0.5);
                    const radius = Math.min(6.5, rowStep / 2.8);
                    return xlr(cx, cy, radius)
                        + led(cx + radius + 1.6, cy - radius, (row * columns + column) % 5 === 0 ? COLORS.ledGreen : '#14532d', 0.6)
                        + `<text x="${cx}" y="${cy + radius + 5}" text-anchor="middle" font-family="${FONT}" font-size="4.5" font-weight="bold" fill="${COLORS.textMuted}">${row * columns + column + 1}</text>`;
                })
                .join(''))
                .join('');
        }
        case 'processing': {
            const lcdWidth = Math.min(56, width * 0.32);
            const knobs = spread(5, x + lcdWidth + 8, width - lcdWidth - 22, 18);
            return lcd(face, x, midY - 10, lcdWidth, 20, ACCENTS.processing, 'PRESET 01', 'IN A  OUT 1-4')
                + knobs.map((cx) => knob(face, cx, midY - 3, 4.6) + button(cx - 3, midY + 5.5, 6, 3.2, '#52525b')).join('')
                + meter(x + width - 8, midY - 10, 2.2, 20, 0.6)
                + meter(x + width - 4.5, midY - 10, 2.2, 20, 0.45);
        }
        case 'effects': {
            const lcdWidth = Math.min(60, width * 0.36);
            const knobs = spread(3, x + lcdWidth + 8, width * 0.3, 18);
            const buttons = spread(4, x + lcdWidth + 8 + width * 0.3, width - lcdWidth - 26 - width * 0.3, 11);
            return lcd(face, x, midY - 10, lcdWidth, 20, ACCENTS.effects, 'HALL 2.4s', 'PROG 01')
                + knobs.map((cx) => knob(face, cx, midY, 5)).join('')
                + buttons.map((cx, index) => button(cx - 4, midY - 2, 8, 4.5, index === 0 ? '#7c3aed' : '#3f3f46')).join('')
                + meter(x + width - 8, midY - 10, 2.2, 20, 0.6)
                + meter(x + width - 4.5, midY - 10, 2.2, 20, 0.5);
        }
        case 'inserts': {
            // Une tranche par canal : vu-mètre de réduction de gain, 4 réglages, 2 boutons.
            const channels = Math.max(1, Math.min(4, channelCount(device)));
            const stripWidth = width / channels;
            return Array.from({ length: channels }, (_, index) => {
                const stripX = x + index * stripWidth;
                const knobs = spread(4, stripX + 14, stripWidth - 32, 16);
                return (index > 0 ? `<line x1="${stripX - 1.5}" y1="${y + 3}" x2="${stripX - 1.5}" y2="${y + height - 3}" stroke="#000" stroke-width="0.6" opacity="0.6"/>` : '')
                    + meter(stripX + 3, midY - 9, 3, 18, 0.4 + index * 0.15)
                    + knobs.map((cx) => knob(face, cx, midY - 1, 4.6)).join('')
                    + button(stripX + stripWidth - 14, midY - 7, 8, 4.5, '#b45309')
                    + button(stripX + stripWidth - 14, midY + 2, 8, 4.5);
            }).join('');
        }
        case 'lighting': {
            const ports = channelCount(device) > 1 ? Math.min(12, channelCount(device)) : 0;
            const lcdWidth = Math.min(46, width * 0.28);
            let markup = lcd(face, x, midY - 9, lcdWidth, 18, ACCENTS.lighting, ports ? 'DMX OK' : 'ONLINE', ports ? `${ports} UNIV.` : 'SESSION');

            if (ports) {
                markup += spread(ports, x + lcdWidth + 6, width - lcdWidth - 6, 17).map((cx, index) => xlr(cx, midY - 2, 5.5)
                    + led(cx + 6.5, midY - 7, index % 4 === 0 ? ACCENTS.lighting : COLORS.ledGreen, 0.6)
                    + `<text x="${cx}" y="${midY + 9.5}" text-anchor="middle" font-family="${FONT}" font-size="4.5" font-weight="bold" fill="${COLORS.textMuted}">${index + 1}</text>`).join('');
            } else {
                markup += spread(4, x + lcdWidth + 8, width * 0.3, 12).map((cx) => button(cx - 4.5, midY - 3, 9, 6)).join('')
                    + vents(x + lcdWidth + 14 + width * 0.3, y + 4, width - lcdWidth - 18 - width * 0.3, height - 8);
            }

            return markup;
        }
        case 'amplifier': {
            const channels = channelCount(device);
            const ventWidth = width * 0.5;
            const lcdWidth = Math.min(34, width * 0.18);
            const ledsX = x + ventWidth + lcdWidth + 10;
            const ledColumns = spread(channels, ledsX, x + width - 14 - ledsX, 7);
            return vents(x, y + 4, ventWidth, height - 8)
                + lcd(face, x + ventWidth + 5, midY - 8, lcdWidth, 16, ACCENTS.amplifier, 'READY', '')
                + ledColumns.map((cx, index) => led(cx, midY - 6, COLORS.ledGreen, 0.9)
                    + led(cx, midY, index % 3 === 0 ? COLORS.ledAmber : '#3f3f46', 0.9)
                    + led(cx, midY + 6, '#3f3f46', 0.9)).join('')
                + rocker(x + width - 10, midY - 6.5);
        }
        case 'network':
            return spread(Math.max(4, Math.min(16, Math.floor(width / 13))), x, width - 14, 13)
                .map((cx) => rj45(cx - 4.5, midY - 4, true))
                .join('')
                + led(x + width - 6, midY, COLORS.ledGreen);
        case 'power':
            return lcd(face, x, midY - 8, 30, 16, ACCENTS.power, '230 V', 'SECTEUR')
                + spread(Math.max(2, Math.min(6, Math.floor((width - 50) / 24))), x + 36, width - 52, 24)
                    .map((cx) => socket(cx, midY))
                    .join('')
                + rocker(x + width - 10, midY - 6.5);
        case 'accessory':
            return accessoryFront(accessoryKind(device), x, y, width, height);
        default:
            return '';
    }
}

function accessoryFront(kind, x, y, width, height) {
    const midY = y + height / 2;

    switch (kind) {
        case 'drawer':
            return `<rect x="${x + width / 2 - 45}" y="${midY - 5}" width="90" height="10" rx="5" fill="#000" opacity="0.5"/>`
                + `<rect x="${x + width / 2 - 42}" y="${midY - 3.5}" width="84" height="7" rx="3.5" fill="#71717a"/>`
                + `<rect x="${x + width / 2 - 40}" y="${midY - 3}" width="80" height="2" rx="1" fill="#fff" opacity="0.25"/>`;
        case 'vent': {
            const slots = Math.max(6, Math.floor(width / 9));
            return spread(slots, x, width, 9)
                .map((cx) => `<rect x="${cx - 1.6}" y="${y + 9}" width="3.2" height="${height - 18}" rx="1.6" fill="#000" opacity="0.7"/>`)
                .join('');
        }
        case 'patch':
            return spread(Math.max(4, Math.min(16, Math.floor(width / 17))), x, width, 17)
                .map((cx, index) => xlr(cx, midY - 3) + `<text x="${cx}" y="${midY + 11}" text-anchor="middle" font-family="${FONT}" font-size="4.5" font-weight="bold" fill="${COLORS.textMuted}">${index + 1}</text>`)
                .join('');
        case 'shelf':
            return `<rect x="${x}" y="${y + height - 6}" width="${width}" height="2" fill="#52525b"/>`;
        default:
            return '';
    }
}

/** Arrière d'un appareil : connectique selon la catégorie. */
function rearDecor(device, x, y, width, height) {
    const midY = y + height / 2;
    const channels = channelCount(device);
    const withIec = device.category !== 'accessory' && device.category !== 'power';
    const area = withIec ? width - 30 : width;
    let markup = withIec ? iec(x + width - 22, midY - 7) : '';

    switch (device.category) {
        case 'wireless':
            markup += spread(2, x, 26, 13).map((cx) => bnc(cx, midY)).join('');
            markup += spread(channels, x + 30, area - 46, 17).map((cx) => xlr(cx, midY)).join('');
            markup += rj45(x + area - 12, midY - 4);
            break;
        case 'iem':
            markup += spread(channels, x, 14 * channels, 14).map((cx) => bnc(cx, midY)).join('');
            markup += spread(channels * 2, x + 14 * channels + 6, area - 14 * channels - 22, 17).map((cx) => xlr(cx, midY)).join('');
            markup += rj45(x + area - 12, midY - 4);
            break;
        case 'antenna':
            markup += spread(10, x, area, 14).map((cx) => bnc(cx, midY)).join('');
            break;
        case 'charger':
            markup += rj45(x + 4, midY - 4);
            break;
        case 'stagebox':
            markup += spread(Math.max(4, Math.min(16, Math.floor((area - 14) / 17))), x, area - 14, 17)
                .map((cx) => xlr(cx, midY)).join('');
            markup += rj45(x + area - 12, y + 8) + rj45(x + area - 12, y + 20);
            break;
        case 'processing':
            markup += spread(6, x, area - 16, 17).map((cx) => xlr(cx, midY)).join('');
            markup += rj45(x + area - 12, midY - 4);
            break;
        case 'effects':
            markup += spread(4, x, area - 16, 17).map((cx) => xlr(cx, midY)).join('');
            markup += rj45(x + area - 12, midY - 4);
            break;
        case 'inserts':
            markup += spread(Math.max(2, channelCount(device) * 2), x, area, 17).map((cx) => xlr(cx, midY)).join('');
            break;
        case 'lighting':
            markup += spread(Math.max(2, Math.min(12, channelCount(device))), x, area - 28, 15).map((cx) => xlr(cx, midY, 5.5)).join('');
            markup += rj45(x + area - 24, midY - 4, true) + rj45(x + area - 12, midY - 4, true);
            break;
        case 'amplifier':
            markup += spread(4, x, area * 0.5, 24).map((cx) => speakon(cx, midY)).join('');
            markup += spread(4, x + area * 0.5, area * 0.3, 17).map((cx) => xlr(cx, midY)).join('');
            markup += spread(2, x + area * 0.8, area * 0.2, 24).map((cx) => fan(cx, midY, Math.min(10, height / 2 - 4))).join('');
            break;
        case 'network':
            markup += spread(Math.max(4, Math.min(16, Math.floor(area / 13))), x, area, 13)
                .map((cx) => rj45(cx - 4.5, midY - 4, true)).join('');
            break;
        case 'power':
            markup += `<rect x="${x + 4}" y="${midY - 9}" width="22" height="18" rx="3" fill="#1d4ed8" stroke="#0b0f17" stroke-width="0.8"/>`;
            markup += spread(6, x + 34, width - 38, 24).map((cx) => socket(cx, midY)).join('');
            break;
        case 'accessory':
            markup += accessoryKind(device) === 'patch' ? accessoryFront('patch', x, y, width, height) : '';
            break;
        default:
            break;
    }

    return markup;
}

// --- Appareil complet --------------------------------------------------------------

/**
 * Position et taille d'un appareil dans le SVG (en mm), en tenant compte
 * de l'inversion gauche/droite des demi-racks vus de l'arrière.
 */
export function itemBox(item, face) {
    const half = GEOMETRY.faceWidth / 2;
    const side = face === 'rear' ? mirrorSide(item.side) : item.side;
    const x = GEOMETRY.post + (item.device.halfWidth && side === 'right' ? half : 0);

    return {
        x,
        y: GEOMETRY.cap + (item.u - 1) * GEOMETRY.unitHeight,
        width: item.device.halfWidth ? half : GEOMETRY.faceWidth,
        height: item.device.rackUnits * GEOMETRY.unitHeight,
        side,
    };
}

function renderEars(box, side, faceColor, device) {
    const earColor = shade(faceColor, 0.1);
    const holes = [];
    const ears = [];
    const showLeft = !device.halfWidth || side === 'left';
    const showRight = !device.halfWidth || side === 'right';
    const unitCount = device.rackUnits;
    const withHandles = !device.halfWidth && unitCount >= 2 && ['amplifier', 'stagebox'].includes(device.category);

    [[showLeft, box.x, 1], [showRight, box.x + box.width - GEOMETRY.ear, -1]].forEach(([show, earX, direction]) => {
        if (!show) {
            return;
        }

        ears.push(`<rect x="${earX}" y="${box.y + 0.6}" width="${GEOMETRY.ear}" height="${box.height - 1.2}" fill="${earColor}"/>`);

        for (let unit = 0; unit < unitCount; unit++) {
            const unitY = box.y + unit * GEOMETRY.unitHeight;
            [6.35, GEOMETRY.unitHeight - 6.35].forEach((dy) => {
                holes.push(`<rect x="${earX + GEOMETRY.ear / 2 - 3.2}" y="${unitY + dy - 2}" width="6.4" height="4" rx="2" fill="#05070b"/>`);
                holes.push(`<circle cx="${earX + GEOMETRY.ear / 2}" cy="${unitY + dy}" r="1.5" fill="#a1a1aa"/>`);
            });
        }

        if (withHandles) {
            const handleX = direction === 1 ? earX + GEOMETRY.ear + 2 : earX - 8;
            ears.push(`<rect x="${handleX}" y="${box.y + 6}" width="6" height="${box.height - 12}" rx="3" fill="#3f3f46" stroke="#000" stroke-width="0.5"/>`
                + `<rect x="${handleX + 1}" y="${box.y + 8}" width="1.6" height="${box.height - 16}" rx="0.8" fill="#fff" opacity="0.18"/>`);
        }
    });

    return ears.join('') + holes.join('');
}

/**
 * Marque / modèle / étiquette empilés dans le premier U, avec un espacement fixe entre
 * les lignes (calculé sur la hauteur des majuscules) : les lignes ne peuvent pas se chevaucher.
 */
function renderTextBlock(item, x, width, box) {
    const { device } = item;
    const compact = device.halfWidth;
    const lines = [
        device.brand !== 'Générique'
            ? { text: device.brand.toUpperCase(), size: compact ? 6.5 : 7, fill: COLORS.textMuted, spacing: 0.6 }
            : null,
        { text: device.model, size: compact ? 10.5 : 12, fill: COLORS.text, spacing: 0 },
        item.label ? { text: item.label, size: compact ? 8 : 9, fill: COLORS.label, spacing: 0 } : null,
    ].filter(Boolean);

    const capHeight = (size) => size * 0.72;
    const gap = 3.2;
    const blockHeight = lines.reduce((sum, line) => sum + capHeight(line.size), 0) + gap * (lines.length - 1);
    let lineTop = box.y + (GEOMETRY.unitHeight - blockHeight) / 2;

    return lines.map((line) => {
        const baseline = lineTop + capHeight(line.size);
        lineTop = baseline + gap;

        return `<text x="${x}" y="${baseline}" font-family="${FONT}" font-size="${line.size}" font-weight="bold" letter-spacing="${line.spacing}" fill="${line.fill}" ${TEXT_HALO}>${escapeXml(fitText(line.text, line.size, width))}</text>`;
    }).join('');
}

function renderFace(item, face, box) {
    const { device } = item;
    const passive = device.category === 'accessory';
    const earLeft = !device.halfWidth || box.side === 'left' ? GEOMETRY.ear : 0;
    const earRight = !device.halfWidth || box.side === 'right' ? GEOMETRY.ear : 0;
    const handles = !device.halfWidth && device.rackUnits >= 2 && ['amplifier', 'stagebox'].includes(device.category) ? 10 : 0;
    const innerX = box.x + earLeft + handles + 4;
    const innerWidth = box.width - earLeft - earRight - handles * 2 - 8;
    const firstUnitMidY = box.y + Math.min(box.height, GEOMETRY.unitHeight) / 2;
    const textX = innerX + (passive ? 3 : 11);
    const textWidth = device.halfWidth ? Math.min(70, innerWidth * 0.45) : Math.min(105, innerWidth * 0.32);
    let markup = `<rect x="${box.x + 0.3}" y="${box.y + 0.6}" width="${box.width - 0.6}" height="${box.height - 1.2}" rx="1.5" fill="${device.color}" stroke="#000" stroke-width="0.6"/>`;

    markup += `<rect x="${box.x + 0.3}" y="${box.y + 0.6}" width="${box.width - 0.6}" height="${box.height - 1.2}" rx="1.5" fill="url(#rb-${face}-sheen)"/>`;
    markup += renderEars(box, box.side, device.color, device);

    if (!passive) {
        markup += powerButton(innerX + 4, firstUnitMidY);
    }

    markup += renderTextBlock(item, textX, textWidth, box);

    // En façade, l'alerte se place juste après le bloc de texte ; le décor se décale d'autant.
    const badgeWidth = isUnavailable(device) ? 19 : 0;
    if (badgeWidth) {
        markup += unavailableBadge(textX + textWidth + 2, firstUnitMidY - 7.5);
    }

    const decorX = textX + textWidth + 4 + badgeWidth;
    const decorWidth = innerX + innerWidth - decorX;

    if (decorWidth > 20) {
        markup += frontDecor(face, item, decorX, box.y + 3, decorWidth, box.height - 6);
    }

    return markup;
}

/** Étiquette blanche collée à l'arrière (modèle + étiquette), pour s'y retrouver au câblage. */
function rearTag(item, x, y, width, height) {
    const { device } = item;
    const name = device.halfWidth || device.brand === 'Générique' ? device.model : `${device.brand} ${device.model}`;
    const nameSize = device.halfWidth ? 9.5 : 10.5;
    const labelSize = device.halfWidth ? 8.5 : 9.5;
    const tagHeight = Math.min(height, item.label ? 28 : 18);
    const tagY = y + (height - tagHeight) / 2;
    let markup = `<rect x="${x}" y="${tagY}" width="${width}" height="${tagHeight}" rx="1.5" fill="#e2e8f0" stroke="#000" stroke-width="0.5"/>`;

    markup += `<text x="${x + 3}" y="${tagY + (item.label ? 11.5 : 12.5)}" font-family="${FONT}" font-size="${nameSize}" font-weight="bold" fill="#0f172a">${escapeXml(fitText(name, nameSize, width - 6))}</text>`;

    if (item.label) {
        markup += `<text x="${x + 3}" y="${tagY + 23.5}" font-family="${FONT}" font-size="${labelSize}" font-weight="bold" fill="#c2410c">${escapeXml(fitText(item.label, labelSize, width - 6))}</text>`;
    }

    return markup;
}

function renderBack(item, box) {
    const { device } = item;
    const chassisColor = shade(device.color, -0.35);
    const inset = device.halfWidth ? 4 : GEOMETRY.ear;
    const chassisX = box.x + inset;
    const chassisWidth = box.width - inset * 2;
    const tagWidth = device.halfWidth ? Math.min(78, chassisWidth * 0.42) : Math.min(120, chassisWidth * 0.3);
    const firstUnitY = box.y + 2;
    const firstUnitHeight = Math.min(box.height, GEOMETRY.unitHeight) - 4;

    return `<rect x="${box.x + 0.3}" y="${box.y + 0.6}" width="${box.width - 0.6}" height="${box.height - 1.2}" fill="#0b0f17"/>`
        + `<rect x="${chassisX}" y="${box.y + 1.4}" width="${chassisWidth}" height="${box.height - 2.8}" rx="1" fill="${chassisColor}" stroke="#000" stroke-width="0.6"/>`
        + rearTag(item, chassisX + 4, firstUnitY, tagWidth, firstUnitHeight)
        + rearDecor(device, chassisX + tagWidth + 10, box.y + 2, chassisWidth - tagWidth - 16, box.height - 4)
        + (isUnavailable(device) ? unavailableBadge(chassisX + tagWidth - 13, firstUnitY + 2) : '');
}

/**
 * Un appareil vu depuis `face` : sa façade s'il est fixé sur cette face,
 * sinon son arrière (châssis + connectique).
 */
/**
 * Triangle d'alerte (appareil indisponible chez MagScene), coin haut-gauche en (x, y) ;
 * le <title> SVG affiche le message au survol de la souris.
 */
function unavailableBadge(x, y) {
    const size = 15;

    return `<g data-unavailable-badge style="cursor:help">`
        + `<title>${escapeXml(UNAVAILABLE_MESSAGE)}</title>`
        + `<path d="M${x + size / 2} ${y}L${x + size} ${y + size * 0.88}H${x}Z" fill="#f59e0b" stroke="#78350f" stroke-width="0.8" stroke-linejoin="round"/>`
        + `<rect x="${x + size / 2 - 0.9}" y="${y + size * 0.3}" width="1.8" height="${size * 0.32}" rx="0.9" fill="#1c1917"/>`
        + `<circle cx="${x + size / 2}" cy="${y + size * 0.74}" r="1.1" fill="#1c1917"/>`
        + `</g>`;
}

function renderItem(item, face, selectedUid, issueUids) {
    const box = itemBox(item, face);
    const showsFace = mountOf(item) === face;
    let markup = `<g data-item-uid="${escapeXml(item.uid)}" style="cursor:grab">`;

    markup += showsFace ? renderFace(item, face, box) : renderBack(item, box);

    if (issueUids.has(item.uid)) {
        markup += `<rect x="${box.x + 2}" y="${box.y + 2.2}" width="${box.width - 4}" height="${box.height - 4.4}" rx="1.5" fill="none" stroke="${COLORS.dropKo}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
    }

    if (item.uid === selectedUid) {
        markup += `<rect x="${box.x + 0.8}" y="${box.y + 1}" width="${box.width - 1.6}" height="${box.height - 2}" rx="1.5" fill="none" stroke="${COLORS.selected}" stroke-width="2"/>`;
    }

    return `${markup}</g>`;
}

// --- Rack complet --------------------------------------------------------------------

function renderFrame(rackUnits, face) {
    const { faceWidth, unitHeight, post, cap } = GEOMETRY;
    const width = faceWidth + post * 2;
    const height = rackUnits * unitHeight + cap * 2;
    const caption = face === 'front' ? 'FACE AVANT' : 'FACE ARRIÈRE';
    let markup = defs(face);

    markup += `<rect x="0" y="0" width="${width}" height="${height}" rx="6" fill="${COLORS.frame}"/>`;
    markup += `<rect x="${post}" y="${cap}" width="${faceWidth}" height="${rackUnits * unitHeight}" fill="${COLORS.emptyRow}"/>`;
    markup += `<text x="${width / 2}" y="${cap / 2 + 4.5}" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="bold" letter-spacing="2" fill="${COLORS.capText}">${caption}</text>`;

    // Rails verticaux (aspect métal brossé).
    [post, post + faceWidth - GEOMETRY.ear].forEach((railX) => {
        markup += `<rect x="${railX}" y="${cap}" width="${GEOMETRY.ear}" height="${rackUnits * unitHeight}" fill="url(#rb-${face}-rail)"/>`;
    });

    for (let unit = 1; unit <= rackUnits; unit++) {
        const rowY = cap + (unit - 1) * unitHeight;

        markup += `<line x1="${post}" y1="${rowY}" x2="${post + faceWidth}" y2="${rowY}" stroke="${COLORS.frame}" stroke-width="0.6"/>`;

        [[0, post], [post + faceWidth, post]].forEach(([columnX, columnWidth]) => {
            markup += `<rect x="${columnX + 2}" y="${rowY + 0.5}" width="${columnWidth - 4}" height="${unitHeight - 1}" fill="${COLORS.post}"/>`;
            markup += `<text x="${columnX + columnWidth / 2}" y="${rowY + unitHeight / 2 + 4.2}" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="bold" fill="${COLORS.capText}">${unit}</text>`;
        });

        // Trous carrés des rails, visibles dans les U vides.
        [GEOMETRY.ear / 2, faceWidth - GEOMETRY.ear / 2].forEach((holeX) => {
            [6.35, unitHeight / 2, unitHeight - 6.35].forEach((dy) => {
                markup += `<rect x="${post + holeX - 2.5}" y="${rowY + dy - 2.5}" width="5" height="5" fill="${COLORS.railHole}" stroke="${COLORS.rail}" stroke-width="0.6"/>`;
            });
        });
    }

    return { markup, width, height };
}

/**
 * Rendu SVG complet d'une face du rack. Les appareils fixés sur l'autre face sont
 * dessinés en premier (leur arrière), ceux fixés sur cette face par-dessus.
 *
 * @param {{ rackUnits: number, items: Array, face: 'front'|'rear', selectedUid?: string|null,
 *           preview?: { item: object, valid: boolean }|null, issueUids?: Set<string> }} options
 *        `issueUids` : appareils signalés par une vérification (contour rouge pointillé).
 */
export function renderRackSvg({ rackUnits, items, face, selectedUid = null, preview = null, issueUids = new Set() }) {
    const frame = renderFrame(rackUnits, face);
    const visibleItems = items.filter((item) => item.u + item.device.rackUnits - 1 <= rackUnits);
    const behind = visibleItems.filter((item) => mountOf(item) !== face);
    const onFace = visibleItems.filter((item) => mountOf(item) === face);
    let markup = frame.markup + [...behind, ...onFace].map((item) => renderItem(item, face, selectedUid, issueUids)).join('');

    if (preview) {
        const box = itemBox(preview.item, face);
        const color = preview.valid ? COLORS.dropOk : COLORS.dropKo;
        markup += `<rect x="${box.x + 1}" y="${box.y + 1}" width="${box.width - 2}" height="${box.height - 2}" rx="1.5" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.6" stroke-dasharray="6 4" pointer-events="none"/>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${frame.width} ${frame.height}" width="${frame.width}" height="${frame.height}" data-face="${face}" style="display:block;width:100%;height:auto;touch-action:none;user-select:none">${markup}</svg>`;
}

// --- Version imprimable (PDF / PNG) ------------------------------------------------------

/** Bande de couleur par catégorie, en tons soutenus lisibles sur fond blanc. */
const PRINT_ACCENTS = {
    wireless: '#059669',
    iem: '#2563eb',
    processing: '#d97706',
    effects: '#7c3aed',
    inserts: '#d97706',
    lighting: '#0891b2',
    amplifier: '#2563eb',
    stagebox: '#475569',
    power: '#dc2626',
};

function renderPrintItem(item, face, issueUids) {
    const { device } = item;
    const box = itemBox(item, face);
    const showsFace = mountOf(item) === face;
    const accent = PRINT_ACCENTS[device.category] ?? '#64748b';
    const x = box.x + 1;
    const y = box.y + 1.2;
    const width = box.width - 2;
    const height = box.height - 2.4;
    const textX = x + 12;
    const textWidth = width - 18;
    const name = device.brand !== 'Générique' ? `${device.brand} ${device.model}` : device.model;
    const midY = box.y + Math.min(box.height, GEOMETRY.unitHeight) / 2;
    let markup = '';

    if (showsFace) {
        markup += `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="2" fill="#ffffff" stroke="#0f172a" stroke-width="1.1"/>`;
        markup += `<rect x="${x}" y="${y}" width="6" height="${height}" rx="2" fill="${accent}"/>`;
        const lines = [
            { text: name, size: device.halfWidth ? 10 : 11.5, fill: '#0f172a' },
            item.label ? { text: item.label, size: device.halfWidth ? 8.5 : 9.5, fill: '#c2410c' } : null,
        ].filter(Boolean);
        const top = midY - (lines.length === 2 ? 3 : -4);
        lines.forEach((line, index) => {
            markup += `<text x="${textX}" y="${top + index * 12}" font-family="${FONT}" font-size="${line.size}" font-weight="bold" fill="${line.fill}">${escapeXml(fitText(line.text, line.size, textWidth))}</text>`;
        });
        if (isUnavailable(device)) {
            markup += `<text x="${x + width - 4}" y="${midY + 4}" text-anchor="end" font-family="${FONT}" font-size="8" font-weight="bold" fill="#b45309">⚠ indispo</text>`;
        }
    } else {
        // Appareil fixé sur l'autre face : on voit son arrière, en hachures légères.
        markup += `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="2" fill="#f1f5f9" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="4 3"/>`;
        markup += `<text x="${textX}" y="${midY + 4}" font-family="${FONT}" font-size="${device.halfWidth ? 9 : 10}" font-weight="bold" fill="#64748b">${escapeXml(fitText(`Arrière · ${name}`, device.halfWidth ? 9 : 10, textWidth))}</text>`;
    }

    if (issueUids.has(item.uid)) {
        markup += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${width - 3}" height="${height - 3}" rx="1.5" fill="none" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="5 3"/>`;
    }

    return markup;
}

/**
 * Rendu « plan » d'une face pour l'impression : fond blanc, appareils en contour avec une
 * bande de couleur par catégorie, texte foncé. Économise l'encre, contrairement au rendu
 * réaliste (noir) de l'écran.
 */
export function renderPrintRackSvg({ rackUnits, items, face, issueUids = new Set() }) {
    const { faceWidth, unitHeight, post, cap } = GEOMETRY;
    const width = faceWidth + post * 2;
    const height = rackUnits * unitHeight + cap * 2;
    const caption = face === 'front' ? 'FACE AVANT' : 'FACE ARRIÈRE';
    let markup = `<rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff"/>`;

    markup += `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="6" fill="#ffffff" stroke="#0f172a" stroke-width="1.6"/>`;
    markup += `<text x="${width / 2}" y="${cap / 2 + 4.5}" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="bold" letter-spacing="2" fill="#0f172a">${caption}</text>`;
    markup += `<rect x="${post}" y="${cap}" width="${faceWidth}" height="${rackUnits * unitHeight}" fill="#ffffff" stroke="#94a3b8" stroke-width="0.8"/>`;

    for (let unit = 1; unit <= rackUnits; unit++) {
        const rowY = cap + (unit - 1) * unitHeight;
        if (unit > 1) {
            markup += `<line x1="${post}" y1="${rowY}" x2="${post + faceWidth}" y2="${rowY}" stroke="#e2e8f0" stroke-width="0.6"/>`;
        }
        [post / 2, post + faceWidth + post / 2].forEach((labelX) => {
            markup += `<text x="${labelX}" y="${rowY + unitHeight / 2 + 4.2}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="bold" fill="#64748b">${unit}</text>`;
        });
    }

    const visibleItems = items.filter((item) => item.u + item.device.rackUnits - 1 <= rackUnits);
    const behind = visibleItems.filter((item) => mountOf(item) !== face);
    const onFace = visibleItems.filter((item) => mountOf(item) === face);
    markup += [...behind, ...onFace].map((item) => renderPrintItem(item, face, issueUids)).join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${markup}</svg>`;
}

/**
 * Convertit des coordonnées écran en position rack (U + côté vu de l'avant), pour le glisser-déposer.
 * `grabOffsetUnits` : décalage (en U) entre le haut de l'appareil et le point saisi.
 */
export function pointToSlot(svgElement, clientX, clientY, rackUnits, grabOffsetUnits = 0) {
    const matrix = svgElement.getScreenCTM();
    if (!matrix) {
        return null;
    }

    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    const relativeY = (point.y - GEOMETRY.cap) / GEOMETRY.unitHeight;
    const u = Math.floor(relativeY - grabOffsetUnits) + 1;
    const visualSide = point.x < GEOMETRY.post + GEOMETRY.faceWidth / 2 ? 'left' : 'right';
    const face = svgElement.dataset.face;

    return {
        u: Math.max(1, Math.min(rackUnits, u)),
        side: face === 'rear' ? mirrorSide(visualSide) : visualSide,
        unitFloat: relativeY,
        face,
    };
}
