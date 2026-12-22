import React, { useRef } from 'react';
import { getFilterCss } from '../constants/presets';
import type { StickerItem, StripDesign } from '../types/strip';
import { getStripMetrics } from '../utils/exportCanvas';

interface PhotoStripViewProps {
  design: StripDesign;
  /** Width in CSS pixels (or exact print mm handled via parent scale) */
  widthPx: number;
  interactive?: boolean;
  selectedPhotoIndex?: number | null;
  selectedStickerId?: string | null;
  onSelectPhoto?: (index: number) => void;
  onPhotoDrop?: (index: number, file: File) => void;
  onSelectSticker?: (id: string | null) => void;
  onMoveSticker?: (id: string, left: number, top: number) => void;
  onMoveStickerEnd?: () => void;
  className?: string;
  showEmptyHint?: boolean;
}

export const PhotoStripView: React.FC<PhotoStripViewProps> = ({
  design,
  widthPx,
  interactive = false,
  selectedPhotoIndex = null,
  selectedStickerId = null,
  onSelectPhoto,
  onPhotoDrop,
  onSelectSticker,
  onMoveSticker,
  onMoveStickerEnd,
  className = '',
  showEmptyHint = true,
}) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    startLeft: number;
    startTop: number;
  } | null>(null);

  const u = widthPx / Math.max(1, design.widthMm); // pixels per mm
  const heightPx = design.heightMm * u;
  const m = getStripMetrics(design);

  const borderPx = m.borderMm * u;
  const topBarPx = m.topBarMm * u;
  const bottomBarPx = m.bottomBarMm * u;
  const sidePx = m.sideMm * u;
  const photoBorderPx = m.photoBorderMm * u;
  const padYPx = m.padYMm * u;
  const photoHPx = m.photoHeightMm * u;
  const photoGapPx = m.photoGapMm * u;
  const ornamentPx = Math.max(5, m.ornamentMm * u);

  const getSideStyle = (): React.CSSProperties => {
    const { checker1, checker2 } = design.colors;
    const base: React.CSSProperties = {
      width: `${sidePx}px`,
      flexShrink: 0,
      height: '100%',
    };

    if (design.bgImage && (design.bgImageTarget ?? 'full') === 'full' && (design.bgImageOpacity ?? 1) >= 0.99) {
      return {
        ...base,
        backgroundColor: 'transparent',
      };
    }

    if (design.sidePattern === 'checker') {
      const tile = sidePx * 2;
      return {
        ...base,
        backgroundColor: checker1,
        backgroundImage: `conic-gradient(${checker2} 25%, ${checker1} 0 50%, ${checker2} 0 75%, ${checker1} 0)`,
        backgroundSize: `${tile}px ${tile}px`,
      };
    }

    if (design.sidePattern === 'stripes') {
      return {
        ...base,
        backgroundColor: checker2,
        backgroundImage: `linear-gradient(90deg, transparent 25%, ${checker1} 25%, ${checker1} 43%, transparent 43%, transparent 65%, ${checker1} 65%, ${checker1} 83%, transparent 83%)`,
      };
    }

    return {
      ...base,
      backgroundColor: checker2,
    };
  };

  const renderSprocketHoles = () => {
    if (design.sidePattern !== 'sprocket') return null;
    const holeW = sidePx * 0.56;
    const holeH = holeW * 1.15;
    const step = holeH * 1.95;
    const filmHeightPx = Math.max(1, heightPx - borderPx * 2 - topBarPx - bottomBarPx);
    const count = Math.max(1, Math.floor((filmHeightPx - holeH * 0.45) / step));
    const holes = [];
    for (let i = 0; i < count; i++) {
      holes.push(
        <div
          key={i}
          style={{
            width: `${holeW}px`,
            height: `${holeH}px`,
            borderRadius: `${Math.max(0.5, holeW * 0.18)}px`,
            backgroundColor: design.colors.checker1,
            position: 'absolute',
            left: `${(sidePx - holeW) / 2}px`,
            top: `${holeH * 0.45 + i * step}px`,
          }}
        />
      );
    }
    return holes;
  };

  const handleStickerPointerDown = (e: React.PointerEvent<HTMLDivElement>, sticker: StickerItem) => {
    if (!interactive) return;
    e.preventDefault();
    e.stopPropagation();
    onSelectSticker?.(sticker.id);
    dragStateRef.current = {
      id: sticker.id,
      startX: e.clientX,
      startY: e.clientY,
      startLeft: sticker.left,
      startTop: sticker.top,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStickerPointerMove = (e: React.PointerEvent<HTMLDivElement>, sticker: StickerItem) => {
    if (!interactive || !dragStateRef.current || dragStateRef.current.id !== sticker.id) return;
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect = stripRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dxPct = ((e.clientX - dragStateRef.current.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragStateRef.current.startY) / rect.height) * 100;
    const nextLeft = Math.max(-10, Math.min(95, dragStateRef.current.startLeft + dxPct));
    const nextTop = Math.max(-5, Math.min(96, dragStateRef.current.startTop + dyPct));
    onMoveSticker?.(sticker.id, Number(nextLeft.toFixed(1)), Number(nextTop.toFixed(1)));
  };

  const handleStickerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStateRef.current = null;
    onMoveStickerEnd?.();
  };

  const sideStyle = getSideStyle();
  const sprocketHoles = renderSprocketHoles();

  const hasBgImage = Boolean(design.bgImage);
  const bgFit = design.bgImageFit ?? 'cover';
  const bgOpacity = design.bgImageOpacity ?? 1;
  const bgTarget = design.bgImageTarget ?? 'full';

  const getBgImageLayerStyle = (): React.CSSProperties => ({
    backgroundImage: `url("${design.bgImage}")`,
    backgroundPosition: 'center',
    backgroundRepeat: bgFit === 'repeat' ? 'repeat' : 'no-repeat',
    backgroundSize:
      bgFit === 'repeat'
        ? `${sidePx * 2.2}px auto`
        : bgFit === 'contain'
        ? 'contain'
        : 'cover',
    opacity: bgOpacity,
  });

  const isCircle = m.shape === 'circle';
  const isCircleSingle = isCircle && m.photoCount === 1;
  const visiblePhotos = design.photos.slice(0, m.photoCount);
  const circleRimPadPx = Math.max(borderPx + 1.4 * u, (Math.min(widthPx, heightPx) / 2) * 0.16);

  return (
    <div
      ref={stripRef}
      onClick={() => {
        if (interactive) onSelectSticker?.(null);
      }}
      className={`relative select-none overflow-hidden shrink-0 ${className}`}
      style={{
        width: `${widthPx}px`,
        height: `${heightPx}px`,
        borderRadius: isCircle ? '50%' : undefined,
        backgroundColor: design.colors.bg,
        border: `${borderPx}px solid ${design.colors.border}`,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Custom Theme Background Image (Full Strip) */}
      {hasBgImage && bgTarget === 'full' && (
        <div
          className="pointer-events-none absolute inset-0 z-0"
          style={getBgImageLayerStyle()}
        />
      )}

      {/* Top Bar */}
      <div
        className="relative z-[1]"
        style={{
          width: '100%',
          height: `${topBarPx}px`,
          backgroundColor:
            hasBgImage && bgTarget === 'full' && bgOpacity >= 0.99
              ? 'transparent'
              : design.colors.bar,
          flexShrink: 0,
        }}
      />

      {/* Film Middle */}
      <div className="relative z-[1] flex flex-1 min-h-0 w-full">
        {/* Left Side */}
        <div className="relative overflow-hidden" style={sideStyle}>
          {hasBgImage && bgTarget === 'sides' && (
            <div
              className="pointer-events-none absolute inset-0 z-0"
              style={getBgImageLayerStyle()}
            />
          )}
          {!(hasBgImage && (bgTarget === 'sides' || (bgTarget === 'full' && bgOpacity >= 0.99))) && sprocketHoles}
        </div>

        {/* Center Photos */}
        <div
          className="relative flex flex-1 flex-col min-w-0 overflow-hidden"
          style={{
            paddingTop: `${padYPx + photoGapPx}px`,
            paddingBottom: `${padYPx + photoGapPx}px`,
            gap: `${photoGapPx}px`,
          }}
        >
          {hasBgImage && bgTarget === 'center' && (
            <div
              className="pointer-events-none absolute inset-0 z-0"
              style={getBgImageLayerStyle()}
            />
          )}
          {!isCircleSingle &&
            visiblePhotos.map((slot, index) => {
              const isSelected = interactive && selectedPhotoIndex === index && !selectedStickerId;
              return (
                <div
                  key={slot.id}
                  onClick={(e) => {
                    if (!interactive) return;
                    e.stopPropagation();
                    onSelectSticker?.(null);
                    onSelectPhoto?.(index);
                  }}
                  onDragOver={(e) => {
                    if (!interactive) return;
                    e.preventDefault();
                  }}
                  onDrop={(e) => {
                    if (!interactive) return;
                    e.preventDefault();
                    e.stopPropagation();
                    const file = e.dataTransfer.files?.[0];
                    if (file && onPhotoDrop) {
                      onPhotoDrop(index, file);
                    }
                  }}
                  className={`relative z-[1] w-full shrink-0 overflow-hidden ${interactive ? 'cursor-pointer group' : ''}`}
                  style={{
                    height: `${photoHPx}px`,
                    backgroundColor: design.colors.photoBg || '#171717',
                    border: `${photoBorderPx}px solid ${design.colors.photoBorder}`,
                  }}
                >
                  {slot.src ? (
                    <img
                      src={slot.src}
                      alt={`Foto ${index + 1}`}
                      draggable={false}
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                      style={{
                        transform: `translate(${slot.offsetX}%, ${slot.offsetY}%) rotate(${slot.rotation}deg) scale(${slot.zoom})`,
                        filter: getFilterCss(slot.filter),
                      }}
                    />
                  ) : (
                    showEmptyHint && (
                      <div
                        className="pointer-events-none absolute inset-0 flex items-center justify-center font-semibold tracking-wide text-slate-400"
                        style={{ fontSize: `${Math.max(5, 2.0 * m.sW * u)}px` }}
                      >
                        FOTO {index + 1}
                      </div>
                    )
                  )}

                  {isSelected && (
                    <div
                      className="no-print pointer-events-none absolute inset-0 z-10"
                      style={{
                        boxShadow: 'inset 0 0 0 2px #2563EB',
                      }}
                    />
                  )}
                </div>
              );
            })}
        </div>

        {/* Right Side */}
        <div className="relative overflow-hidden" style={sideStyle}>
          {hasBgImage && bgTarget === 'sides' && (
            <div
              className="pointer-events-none absolute inset-0 z-0"
              style={getBgImageLayerStyle()}
            />
          )}
          {!(hasBgImage && (bgTarget === 'sides' || (bgTarget === 'full' && bgOpacity >= 0.99))) && sprocketHoles}
        </div>

        {/* Preset Corner Ornaments matching prototype */}
        {design.ornament && design.ornament !== 'none' && (
          <>
            <span
              className="pointer-events-none absolute z-[5] leading-none"
              style={{
                top: `${2 * m.sH * u}px`,
                left: '50%',
                transform: 'translateX(-50%)',
                fontSize: `${ornamentPx}px`,
              }}
            >
              {design.ornament}
            </span>
            <span
              className="pointer-events-none absolute z-[5] leading-none"
              style={{
                left: `${sidePx}px`,
                top: '38%',
                transform: 'translateY(-50%)',
                fontSize: `${ornamentPx}px`,
              }}
            >
              {design.ornament}
            </span>
            <span
              className="pointer-events-none absolute z-[5] leading-none"
              style={{
                right: `${sidePx}px`,
                top: '65%',
                transform: 'translateY(-50%)',
                fontSize: `${ornamentPx}px`,
              }}
            >
              {design.ornament}
            </span>
            <span
              className="pointer-events-none absolute z-[5] leading-none"
              style={{
                bottom: `${2 * m.sH * u}px`,
                left: '50%',
                transform: 'translateX(-50%)',
                fontSize: `${ornamentPx}px`,
              }}
            >
              {design.ornament}
            </span>
          </>
        )}
      </div>

      {/* Bottom Bar */}
      <div
        className="relative z-[1] flex items-center justify-center overflow-hidden px-1"
        style={{
          width: '100%',
          height: `${bottomBarPx}px`,
          backgroundColor:
            hasBgImage && bgTarget === 'full' && bgOpacity >= 0.99
              ? 'transparent'
              : design.colors.bar,
          flexShrink: 0,
        }}
      >
        {design.showCaption && design.caption.trim() && (
          <span
            className="truncate font-semibold tracking-wide"
            style={{
              color: design.captionColor || '#ffffff',
              fontSize: `${Math.max(4, bottomBarPx * 0.44)}px`,
              lineHeight: 1,
            }}
          >
            {design.caption.trim()}
          </span>
        )}
      </div>

      {/* Circular Single Photo Slot (centered relative to full circle) */}
      {isCircleSingle &&
        (() => {
          const slot = design.photos[0];
          const isSelected = interactive && selectedPhotoIndex === 0 && !selectedStickerId;
          const innerDiameter = Math.max(4, Math.min(widthPx, heightPx) - circleRimPadPx * 2);
          return (
            <div
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectSticker?.(null);
                onSelectPhoto?.(0);
              }}
              onDragOver={(e) => {
                if (!interactive) return;
                e.preventDefault();
              }}
              onDrop={(e) => {
                if (!interactive) return;
                e.preventDefault();
                e.stopPropagation();
                const file = e.dataTransfer.files?.[0];
                if (file && onPhotoDrop) {
                  onPhotoDrop(0, file);
                }
              }}
              className={`absolute left-1/2 top-1/2 z-[4] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full ${
                interactive ? 'cursor-pointer' : ''
              }`}
              style={{
                width: `${innerDiameter}px`,
                height: `${innerDiameter}px`,
                backgroundColor: design.colors.photoBg || '#171717',
                border: `${photoBorderPx}px solid ${design.colors.photoBorder}`,
              }}
            >
              {slot.src ? (
                <img
                  src={slot.src}
                  alt="Foto 1"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  style={{
                    transform: `translate(${slot.offsetX}%, ${slot.offsetY}%) rotate(${slot.rotation}deg) scale(${slot.zoom})`,
                    filter: getFilterCss(slot.filter),
                  }}
                />
              ) : (
                showEmptyHint && (
                  <div
                    className="pointer-events-none absolute inset-0 flex items-center justify-center font-semibold tracking-wide text-slate-400"
                    style={{ fontSize: `${Math.max(6, 2.2 * m.sW * u)}px` }}
                  >
                    FOTO 1
                  </div>
                )
              )}
              {isSelected && (
                <div
                  className="no-print pointer-events-none absolute inset-0 z-10 rounded-full"
                  style={{ boxShadow: 'inset 0 0 0 2px #2563EB' }}
                />
              )}
            </div>
          );
        })()}

      {/* Draggable Custom Stickers */}
      {design.stickers.map((sticker) => {
        const isSelected = interactive && selectedStickerId === sticker.id;
        const stickerW = (sticker.sizePct / 100) * widthPx;
        return (
          <div
            key={sticker.id}
            onPointerDown={(e) => handleStickerPointerDown(e, sticker)}
            onPointerMove={(e) => handleStickerPointerMove(e, sticker)}
            onPointerUp={handleStickerPointerUp}
            onPointerCancel={handleStickerPointerUp}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectSticker?.(sticker.id);
            }}
            className={`absolute z-20 touch-none ${interactive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
            style={{
              left: `${sticker.left}%`,
              top: `${sticker.top}%`,
              width: `${stickerW}px`,
              opacity: sticker.opacity,
              transform: `rotate(${sticker.rotation}deg)`,
              outline: isSelected ? '1.5px dashed #2563EB' : 'none',
              outlineOffset: '2px',
            }}
          >
            {sticker.kind === 'emoji' ? (
              <div
                className="flex items-center justify-center leading-none"
                style={{
                  width: `${stickerW}px`,
                  height: `${stickerW}px`,
                  fontSize: `${stickerW * 0.88}px`,
                }}
              >
                {sticker.src}
              </div>
            ) : (
              <img
                src={sticker.src}
                alt="Ornamen stiker"
                draggable={false}
                className="pointer-events-none block h-auto w-full object-contain"
              />
            )}
          </div>
        );
      })}
    </div>
  );
};
