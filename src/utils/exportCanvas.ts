import { getFilterCss, getPaperDimensions } from '../constants/presets';
import type { PrintSettings, StripDesign } from '../types/strip';

const CSS_PX_PER_MM = 96 / 25.4;

export function getStripMetrics(design: StripDesign) {
  const shape = design.shape ?? 'rect';
  const photoCount = design.photoCount ?? 3;
  const sW = design.widthMm / 23;
  const sH = design.heightMm / 53;
  const rawBorderMm = parseFloat(design.colors.borderSize) || 0.4;
  const borderMm = rawBorderMm * Math.max(1, sW * 0.85);
  const topBarMm = 1.5 * sH;
  const bottomBarMm = design.showCaption ? 4.4 * sH : 1.5 * sH;
  const sideMm = 2.5 * sW;
  const photoBorderMm = 0.25 * Math.max(1, sW * 0.9);
  const filmHeightMm = Math.max(1, design.heightMm - borderMm * 2 - topBarMm - bottomBarMm);
  const innerWidthMm = Math.max(1, design.widthMm - borderMm * 2 - sideMm * 2);
  const padYMm = 1.0 * sH;
  const availPhotoAreaMm = Math.max(1, filmHeightMm - padYMm * 2);
  const photoHeightMm =
    photoCount === 1 ? Math.max(1, availPhotoAreaMm - 1.6 * sH) : availPhotoAreaMm * 0.295;
  const photoGapMm =
    photoCount === 1
      ? Math.max(0, (availPhotoAreaMm - photoHeightMm) / 2)
      : Math.max(0, (availPhotoAreaMm - photoHeightMm * 3) / 4);
  const ornamentBasePx = parseFloat(design.ornamentSize) || 9;
  const ornamentMm = (ornamentBasePx / CSS_PX_PER_MM) * sW;

  return {
    shape,
    photoCount,
    borderMm,
    topBarMm,
    bottomBarMm,
    sideMm,
    photoBorderMm,
    filmHeightMm,
    innerWidthMm,
    padYMm,
    photoHeightMm,
    photoGapMm,
    ornamentMm,
    sW,
    sH,
  };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
  rotationDeg: number,
  filterCss: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  if (filterCss && filterCss !== 'none') {
    ctx.filter = filterCss;
  }

  const cx = dx + dw / 2;
  const cy = dy + dh / 2;
  ctx.translate(cx + (offsetX / 100) * dw, cy + (offsetY / 100) * dh);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.scale(zoom, zoom);

  const isQuarterTurn = Math.abs(rotationDeg % 180) === 90;
  const boxW = isQuarterTurn ? dh : dw;
  const boxH = isQuarterTurn ? dw : dh;
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = boxW / Math.max(1, boxH);

  let renderW = boxW;
  let renderH = boxH;
  if (imgRatio > boxRatio) {
    renderH = boxH;
    renderW = boxH * imgRatio;
  } else {
    renderW = boxW;
    renderH = boxW / imgRatio;
  }

  ctx.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH);
  ctx.restore();
}

function drawSidePattern(
  ctx: CanvasRenderingContext2D,
  pattern: StripDesign['sidePattern'],
  x: number,
  y: number,
  w: number,
  h: number,
  color1: string,
  color2: string,
  u: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (pattern === 'checker') {
    ctx.fillStyle = color1;
    ctx.fillRect(x, y, w, h);
    const tile = w * 2;
    const half = tile / 2;
    for (let ty = y; ty < y + h + tile; ty += tile) {
      ctx.fillStyle = color2;
      ctx.fillRect(x, ty, half, half);
      ctx.fillRect(x + half, ty + half, half, half);
    }
  } else if (pattern === 'sprocket') {
    ctx.fillStyle = color2;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color1;
    const holeW = w * 0.56;
    const holeH = holeW * 1.15;
    const step = holeH * 1.95;
    const hx = x + (w - holeW) / 2;
    const rad = Math.max(0.2 * u, holeW * 0.18);
    for (let hy = y + holeH * 0.45; hy + holeH < y + h; hy += step) {
      ctx.beginPath();
      ctx.roundRect(hx, hy, holeW, holeH, rad);
      ctx.fill();
    }
  } else if (pattern === 'stripes') {
    ctx.fillStyle = color2;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color1;
    const sw = Math.max(0.25 * u, w * 0.18);
    ctx.fillRect(x + w * 0.25, y, sw, h);
    ctx.fillRect(x + w * 0.65, y, sw, h);
  } else {
    ctx.fillStyle = color2;
    ctx.fillRect(x, y, w, h);
  }

  ctx.restore();
}

