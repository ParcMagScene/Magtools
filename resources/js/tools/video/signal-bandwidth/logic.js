// Débit des signaux vidéo — fonctions pures (aucun accès au DOM).
// Horloges pixel des formats standard (CTA-861 / SMPTE, blanking inclus) à 50/60 i/s ;
// elles sont divisées par 2 à 24/25/30 i/s et multipliées par 2 à 100/120 i/s.

export const RESOLUTIONS = [
    { value: '720p', label: '1280 × 720 (720p)', clockMhz: 74.25 },
    { value: '1080p', label: '1920 × 1080 (HD)', clockMhz: 148.5 },
    { value: 'uhd', label: '3840 × 2160 (UHD 4K)', clockMhz: 594 },
    { value: 'dci', label: '4096 × 2160 (DCI 4K)', clockMhz: 594 },
];

export const FRAME_RATES = [24, 25, 30, 50, 60, 100, 120];

/**
 * Échantillonnage couleur : bits par pixel transportés en HDMI (conteneur TMDS)
 * et en SDI (4:2:2 10 bits = un lien ; 4:4:4 = double débit).
 */
export const COLOR_FORMATS = [
    { value: '422-10', label: '4:2:2 10 bits (broadcast)', hdmiBits: 24, sdiBits: 20 },
    { value: '444-8', label: '4:4:4 8 bits (ordinateur)', hdmiBits: 24, sdiBits: 40 },
    { value: '444-10', label: '4:4:4 10 bits', hdmiBits: 30, sdiBits: 40 },
    { value: '444-12', label: '4:4:4 12 bits', hdmiBits: 36, sdiBits: 40 },
    { value: '420-8', label: '4:2:0 8 bits', hdmiBits: 12, sdiBits: 20 },
    { value: '420-10', label: '4:2:0 10 bits', hdmiBits: 15, sdiBits: 20 },
];

/**
 * Liaisons et longueurs indicatives (dépendent du câble et du matériel : à confirmer).
 * `kind` : quel débit utiliser (SDI ou HDMI/TMDS).
 */
export const LINKS = [
    { name: '3G-SDI', capacityGbps: 2.97, kind: 'sdi', cable: '≈ 100 m en coax 75 Ω (type 1694A)' },
    { name: '6G-SDI', capacityGbps: 5.94, kind: 'sdi', cable: '≈ 80 m en coax 75 Ω' },
    { name: '12G-SDI', capacityGbps: 11.88, kind: 'sdi', cable: '≈ 70 m en coax 75 Ω, au-delà : fibre' },
    { name: 'HDMI 1.4', capacityGbps: 10.2, kind: 'hdmi', cable: '≈ 10 m en HD, au-delà : fibre ou HDBaseT' },
    { name: 'HDMI 2.0', capacityGbps: 18, kind: 'hdmi', cable: '≈ 5 m en 4K, au-delà : câble actif ou fibre' },
    { name: 'HDMI 2.1', capacityGbps: 48, kind: 'hdmi', cable: '≈ 3 m en passif, au-delà : fibre' },
    { name: 'HDBaseT', capacityGbps: 10.2, kind: 'hdmi', cable: '≈ 100 m sur RJ45 Cat6a' },
];

export function pixelClockMhz(resolution, frameRate) {
    const base = RESOLUTIONS.find((candidate) => candidate.value === resolution)?.clockMhz ?? 148.5;

    if (frameRate <= 30) {
        return base / 2;
    }

    return frameRate > 60 ? base * 2 : base;
}

/**
 * @returns {{ clockMhz: number, sdiGbps: number, hdmiGbps: number, links: Array<{ name: string, capacityGbps: number, cable: string, requiredGbps: number, fits: boolean }> }}
 */
export function computeSignal({ resolution, frameRate, colorFormat }) {
    const color = COLOR_FORMATS.find((candidate) => candidate.value === colorFormat) ?? COLOR_FORMATS[0];
    const clockMhz = pixelClockMhz(resolution, frameRate);
    const sdiGbps = (clockMhz * color.sdiBits) / 1000;
    // TMDS : codage 8b/10b, d'où le facteur 1,25.
    const hdmiGbps = (clockMhz * color.hdmiBits * 1.25) / 1000;

    return {
        clockMhz,
        sdiGbps,
        hdmiGbps,
        links: LINKS.map((link) => {
            const requiredGbps = link.kind === 'sdi' ? sdiGbps : hdmiGbps;
            return { ...link, requiredGbps, fits: requiredGbps <= link.capacityGbps + 1e-9 };
        }),
    };
}

export function formatGbps(value) {
    return `${value.toFixed(2).replace('.', ',')} Gb/s`;
}
