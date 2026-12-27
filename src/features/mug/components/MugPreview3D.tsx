import React, { useCallback, useEffect, useRef } from 'react';
import type { MugDesign } from '../types/mug';
import type { StripDesign } from '../../strip/types/strip';
import { renderMugWrapToCanvas } from '../utils/mugCanvas';

interface MugPreview3DProps {
  mug: MugDesign;
  stripDesign?: StripDesign;
  rotationDeg: number;
  onRotationChange: (deg: number) => void;
  width?: number;
  height?: number;
}

function normalizeDeg(deg: number): number {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}

function drawHandle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  cylR: number,
  cylH: number,
  handleAngleRad: number,
  handleColor: string,
  darkBase: boolean
) {
  const sinA = Math.sin(handleAngleRad);
  const cosA = Math.cos(handleAngleRad);
  const sideScale = Math.abs(sinA);
  if (sideScale < 0.04 && cosA < 0) return;

  const attachX = cx + cylR * 0.93 * sinA;
  const dir = sinA >= 0 ? 1 : -1;
  const reach = cylR * (0.28 + 0.56 * sideScale);
  const handleTopY = topY + cylH * 0.17;
  const handleBotY = topY + cylH * 0.78;
  const thickness = Math.max(10, cylR * 0.19);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft outer rim shadow
  ctx.beginPath();
  ctx.moveTo(attachX, handleTopY);
  ctx.bezierCurveTo(
    attachX + dir * reach * 1.18,
    handleTopY - cylH * 0.04,
    attachX + dir * reach * 1.24,
    handleBotY + cylH * 0.03,
    attachX,
    handleBotY
  );
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = thickness + 5;
  ctx.stroke();

  // Main ceramic body stroke
  ctx.beginPath();
  ctx.moveTo(attachX, handleTopY);
  ctx.bezierCurveTo(
    attachX + dir * reach * 1.18,
    handleTopY - cylH * 0.04,
    attachX + dir * reach * 1.24,
    handleBotY + cylH * 0.03,
    attachX,
    handleBotY
  );
  ctx.strokeStyle = handleColor;
  ctx.lineWidth = thickness;
  ctx.stroke();

  // Curved shading across handle
  const grad = ctx.createLinearGradient(attachX, handleTopY, attachX + dir * reach, handleBotY);
  grad.addColorStop(0, darkBase ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(15,23,42,0.28)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = thickness;
  ctx.stroke();

  // Specular highlight arc
  ctx.beginPath();
  ctx.moveTo(attachX, handleTopY + thickness * 0.14);
  ctx.bezierCurveTo(
    attachX + dir * reach * 1.04,
    handleTopY + cylH * 0.01,
    attachX + dir * reach * 1.08,
    handleBotY - cylH * 0.03,
    attachX,
    handleBotY - thickness * 0.12
  );
  ctx.strokeStyle = darkBase ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.45)';
  ctx.lineWidth = Math.max(2, thickness * 0.2);
  ctx.stroke();

  if (cosA > 0.65 && sideScale < 0.35) {
    ctx.beginPath();
    ctx.moveTo(attachX, handleTopY);
    ctx.lineTo(attachX, handleBotY);
    ctx.strokeStyle = 'rgba(15,23,42,0.18)';
    ctx.lineWidth = thickness + 6;
    ctx.stroke();
    ctx.strokeStyle = handleColor;
    ctx.lineWidth = thickness;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = Math.max(2, thickness * 0.25);
    ctx.stroke();
  }

  ctx.restore();
}