export async function renderStripToCanvas(
  ctx: CanvasRenderingContext2D,
  design: StripDesign,
  originX: number,
  originY: number,
  pxPerMm: number
): Promise<void> {
  const u = pxPerMm;
  const totalW = design.widthMm * u;
  const totalH = design.heightMm * u;
  const m = getStripMetrics(design);

  const b = m.borderMm * u;
  const topBarH = m.topBarMm * u;
  const bottomBarH = m.bottomBarMm * u;
  const sideW = m.sideMm * u;
  const photoBorder = m.photoBorderMm * u;
  const filmY = originY + b + topBarH;
  const filmH = Math.max(1, totalH - b * 2 - topBarH - bottomBarH);
  const centerX = originX + b + sideW;
  const centerW = Math.max(1, totalW - b * 2 - sideW * 2);

  const isCircle = m.shape === 'circle';
  const cx = originX + totalW / 2;
  const cy = originY + totalH / 2;
  const outerR = Math.min(totalW, totalH) / 2;

  // Outer strip clip (rectangle or circle)
  ctx.save();
  ctx.beginPath();
  if (isCircle) {
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  } else {
    ctx.rect(originX, originY, totalW, totalH);
  }
  ctx.clip();

  // Background fill
  ctx.fillStyle = design.colors.bg;
  ctx.fillRect(originX, originY, totalW, totalH);

  const hasBgImage = Boolean(design.bgImage);
  const bgTarget = design.bgImageTarget ?? 'full';
  const bgFit = design.bgImageFit ?? 'cover';
  const bgOpacity = design.bgImageOpacity ?? 1;
  const bgImg = hasBgImage && design.bgImage ? await loadImage(design.bgImage) : null;

  const drawCustomBgRegion = (rx: number, ry: number, rw: number, rh: number) => {
    if (!bgImg) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, ry, rw, rh);
    ctx.clip();
    ctx.globalAlpha = bgOpacity;

    if (bgFit === 'repeat') {
      const tileW = Math.max(10, sideW * 2.2);
      const tileH = tileW * (bgImg.naturalHeight / Math.max(1, bgImg.naturalWidth));
      for (let ty = ry; ty < ry + rh; ty += tileH) {
        for (let tx = rx; tx < rx + rw; tx += tileW) {
          ctx.drawImage(bgImg, tx, ty, tileW, tileH);
        }
      }
    } else if (bgFit === 'contain') {
      const imgRatio = bgImg.naturalWidth / Math.max(1, bgImg.naturalHeight);
      const boxRatio = rw / Math.max(1, rh);
      let dw = rw;
      let dh = rh;
      if (imgRatio > boxRatio) {
        dw = rw;
        dh = rw / imgRatio;
      } else {
        dh = rh;
        dw = rh * imgRatio;
      }
      ctx.drawImage(bgImg, rx + (rw - dw) / 2, ry + (rh - dh) / 2, dw, dh);
    } else {
      const imgRatio = bgImg.naturalWidth / Math.max(1, bgImg.naturalHeight);
      const boxRatio = rw / Math.max(1, rh);
      let dw = rw;
      let dh = rh;
      if (imgRatio > boxRatio) {
        dh = rh;
        dw = rh * imgRatio;
      } else {
        dw = rw;
        dh = rw / imgRatio;
      }
      ctx.drawImage(bgImg, rx + (rw - dw) / 2, ry + (rh - dh) / 2, dw, dh);
    }
    ctx.restore();
  };

  if (bgImg && bgTarget === 'full') {
    drawCustomBgRegion(originX, originY, totalW, totalH);
  }

  // Bars
  if (!(bgImg && bgTarget === 'full' && bgOpacity >= 0.99)) {
    ctx.fillStyle = design.colors.bar;
    ctx.fillRect(originX + b, originY + b, totalW - b * 2, topBarH);
    ctx.fillRect(originX + b, originY + totalH - b - bottomBarH, totalW - b * 2, bottomBarH);
  }

  // Caption in bottom bar
  if (design.showCaption && design.caption.trim()) {
    ctx.save();
    ctx.fillStyle = design.captionColor || '#ffffff';
    const fontSize = Math.max(6, bottomBarH * 0.44);
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      design.caption.trim(),
      originX + totalW / 2,
      originY + totalH - b - bottomBarH / 2 + fontSize * 0.04,
      totalW - b * 2 - 2 * u
    );
    ctx.restore();
  }

  // Side patterns
  if (!(bgImg && bgTarget === 'full' && bgOpacity >= 0.99)) {
    drawSidePattern(
      ctx,
      design.sidePattern,
      originX + b,
      filmY,
      sideW,
      filmH,
      design.colors.checker1,
      design.colors.checker2,
      u
    );
    drawSidePattern(
      ctx,
      design.sidePattern,
      originX + totalW - b - sideW,
      filmY,
      sideW,
      filmH,
      design.colors.checker1,
      design.colors.checker2,
      u
    );
  }

  if (bgImg && bgTarget === 'sides') {
    drawCustomBgRegion(originX + b, filmY, sideW, filmH);
    drawCustomBgRegion(originX + totalW - b - sideW, filmY, sideW, filmH);
  }

  if (bgImg && bgTarget === 'center') {
    drawCustomBgRegion(centerX, filmY, centerW, filmH);
  }

  // Photo slots (supports 1 photo or 3 photos, circular inner frame when circle + 1 photo)
  const photoH = m.photoHeightMm * u;
  const padY = m.padYMm * u;
  const gapY = m.photoGapMm * u;
  const isCircleSingle = isCircle && m.photoCount === 1;

  if (isCircleSingle) {
    const slot = design.photos[0];
    const rimPad = Math.max(b + 1.4 * u, outerR * 0.16);
    const photoR = Math.max(2, outerR - rimPad);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, photoR, 0, Math.PI * 2);
    ctx.fillStyle = design.colors.photoBg || '#171717';
    ctx.fill();
    ctx.clip();

    if (slot.src) {
      const img = await loadImage(slot.src);
      if (img) {
        drawCoverImage(
          ctx,
          img,
          cx - photoR,
          cy - photoR,
          photoR * 2,
          photoR * 2,
          slot.zoom,
          slot.offsetX,
          slot.offsetY,
          slot.rotation,
          getFilterCss(slot.filter)
        );
      }
    } else {
      ctx.save();
      ctx.fillStyle = '#94a3b8';
      const labelSize = Math.max(6, 2.2 * m.sW * u);
      ctx.font = `600 ${labelSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FOTO 1', cx, cy);
      ctx.restore();
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, photoR, 0, Math.PI * 2);
    ctx.strokeStyle = design.colors.photoBorder;
    ctx.lineWidth = photoBorder;
    ctx.stroke();
    ctx.restore();
  } else {
    for (let i = 0; i < m.photoCount; i++) {
      const slot = design.photos[i];
      const py = filmY + padY + gapY * (i + 1) + photoH * i;

      // Photo slot background
      ctx.fillStyle = design.colors.photoBg || '#171717';
      ctx.fillRect(centerX, py, centerW, photoH);

      if (slot.src) {
        const img = await loadImage(slot.src);
        if (img) {
          drawCoverImage(
            ctx,
            img,
            centerX,
            py,
            centerW,
            photoH,
            slot.zoom,
            slot.offsetX,
            slot.offsetY,
            slot.rotation,
            getFilterCss(slot.filter)
          );
        }
      } else {
        ctx.save();
        ctx.fillStyle = '#94a3b8';
        const labelSize = Math.max(6, 2.1 * m.sW * u);
        ctx.font = `600 ${labelSize}px "Plus Jakarta Sans", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`FOTO ${i + 1}`, centerX + centerW / 2, py + photoH / 2);
        ctx.restore();
      }

      // Photo frame border
      ctx.strokeStyle = design.colors.photoBorder;
      ctx.lineWidth = photoBorder;
      ctx.strokeRect(
        centerX + photoBorder / 2,
        py + photoBorder / 2,
        centerW - photoBorder,
        photoH - photoBorder
      );
    }
  }

  // Preset 4-corner decor ornaments (exact positions matching prototype)
  if (design.ornament && design.ornament !== 'none') {
    const fontSize = Math.max(6, m.ornamentMm * u);
    ctx.save();
    ctx.font = `${fontSize}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textBaseline = 'middle';

    // Top center
    ctx.textAlign = 'center';
    ctx.fillText(design.ornament, originX + totalW / 2, filmY + 2 * m.sH * u + fontSize * 0.4);
    // Bottom center
    ctx.fillText(design.ornament, originX + totalW / 2, filmY + filmH - 2 * m.sH * u - fontSize * 0.4);
    // Left
    ctx.textAlign = 'left';
    ctx.fillText(design.ornament, originX + b + sideW, filmY + filmH * 0.38);
    // Right
    ctx.textAlign = 'right';
    ctx.fillText(design.ornament, originX + totalW - b - sideW, filmY + filmH * 0.65);

    ctx.restore();
  }

  // Custom draggable stickers
  for (const sticker of design.stickers) {
    const sw = (sticker.sizePct / 100) * totalW;
    const sx = originX + (sticker.left / 100) * totalW;
    const sy = originY + (sticker.top / 100) * totalH;

    ctx.save();
    ctx.globalAlpha = sticker.opacity;

    if (sticker.kind === 'emoji') {
      ctx.translate(sx + sw / 2, sy + sw / 2);
      ctx.rotate((sticker.rotation * Math.PI) / 180);
      ctx.font = `${sw * 0.88}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sticker.src, 0, sw * 0.04);
    } else {
      const img = await loadImage(sticker.src);
      if (img) {
        const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
        const sh = sw * aspect;
        ctx.translate(sx + sw / 2, sy + sh / 2);
        ctx.rotate((sticker.rotation * Math.PI) / 180);
        ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
      }
    }

    ctx.restore();
  }

  ctx.restore();

  // Outer border drawn cleanly on top
  ctx.save();
  ctx.strokeStyle = design.colors.border;
  ctx.lineWidth = b;
  if (isCircle) {
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, outerR - b / 2), 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeRect(originX + b / 2, originY + b / 2, totalW - b, totalH - b);
  }
  ctx.restore();
}

