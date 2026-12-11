// Générateur de Mire LED — dessin Canvas pur (aucune dépendance au DOM,
// hormis la création du canvas lui-même). Une seule fonction de rendu,
// réutilisée pour l'aperçu, le plein écran et l'export PNG (paramètre `scale`).
import { OUTLINE_COLORS, ZONE_COLORS, BACKGROUND_COLORS, panelLabel } from './logic.js';

function toCanvasX(realX, config, scale) {
    return (realX - config.originX) * scale;
}

function toCanvasY(realY, config, scale) {
    return (realY - config.originY) * scale;
}

function isLightBackground(background) {
    return background === 'white' || background === 'grey';
}

function contrastText(background) {
    return isLightBackground(background) ? '#111827' : '#f1f5f9';
}

function overlayColor(background) {
    return isLightBackground(background) ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.14)';
}

function drawBackground(ctx, config, scale) {
    ctx.fillStyle = BACKGROUND_COLORS[config.options.background] ?? BACKGROUND_COLORS.black;
    ctx.fillRect(0, 0, config.exportWidth * scale, config.exportHeight * scale);
}

function drawPanelGrid(ctx, config, scale) {
    const { countWidth, countHeight, panelResWidth, panelResHeight, options } = config;
    const outline = options.outline;
    const fontSize = Math.max(6, Math.min(panelResWidth, panelResHeight) * 0.28) * scale;

    for (let row = 0; row < countHeight; row += 1) {
        for (let col = 0; col < countWidth; col += 1) {
            const x = toCanvasX(col * panelResWidth, config, scale);
            const y = toCanvasY(row * panelResHeight, config, scale);
            const width = panelResWidth * scale;
            const height = panelResHeight * scale;

            if (outline.enabled) {
                ctx.strokeStyle = OUTLINE_COLORS[outline.color] ?? OUTLINE_COLORS.orange;
                ctx.lineWidth = Math.max(0.5, outline.width * scale);
                ctx.strokeRect(x, y, width, height);
            }

            const label = panelLabel(col, row, countWidth, countHeight, options.numbering);
            if (label && fontSize >= 6) {
                ctx.fillStyle = contrastText(options.background);
                ctx.font = `600 ${fontSize}px Helvetica, Arial, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(label, x + width / 2, y + height / 2);
            }
        }
    }
}

function drawCropBand(ctx, config, scale, x, y, width, height, label) {
    ctx.fillStyle = overlayColor(config.options.background);
    ctx.fillRect(x, y, width, height);

    if (width < 24 * scale && height < 24 * scale) {
        return;
    }

    ctx.fillStyle = contrastText(config.options.background);
    ctx.font = `600 ${Math.max(9, 12 * scale)}px Helvetica, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(x + width / 2, y + height / 2);
    if (height > width) {
        ctx.rotate(-Math.PI / 2);
    }
    ctx.fillText(label, 0, 0);
    ctx.restore();
}

function drawCropZones(ctx, config, scale) {
    if (config.exportMode !== 'wall' || !config.options.cropZones.show || config.crop.none || config.crop.fill) {
        return;
    }

    const { crop, native } = config;
    const horizontal = crop.axis === 'width';

    if (crop.before > 0) {
        const x = toCanvasX(0, config, scale);
        const y = toCanvasY(0, config, scale);
        const width = (horizontal ? crop.before : native.width) * scale;
        const height = (horizontal ? native.height : crop.before) * scale;
        drawCropBand(ctx, config, scale, x, y, width, height, `${crop.before} px`);
    }

    if (crop.after > 0) {
        const x = toCanvasX(horizontal ? native.width - crop.after : 0, config, scale);
        const y = toCanvasY(horizontal ? 0 : native.height - crop.after, config, scale);
        const width = (horizontal ? crop.after : native.width) * scale;
        const height = (horizontal ? native.height : crop.after) * scale;
        drawCropBand(ctx, config, scale, x, y, width, height, `${crop.after} px`);
    }
}

function drawVideoZoneOutline(ctx, config, scale) {
    if (!config.options.videoZone.show) {
        return;
    }

    const { zone } = config;
    const x = toCanvasX(zone.x, config, scale);
    const y = toCanvasY(zone.y, config, scale);
    const width = zone.width * scale;
    const height = zone.height * scale;
    const color = ZONE_COLORS[config.options.videoZone.color] ?? ZONE_COLORS.cyan;

    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, 3 * scale);
    ctx.strokeRect(x, y, width, height);

    const labelSize = Math.max(9, Math.min(width, height) * 0.05);
    if (width > 120 * scale && height > 40 * scale) {
        ctx.fillStyle = color;
        ctx.font = `700 ${labelSize}px Helvetica, Arial, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`ZONE VIDÉO · ${config.ratioLabel}`, x + 10, y + 10);
        ctx.font = `500 ${labelSize * 0.85}px Helvetica, Arial, sans-serif`;
        ctx.fillText(`${zone.width} × ${zone.height} px`, x + 10, y + 10 + labelSize * 1.3);
    }
}

function drawCenterMarks(ctx, config, scale) {
    if (!config.options.centerMarks) {
        return;
    }

    const width = config.exportWidth * scale;
    const height = config.exportHeight * scale;
    const color = contrastText(config.options.background);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(1, scale);
    ctx.setLineDash([6 * scale, 6 * scale]);

    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, Math.max(3, 5 * scale), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

function formatMeters(value) {
    return `${value.toFixed(1).replace('.', ',')} m`;
}

function buildInfoLines(config) {
    return [
        'MAGSCENE TOOLS',
        `Mur : ${formatMeters(config.usedWidth)} × ${formatMeters(config.usedHeight)}`,
        `Résolution : ${config.native.width} × ${config.native.height} px`,
        `Format vidéo : ${config.ratioLabel}`,
        `Zone vidéo : ${config.zone.width} × ${config.zone.height} px`,
    ];
}

function measureInfoBadge(ctx, config, scale) {
    const lines = buildInfoLines(config);
    const fontSize = Math.max(9, Math.min(config.exportHeight * 0.018, 16)) * scale;
    const padding = fontSize * 0.65;
    const lineHeight = fontSize * 1.4;

    ctx.font = `600 ${fontSize}px Helvetica, Arial, sans-serif`;
    const textWidth = Math.max(...lines.map((line) => ctx.measureText(line).width));

    return {
        lines,
        fontSize,
        padding,
        lineHeight,
        width: textWidth + padding * 2,
        height: lines.length * lineHeight + padding * 1.3,
    };
}

/**
 * Cherche d'abord à caser le cartouche dans une bande de crop (mode "mur
 * complet" uniquement, jamais sur la zone vidéo) ; sinon replie sur le coin
 * choisi par l'utilisateur, toujours dans les limites de l'image.
 */
function computeBadgePlacement(config, badge, scale) {
    const margin = badge.padding * 1.2;
    const exportW = config.exportWidth * scale;
    const exportH = config.exportHeight * scale;

    if (config.exportMode === 'wall' && !config.crop.none && !config.crop.fill) {
        const horizontal = config.crop.axis === 'width';
        const bands = [];

        if (config.crop.before > 0) {
            bands.push({
                x: 0,
                y: 0,
                width: (horizontal ? config.crop.before : config.native.width) * scale,
                height: (horizontal ? config.native.height : config.crop.before) * scale,
            });
        }
        if (config.crop.after > 0) {
            bands.push({
                x: (horizontal ? config.native.width - config.crop.after : 0) * scale,
                y: (horizontal ? 0 : config.native.height - config.crop.after) * scale,
                width: (horizontal ? config.crop.after : config.native.width) * scale,
                height: (horizontal ? config.native.height : config.crop.after) * scale,
            });
        }

        const fitting = bands
            .filter((band) => band.width - margin * 2 >= badge.width && band.height - margin * 2 >= badge.height)
            .sort((a, b) => (b.width * b.height) - (a.width * a.height));

        if (fitting.length > 0) {
            return { x: fitting[0].x + margin, y: fitting[0].y + margin };
        }
    }

    const position = config.options.info.position;
    const left = position.endsWith('left');
    const top = position.startsWith('top');

    return {
        x: Math.max(margin, left ? margin : exportW - badge.width - margin),
        y: Math.max(margin, top ? margin : exportH - badge.height - margin),
    };
}

function drawInfoOverlay(ctx, config, scale) {
    if (!config.options.info.show) {
        return;
    }

    const badge = measureInfoBadge(ctx, config, scale);
    const { x, y } = computeBadgePlacement(config, badge, scale);

    ctx.fillStyle = isLightBackground(config.options.background) ? 'rgba(255,255,255,0.78)' : 'rgba(0,0,0,0.6)';
    ctx.fillRect(x, y, badge.width, badge.height);

    ctx.strokeStyle = isLightBackground(config.options.background) ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = Math.max(1, scale);
    ctx.strokeRect(x, y, badge.width, badge.height);

    ctx.font = `600 ${badge.fontSize}px Helvetica, Arial, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    badge.lines.forEach((line, index) => {
        ctx.fillStyle = index === 0 ? '#f97316' : contrastText(config.options.background);
        ctx.fillText(line, x + badge.padding, y + badge.padding * 0.65 + index * badge.lineHeight);
    });
}

/**
 * Génère un vrai <canvas> aux dimensions exactes (scale=1 pour l'export,
 * scale<1 uniquement pour un aperçu réduit — jamais utilisé pour le PNG final).
 */
export function generateMireCanvas(config, { scale = 1 } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(config.exportWidth * scale));
    canvas.height = Math.max(1, Math.round(config.exportHeight * scale));

    const ctx = canvas.getContext('2d');
    drawBackground(ctx, config, scale);
    drawPanelGrid(ctx, config, scale);
    drawCropZones(ctx, config, scale);
    drawVideoZoneOutline(ctx, config, scale);
    drawCenterMarks(ctx, config, scale);
    drawInfoOverlay(ctx, config, scale);

    return canvas;
}