export const MugPreview3D: React.FC<MugPreview3DProps> = ({
  mug,
  stripDesign,
  rotationDeg,
  onRotationChange,
  width = 460,
  height = 380,
}) => {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const textureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStateRef = useRef<{ active: boolean; startX: number; startRot: number }>({
    active: false,
    startX: 0,
    startRot: 0,
  });

  const drawScene = useCallback(
    (angleDeg: number) => {
      const canvas = displayCanvasRef.current;
      const tex = textureCanvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.49;
      const cylR = Math.min(width * 0.27, height * 0.31);
      const cylH = Math.min(height * 0.62, cylR * 2.28);
      const topY = (height - cylH) / 2 - 4;
      const ellipseRy = cylR * 0.19;
      const darkBody = isDarkHex(mug.bodyColor);
      const darkHandle = isDarkHex(mug.handleColor);
      const wrapArcDeg = Math.min(315, Math.max(200, (mug.widthMm / 258) * 340));

      // Ground contact shadow
      const shadowGrad = ctx.createRadialGradient(
        cx + 8,
        topY + cylH + ellipseRy * 0.85,
        cylR * 0.12,
        cx + 8,
        topY + cylH + ellipseRy * 0.85,
        cylR * 1.45
      );
      shadowGrad.addColorStop(0, 'rgba(15, 23, 42, 0.26)');
      shadowGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.1)');
      shadowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(
        cx + 8,
        topY + cylH + ellipseRy * 0.85,
        cylR * 1.45,
        ellipseRy * 1.5,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Handle sits at world 180° (opposite front center 0°)
      const handleWorldDeg = normalizeDeg(180 - angleDeg);
      const handleAngleRad = (handleWorldDeg * Math.PI) / 180;
      const handleInFront = Math.cos(handleAngleRad) >= 0.08;

      if (!handleInFront) {
        drawHandle(ctx, cx, topY, cylR, cylH, handleAngleRad, mug.handleColor, darkHandle);
      }

      const drawCylinderPath = () => {
        ctx.beginPath();
        ctx.moveTo(cx - cylR, topY);
        ctx.lineTo(cx - cylR, topY + cylH);
        ctx.ellipse(cx, topY + cylH, cylR, ellipseRy, 0, Math.PI, 0, true);
        ctx.lineTo(cx + cylR, topY);
        ctx.ellipse(cx, topY, cylR, ellipseRy, 0, 0, Math.PI, false);
        ctx.closePath();
      };

      ctx.save();
      drawCylinderPath();
      ctx.fillStyle = mug.bodyColor;
      ctx.fill();
      ctx.clip();

      if (tex && tex.width > 0 && tex.height > 0) {
        const printMarginTop = cylH * 0.085;
        const printMarginBot = cylH * 0.095;
        const printH = cylH - printMarginTop - printMarginBot;
        const sliceW = 1.5;
        const startX = cx - cylR;
        const endX = cx + cylR;

        for (let sx = startX; sx <= endX; sx += sliceW) {
          const nx = Math.max(-1, Math.min(1, (sx - cx) / cylR));
          const thetaRad = Math.asin(nx);
          const thetaDeg = (thetaRad * 180) / Math.PI;
          const phiDeg = normalizeDeg(thetaDeg + angleDeg);

          if (phiDeg >= -wrapArcDeg / 2 && phiDeg <= wrapArcDeg / 2) {
            const u = (phiDeg + wrapArcDeg / 2) / wrapArcDeg;
            const srcX = Math.max(0, Math.min(tex.width - 2, u * (tex.width - 2)));
            const curveY = Math.cos(thetaRad) * ellipseRy * 0.92;
            const dy = topY + printMarginTop + curveY;
            ctx.drawImage(tex, srcX, 0, 2, tex.height, sx, dy, sliceW + 0.5, printH);
          }
        }
      }

      // Cylindrical lighting shading & specular reflections
      const shadeGrad = ctx.createLinearGradient(cx - cylR, topY, cx + cylR, topY);
      shadeGrad.addColorStop(0, darkBody ? 'rgba(0,0,0,0.52)' : 'rgba(15,23,42,0.28)');
      shadeGrad.addColorStop(0.11, darkBody ? 'rgba(0,0,0,0.16)' : 'rgba(15,23,42,0.06)');
      shadeGrad.addColorStop(0.24, 'rgba(255,255,255,0.28)');
      shadeGrad.addColorStop(0.32, 'rgba(255,255,255,0.06)');
      shadeGrad.addColorStop(0.66, 'rgba(0,0,0,0)');
      shadeGrad.addColorStop(0.84, darkBody ? 'rgba(0,0,0,0.18)' : 'rgba(15,23,42,0.09)');
      shadeGrad.addColorStop(1, darkBody ? 'rgba(0,0,0,0.58)' : 'rgba(15,23,42,0.34)');
      ctx.fillStyle = shadeGrad;
      ctx.fillRect(cx - cylR, topY - ellipseRy, cylR * 2, cylH + ellipseRy * 2.5);

      const specGrad = ctx.createLinearGradient(cx - cylR * 0.58, topY, cx - cylR * 0.36, topY);
      specGrad.addColorStop(0, 'rgba(255,255,255,0)');
      specGrad.addColorStop(0.45, darkBody ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.42)');
      specGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = specGrad;
      ctx.fillRect(cx - cylR * 0.62, topY, cylR * 0.3, cylH + ellipseRy);

      const botGrad = ctx.createLinearGradient(
        cx,
        topY + cylH - cylH * 0.12,
        cx,
        topY + cylH + ellipseRy
      );
      botGrad.addColorStop(0, 'rgba(15,23,42,0)');
      botGrad.addColorStop(1, 'rgba(15,23,42,0.2)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(cx - cylR, topY + cylH - cylH * 0.12, cylR * 2, cylH * 0.12 + ellipseRy * 1.2);
      ctx.restore();

      ctx.save();
      drawCylinderPath();
      ctx.strokeStyle = darkBody ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.09)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Top rim opening & inner cavity
      ctx.save();
      const rimThickness = Math.max(4, cylR * 0.055);
      ctx.beginPath();
      ctx.ellipse(cx, topY, cylR, ellipseRy, 0, 0, Math.PI * 2);
      ctx.fillStyle = mug.innerColor;
      ctx.fill();
      ctx.strokeStyle = darkBody ? 'rgba(255,255,255,0.15)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      const innerRx = cylR - rimThickness;
      const innerRy = Math.max(4, ellipseRy - rimThickness * 0.6);
      const cavityGrad = ctx.createLinearGradient(cx, topY - innerRy, cx, topY + innerRy);
      cavityGrad.addColorStop(0, 'rgba(15,23,42,0.42)');
      cavityGrad.addColorStop(0.65, 'rgba(15,23,42,0.12)');
      cavityGrad.addColorStop(1, 'rgba(255,255,255,0.12)');
      ctx.beginPath();
      ctx.ellipse(cx, topY + 1, innerRx, innerRy, 0, 0, Math.PI * 2);
      ctx.fillStyle = mug.innerColor;
      ctx.fill();
      ctx.fillStyle = cavityGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(cx, topY, cylR - 1, ellipseRy - 0.5, 0, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      if (handleInFront) {
        drawHandle(ctx, cx, topY, cylR, cylH, handleAngleRad, mug.handleColor, darkHandle);
      }

      ctx.restore();
    },
    [mug.bodyColor, mug.handleColor, mug.innerColor, mug.widthMm, width, height]
  );

  // Rebuild offscreen wrap texture only when mug or stripDesign changes
  useEffect(() => {
    let cancelled = false;
    const buildTexture = async () => {
      const texW = 900;
      const texH = Math.max(240, Math.round(texW * (mug.heightMm / Math.max(1, mug.widthMm))));
      let tex = textureCanvasRef.current;
      if (!tex) {
        tex = document.createElement('canvas');
        textureCanvasRef.current = tex;
      }
      tex.width = texW;
      tex.height = texH;
      const tCtx = tex.getContext('2d');
      if (!tCtx) return;
      await renderMugWrapToCanvas(tCtx, mug, texW, texH, stripDesign, true);
      if (!cancelled) {
        drawScene(rotationDeg);
      }
    };
    buildTexture();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mug, stripDesign, drawScene]);

  // Fast 60fps redraw when rotating cached cylinder texture
  useEffect(() => {
    drawScene(rotationDeg);
  }, [rotationDeg, drawScene]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = { active: true, startX: e.clientX, startRot: rotationDeg };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    onRotationChange(Math.round(normalizeDeg(dragStateRef.current.startRot - dx * 0.7)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragStateRef.current.active) {
      dragStateRef.current.active = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  return (
    <canvas
      ref={displayCanvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ width: `${width}px`, height: `${height}px` }}
      className="max-w-full cursor-grab touch-none select-none active:cursor-grabbing"
      aria-label="Pratinjau 3D Mug — geser ke kiri atau kanan untuk memutar"
    />
  );
};