export async function exportSingleStripPng(design: StripDesign, dpi = 300): Promise<string> {
  const pxPerMm = dpi / 25.4;
  // Ensure at least ~600px wide for crisp sharing on mini 23mm strips when 300dpi is small
  const effectivePxPerMm = Math.max(pxPerMm, dpi >= 600 ? 600 / 25.4 : 28);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(design.widthMm * effectivePxPerMm));
  canvas.height = Math.max(1, Math.round(design.heightMm * effectivePxPerMm));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung browser ini.');

  await renderStripToCanvas(ctx, design, 0, 0, effectivePxPerMm);
  return canvas.toDataURL('image/png');
}

export function computePrintGrid(design: StripDesign, settings: PrintSettings) {
  const paper = getPaperDimensions(settings.paper, design.widthMm, design.heightMm, settings.orientation);
  if (settings.paper === 'single') {
    return {
      paper,
      cols: 1,
      rows: 1,
      maxPerPage: 1,
      actualCopies: 1,
      marginX: 0,
      marginY: 0,
      gap: 0,
    };
  }
  const margin = 5;
  const gap = Math.max(0, settings.gapMm);
  const availW = paper.widthMm - margin * 2;
  const availH = paper.heightMm - margin * 2;
  const cols = Math.max(1, Math.floor((availW + gap) / (design.widthMm + gap)));
  const rows = Math.max(1, Math.floor((availH + gap) / (design.heightMm + gap)));
  const maxPerPage = cols * rows;
  const actualCopies = Math.min(Math.max(1, settings.copies), maxPerPage);
  const usedCols = Math.min(cols, actualCopies);
  const usedRows = Math.ceil(actualCopies / cols);
  const totalGridW = usedCols * design.widthMm + (usedCols - 1) * gap;
  const totalGridH = usedRows * design.heightMm + (usedRows - 1) * gap;
  const marginX = Math.max(0, (paper.widthMm - totalGridW) / 2);
  const marginY = Math.max(0, (paper.heightMm - totalGridH) / 2);

  return {
    paper,
    cols,
    rows,
    maxPerPage,
    actualCopies,
    marginX,
    marginY,
    gap,
  };
}

