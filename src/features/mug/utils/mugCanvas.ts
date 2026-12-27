import { getFilterCss } from '../../strip/constants/presets';
import type { MugDesign } from '../types/mug';
import type { PhotoSlot, StripDesign } from '../../strip/types/strip';
import { renderStripToCanvas } from '../../strip/utils/exportCanvas';

export interface RectPct {
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadImageCached(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  const existing = imageCache.get(src);
  if (existing) return existing;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imageCache.set(src, promise);
  if (imageCache.size > 30) {
    const firstKey = imageCache.keys().next().value;
    if (firstKey) imageCache.delete(firstKey);
  }
  return promise;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  slot: PhotoSlot
) {
  ctx.save();
  ctx.filter = getFilterCss(slot.filter);
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx + (slot.offsetX / 100) * w, cy + (slot.offsetY / 100) * h);
  ctx.rotate((slot.rotation * Math.PI) / 180);
  ctx.scale(slot.zoom, slot.zoom);

  const isQuarterTurn = slot.rotation % 180 !== 0;
  const drawBoxW = isQuarterTurn ? h : w;
  const drawBoxH = isQuarterTurn ? w : h;

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = drawBoxW / Math.max(1, drawBoxH);
  let dw = drawBoxW;
  let dh = drawBoxH;
  if (imgRatio > boxRatio) {
    dh = drawBoxH;
    dw = dh * imgRatio;
  } else {
    dw = drawBoxW;
    dh = dw / Math.max(0.0001, imgRatio);
  }
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

/**
 * Shared normalized photo slot coordinates (0–100% of wrap width & height).
 * Keeps interactive flat wrap editing and 300 DPI Canvas export identical.
 */
export function getMugPhotoSlotRects(mug: MugDesign): RectPct[] {
  const reserveText = mug.showText && (mug.title.trim() || mug.subtitle.trim());
  const topPad = reserveText && mug.textPosition === 'top' ? 21 : 7;
  const bottomPad = reserveText && mug.textPosition === 'bottom' ? 21 : 7;
  const availH = Math.max(30, 100 - topPad - bottomPad);

  if (mug.layout === 'full') {
    return [{ xPct: 0, yPct: 0, wPct: 100, hPct: 100 }];
  }

  if (mug.layout === 'dual') {
    // Left side & right side facing away from handle seam
    const w = 36;
    return [
      { xPct: 7, yPct: topPad, wPct: w, hPct: availH },
      { xPct: 57, yPct: topPad, wPct: w, hPct: availH },
    ];
  }

  if (mug.layout === 'collage3') {
    const gap = 3.5;
    const padX = 5;
    const w = (100 - padX * 2 - gap * 2) / 3;
    return [
      { xPct: padX, yPct: topPad, wPct: w, hPct: availH },
      { xPct: padX + w + gap, yPct: topPad, wPct: w, hPct: availH },
      { xPct: padX + (w + gap) * 2, yPct: topPad, wPct: w, hPct: availH },
    ];
  }

  return [];
}

export async function renderMugWrapToCanvas(
  ctx: CanvasRenderingContext2D,
  mug: MugDesign,
  widthPx: number,
  heightPx: number,
  stripDesign?: StripDesign,
  showEmptyPlaceholders = true
): Promise<void> {
  const pxPerMm = widthPx / Math.max(1, mug.widthMm);
  ctx.save();
  ctx.clearRect(0, 0, widthPx, heightPx);

  // Base wrap background
  ctx.fillStyle = mug.bgColor || '#ffffff';
  ctx.fillRect(0, 0, widthPx, heightPx);

  // Optional custom background image
  if (mug.bgImage) {
    const bgImg = await loadImageCached(mug.bgImage);
    if (bgImg) {
      ctx.save();
      ctx.globalAlpha = mug.bgImageOpacity ?? 0.9;
      const imgRatio = bgImg.naturalWidth / Math.max(1, bgImg.naturalHeight);
      const boxRatio = widthPx / Math.max(1, heightPx);
      let dw = widthPx;
      let dh = heightPx;
      if (imgRatio > boxRatio) {
        dh = heightPx;
        dw = dh * imgRatio;
      } else {
        dw = widthPx;
        dh = dw / Math.max(0.0001, imgRatio);
      }
      ctx.drawImage(bgImg, (widthPx - dw) / 2, (heightPx - dh) / 2, dw, dh);
      ctx.restore();
    }
  }

  // Subtle top/bottom decorative accent frame for non-full layouts
  if (mug.layout !== 'full' && mug.frameBorderMm > 0) {
    const borderPx = mug.frameBorderMm * pxPerMm;
    ctx.save();
    ctx.strokeStyle = mug.frameColor || '#cbd5e1';
    ctx.lineWidth = Math.max(1, borderPx);
    const inset = borderPx * 1.4;
    ctx.strokeRect(inset, inset, widthPx - inset * 2, heightPx - inset * 2);
    ctx.restore();
  }

  // Content layers
  if (mug.layout === 'strip' && stripDesign) {
    const reserveText = mug.showText && (mug.title.trim() || mug.subtitle.trim());
    const topPadPx = (reserveText && mug.textPosition === 'top' ? 0.2 : 0.08) * heightPx;
    const bottomPadPx = (reserveText && mug.textPosition === 'bottom' ? 0.2 : 0.08) * heightPx;
    const availH = Math.max(20, heightPx - topPadPx - bottomPadPx);
    const aspect = stripDesign.widthMm / Math.max(1, stripDesign.heightMm);
    const targetStripH = availH;
    const targetStripW = targetStripH * aspect;
    const stripPxPerMm = targetStripH / Math.max(1, stripDesign.heightMm);

    const drawStripAt = async (centerX: number) => {
      const ox = centerX - targetStripW / 2;
      const oy = topPadPx;
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
      ctx.shadowBlur = Math.max(4, pxPerMm * 2.5);
      ctx.shadowOffsetY = Math.max(1, pxPerMm * 0.8);
      ctx.fillStyle = mug.stripAccentBg || '#ffffff';
      if ((stripDesign.shape ?? 'rect') === 'circle') {
        ctx.beginPath();
        ctx.arc(centerX, oy + targetStripH / 2, Math.min(targetStripW, targetStripH) / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(ox, oy, targetStripW, targetStripH);
      }
      ctx.restore();
      await renderStripToCanvas(ctx, stripDesign, ox, oy, stripPxPerMm);
    };

    if (mug.stripCopies === 2) {
      await drawStripAt(widthPx * 0.27);
      await drawStripAt(widthPx * 0.73);
    } else {
      await drawStripAt(widthPx * 0.5);
    }
  } else {
    const rects = getMugPhotoSlotRects(mug);
    const radiusPx = mug.layout === 'full' ? 0 : mug.photoRadiusMm * pxPerMm;
    const borderPx = mug.layout === 'full' ? 0 : mug.frameBorderMm * pxPerMm;

    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      const slot = mug.photos[i];
      const x = (r.xPct / 100) * widthPx;
      const y = (r.yPct / 100) * heightPx;
      const w = (r.wPct / 100) * widthPx;
      const h = (r.hPct / 100) * heightPx;

      ctx.save();
      roundedRectPath(ctx, x, y, w, h, radiusPx);
      ctx.fillStyle = slot?.src ? '#0f172a' : 'rgba(148, 163, 184, 0.14)';
      ctx.fill();
      ctx.clip();

      if (slot?.src) {
        const img = await loadImageCached(slot.src);
        if (img) {
          drawCoverPhoto(ctx, img, x, y, w, h, slot);
        }
      } else if (showEmptyPlaceholders) {
        ctx.save();
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
        ctx.setLineDash([Math.max(4, pxPerMm * 1.4), Math.max(4, pxPerMm * 1.2)]);
        ctx.lineWidth = Math.max(1, pxPerMm * 0.35);
        roundedRectPath(ctx, x + 1, y + 1, w - 2, h - 2, radiusPx);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(71, 85, 105, 0.85)';
        const fontSize = Math.max(11, Math.min(w, h) * 0.11);
        ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Foto ${i + 1}`, x + w / 2, y + h / 2 - fontSize * 0.55);
        ctx.font = `400 ${fontSize * 0.72}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = 'rgba(100, 116, 139, 0.8)';
        ctx.fillText('Klik untuk unggah', x + w / 2, y + h / 2 + fontSize * 0.6);
        ctx.restore();
      }
      ctx.restore();

      if (borderPx > 0 && (slot?.src || !showEmptyPlaceholders)) {
        ctx.save();
        roundedRectPath(ctx, x, y, w, h, radiusPx);
        ctx.strokeStyle = mug.frameColor || '#cbd5e1';
        ctx.lineWidth = Math.max(1, borderPx);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Optional Typography block
  if (mug.showText && (mug.title.trim() || mug.subtitle.trim())) {
    const titleSize = Math.max(10, (mug.titleSizePct / 100) * heightPx);
    const subSize = Math.max(8, titleSize * 0.52);
    const lineGap = titleSize * 0.25;
    const totalTextH =
      (mug.title.trim() ? titleSize : 0) +
      (mug.subtitle.trim() ? subSize : 0) +
      (mug.title.trim() && mug.subtitle.trim() ? lineGap : 0);

    let anchorX = widthPx / 2;
    if (mug.textAlign === 'left') anchorX = widthPx * 0.06;
    if (mug.textAlign === 'right') anchorX = widthPx * 0.94;

    let startY = heightPx / 2 - totalTextH / 2;
    if (mug.textPosition === 'top') {
      startY = heightPx * 0.1 - totalTextH / 2;
    } else if (mug.textPosition === 'bottom') {
      startY = heightPx * 0.9 - totalTextH / 2;
    }

    ctx.save();
    // Add subtle contrast pill/scrim behind centered text over full-wrap photos
    if (mug.layout === 'full' && mug.photos[0]?.src) {
      const boxPadY = heightPx * 0.035;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      roundedRectPath(
        ctx,
        widthPx * 0.04,
        startY - boxPadY,
        widthPx * 0.92,
        totalTextH + boxPadY * 2,
        Math.max(4, pxPerMm * 2)
      );
      ctx.fill();
    }

    ctx.textAlign = mug.textAlign;
    ctx.textBaseline = 'top';
    let cursorY = startY;

    if (mug.title.trim()) {
      ctx.font = `700 ${titleSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = mug.textColor || '#1e293b';
      ctx.fillText(mug.title.trim(), anchorX, cursorY, widthPx * 0.88);
      cursorY += titleSize + lineGap;
    }

    if (mug.subtitle.trim()) {
      ctx.font = `500 ${subSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = mug.subtitleColor || '#64748b';
      ctx.fillText(mug.subtitle.trim(), anchorX, cursorY, widthPx * 0.88);
    }
    ctx.restore();
  }

  ctx.restore();
}

export async function exportMugWrapPng(
  mug: MugDesign,
  dpi = 300,
  stripDesign?: StripDesign,
  mirror = false
): Promise<string> {
  const pxPerMm = dpi / 25.4;
  const w = Math.max(100, Math.round(mug.widthMm * pxPerMm));
  const h = Math.max(100, Math.round(mug.heightMm * pxPerMm));

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = w;
  tempCanvas.height = h;
  const tempCtx = tempCanvas.getContext('2d');
  if (!tempCtx) throw new Error('Canvas tidak didukung browser ini.');

  await renderMugWrapToCanvas(tempCtx, mug, w, h, stripDesign, false);

  if (!mirror) {
    return tempCanvas.toDataURL('image/png');
  }

  // Flip horizontally for heat-press sublimation printing
  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('Canvas tidak didukung browser ini.');
  outCtx.translate(w, 0);
  outCtx.scale(-1, 1);
  outCtx.drawImage(tempCanvas, 0, 0);
  return outCanvas.toDataURL('image/png');
}