export async function exportPrintSheetPng(
  design: StripDesign,
  settings: PrintSettings,
  dpi = 300,
  slotDesigns?: Array<StripDesign | undefined>
): Promise<string> {
  const grid = computePrintGrid(design, settings);
  const pxPerMm = dpi / 25.4;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(grid.paper.widthMm * pxPerMm));
  canvas.height = Math.max(1, Math.round(grid.paper.heightMm * pxPerMm));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung browser ini.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const isCustomMode = settings.slotMode === 'custom' && settings.paper !== 'single';

  for (let i = 0; i < grid.actualCopies; i++) {
    const col = i % grid.cols;
    const row = Math.floor(i / grid.cols);
    const ox = (grid.marginX + col * (design.widthMm + grid.gap)) * pxPerMm;
    const oy = (grid.marginY + row * (design.heightMm + grid.gap)) * pxPerMm;
    const rawSlot = isCustomMode ? slotDesigns?.[i] : undefined;
    const slotDesign: StripDesign = rawSlot
      ? {
          ...rawSlot,
          widthMm: design.widthMm,
          heightMm: design.heightMm,
          shape: design.shape,
        }
      : design;
    await renderStripToCanvas(ctx, slotDesign, ox, oy, pxPerMm);

    if (settings.showCutMarks && settings.paper !== 'single') {
      ctx.save();
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
      ctx.lineWidth = Math.max(1, 0.15 * pxPerMm);
      ctx.setLineDash([0.8 * pxPerMm, 0.8 * pxPerMm]);
      const sw = design.widthMm * pxPerMm;
      const sh = design.heightMm * pxPerMm;
      const pad = 1.2 * pxPerMm;
      if ((design.shape ?? 'rect') === 'circle') {
        ctx.beginPath();
        ctx.arc(ox + sw / 2, oy + sh / 2, Math.min(sw, sh) / 2 + pad, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeRect(ox - pad, oy - pad, sw + pad * 2, sh + pad * 2);
      }
      ctx.restore();
    }
  }

  return canvas.toDataURL('image/png');
}
