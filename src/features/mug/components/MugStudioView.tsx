import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FlipHorizontal,
  ImagePlus,
  RotateCcw,
  RotateCw,
  Trash2,
  Type,
  Upload,
  Palette,
  Image as ImageIcon,
} from 'lucide-react';
import {
  MUG_COLOR_PRESETS,
  MUG_LAYOUT_OPTIONS,
  MUG_SIZE_PRESETS,
  MUG_THEME_PRESETS,
} from '../constants/mugPresets';
import { PHOTO_FILTER_OPTIONS, formatMmValue } from '../../strip/constants/presets';
import type { MugDesign, MugPreviewMode } from '../types/mug';
import type { PhotoFilter, PhotoSlot, StripDesign } from '../../strip/types/strip';
import { getMugPhotoSlotRects, renderMugWrapToCanvas } from '../utils/mugCanvas';
import { MugPreview3D } from './MugPreview3D';

type MugLeftTab = 'photos' | 'theme' | 'text';

interface MugStudioViewProps {
  mug: MugDesign;
  stripDesign: StripDesign;
  isExporting: boolean;
  onChange: (updater: (prev: MugDesign) => MugDesign) => void;
  onUploadPhoto: (slotIndex: number, file: File) => void;
  onUploadMultiplePhotos: (files: FileList) => void;
  onUploadBgImage: (file: File) => void;
  onExportPng: () => void;
  onReset: () => void;
}

export const MugStudioView: React.FC<MugStudioViewProps> = ({
  mug,
  stripDesign,
  isExporting,
  onChange,
  onUploadPhoto,
  onUploadMultiplePhotos,
  onUploadBgImage,
  onExportPng,
  onReset,
}) => {
  const [leftTab, setLeftTab] = useState<MugLeftTab>('photos');
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [previewMode, setPreviewMode] = useState<MugPreviewMode>('split');
  const [rotationDeg, setRotationDeg] = useState<number>(-18);

  const [widthDraft, setWidthDraft] = useState<string>(String(mug.widthMm));
  const [heightDraft, setHeightDraft] = useState<string>(String(mug.heightMm));

  const flatCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const slotInputRef = useRef<HTMLInputElement | null>(null);
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const activeUploadIndexRef = useRef<number>(0);

  useEffect(() => {
    setWidthDraft(String(mug.widthMm));
  }, [mug.widthMm]);

  useEffect(() => {
    setHeightDraft(String(mug.heightMm));
  }, [mug.heightMm]);

  const maxSlots =
    mug.layout === 'full' ? 1 : mug.layout === 'dual' ? 2 : mug.layout === 'collage3' ? 3 : 0;

  useEffect(() => {
    if (maxSlots > 0 && selectedSlot >= maxSlots) {
      setSelectedSlot(0);
    }
  }, [maxSlots, selectedSlot]);

  // Draw crisp 2D flat wrap preview canvas
  useEffect(() => {
    let cancelled = false;
    const drawFlat = async () => {
      const canvas = flatCanvasRef.current;
      if (!canvas) return;
      const w = 880;
      const h = Math.max(220, Math.round(w * (mug.heightMm / Math.max(1, mug.widthMm))));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      await renderMugWrapToCanvas(ctx, mug, w, h, stripDesign, true);
      if (cancelled) return;
    };
    drawFlat();
    return () => {
      cancelled = true;
    };
  }, [mug, stripDesign, previewMode]);

  const activePhoto: PhotoSlot | undefined = maxSlots > 0 ? mug.photos[selectedSlot] : undefined;
  const slotRects = getMugPhotoSlotRects(mug);

  const commitDimensionDraft = (field: 'widthMm' | 'heightMm', raw: string) => {
    const parsed = parseFloat(raw.replace(',', '.'));
    if (!Number.isFinite(parsed)) {
      if (field === 'widthMm') setWidthDraft(String(mug.widthMm));
      else setHeightDraft(String(mug.heightMm));
      return;
    }
    const min = field === 'widthMm' ? 100 : 50;
    const max = field === 'widthMm' ? 280 : 160;
    const clamped = Math.round(Math.max(min, Math.min(max, parsed)) * 10) / 10;
    onChange((prev) => ({
      ...prev,
      sizePresetId: 'custom',
      [field]: clamped,
    }));
  };

  const triggerSlotUpload = (idx: number) => {
    activeUploadIndexRef.current = idx;
    slotInputRef.current?.click();
  };

  return (
    <main className="no-print flex flex-1 min-h-0 flex-col overflow-y-auto pb-20 lg:flex-row lg:overflow-hidden lg:pb-0">
      {/* Hidden file pickers */}
      <input
        ref={slotInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            onUploadPhoto(activeUploadIndexRef.current, f);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={multiInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onUploadMultiplePhotos(e.target.files);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={bgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            onUploadBgImage(f);
            e.target.value = '';
          }
        }}
      />

      {/* Left Mug Editor Panel */}
      <aside className="order-2 flex w-full shrink-0 flex-col border-t border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#121923] lg:order-1 lg:h-full lg:w-[292px] lg:border-t-0 lg:border-r">
        {/* Segmented Panel Tabs */}
        <div className="grid grid-cols-3 gap-0.5 border-b border-slate-200 p-2 dark:border-slate-800">
          {(
            [
              { id: 'photos', label: 'Foto', icon: ImageIcon },
              { id: 'theme', label: 'Mug & Tema', icon: Palette },
              { id: 'text', label: 'Teks', icon: Type },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = leftTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setLeftTab(t.id)}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3.5">
          {leftTab === 'photos' && (
            <>
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Tata Letak Desain Mug
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {MUG_LAYOUT_OPTIONS.map((opt) => {
                    const active = mug.layout === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange((prev) => ({ ...prev, layout: opt.id }))}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 text-blue-900 dark:border-blue-500 dark:bg-blue-950/35 dark:text-blue-100'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200'
                        }`}
                      >
                        <div className="text-xs font-semibold whitespace-nowrap">{opt.label}</div>
                        <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {mug.layout === 'strip' ? (
                <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Desain <strong>Foto Strip</strong> yang sedang aktif di tab Desain otomatis dipasang ke permukaan mug.
                  </p>
                  <div>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Jumlah Strip di Mug
                    </span>
                    <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
                      {([1, 2] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => onChange((prev) => ({ ...prev, stripCopies: cnt }))}
                          className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                            mug.stripCopies === cnt
                              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                          }`}
                        >
                          {cnt === 1 ? '1 Strip (Tengah)' : '2 Strip (Sisi)'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Unggah Foto Mug
                      </span>
                      {maxSlots > 1 && (
                        <button
                          type="button"
                          onClick={() => multiInputRef.current?.click()}
                          className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 whitespace-nowrap"
                        >
                          Pilih Sekaligus
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {Array.from({ length: maxSlots }).map((_, i) => {
                        const slot = mug.photos[i];
                        const isSel = selectedSlot === i;
                        const label =
                          mug.layout === 'full'
                            ? 'Gambar Full Wrap'
                            : mug.layout === 'dual'
                            ? i === 0
                              ? 'Sisi Kiri Mug'
                              : 'Sisi Kanan Mug'
                            : `Bingkai Foto ${i + 1}`;
                        return (
                          <div
                            key={i}
                            onClick={() => setSelectedSlot(i)}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-2 transition-colors ${
                              isSel
                                ? 'border-blue-500 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30'
                                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60'
                            }`}
                          >
                            <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-slate-100 text-[10px] font-semibold text-slate-400 dark:bg-slate-800">
                              {slot.src ? (
                                <img
                                  src={slot.src}
                                  alt={label}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <ImagePlus className="h-4 w-4" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                                {label}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                {slot.src ? 'Terpasang · Klik untuk atur' : 'Belum ada foto'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                title="Unggah / ganti foto"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedSlot(i);
                                  triggerSlotUpload(i);
                                }}
                                className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                <Upload className="h-3.5 w-3.5" />
                              </button>
                              {slot.src && (
                                <button
                                  type="button"
                                  title="Hapus foto"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onChange((prev) => {
                                      const next = [...prev.photos] as [
                                        PhotoSlot,
                                        PhotoSlot,
                                        PhotoSlot,
                                      ];
                                      next[i] = {
                                        ...next[i],
                                        src: '',
                                        zoom: 1,
                                        offsetX: 0,
                                        offsetY: 0,
                                        rotation: 0,
                                        filter: 'normal',
                                      };
                                      return { ...prev, photos: next };
                                    });
                                  }}
                                  className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {activePhoto?.src && (
                    <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Penyesuaian Foto #{selectedSlot + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => {
                              const next = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
                              next[selectedSlot] = {
                                ...next[selectedSlot],
                                zoom: 1,
                                offsetX: 0,
                                offsetY: 0,
                                rotation: 0,
                                filter: 'normal',
                              };
                              return { ...prev, photos: next };
                            })
                          }
                          className="text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                          Reset
                        </button>
                      </div>

                      <label className="block">
                        <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                          <span>Zoom</span>
                          <span className="font-mono tabular-nums">
                            {Math.round(activePhoto.zoom * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={2.5}
                          step={0.05}
                          value={activePhoto.zoom}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            onChange((prev) => {
                              const next = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
                              next[selectedSlot] = { ...next[selectedSlot], zoom: val };
                              return { ...prev, photos: next };
                            });
                          }}
                          className="mt-1 w-full"
                        />
                      </label>

                      <label className="block">
                        <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                          <span>Geser Horizontal</span>
                          <span className="font-mono tabular-nums">{activePhoto.offsetX}%</span>
                        </div>
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          step={1}
                          value={activePhoto.offsetX}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            onChange((prev) => {
                              const next = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
                              next[selectedSlot] = { ...next[selectedSlot], offsetX: val };
                              return { ...prev, photos: next };
                            });
                          }}
                          className="mt-1 w-full"
                        />
                      </label>

                      <label className="block">
                        <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                          <span>Geser Vertikal</span>
                          <span className="font-mono tabular-nums">{activePhoto.offsetY}%</span>
                        </div>
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          step={1}
                          value={activePhoto.offsetY}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            onChange((prev) => {
                              const next = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
                              next[selectedSlot] = { ...next[selectedSlot], offsetY: val };
                              return { ...prev, photos: next };
                            });
                          }}
                          className="mt-1 w-full"
                        />
                      </label>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-600 dark:text-slate-300">
                          Putar ({activePhoto.rotation}°)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => {
                              const next = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
                              next[selectedSlot] = {
                                ...next[selectedSlot],
                                rotation: (next[selectedSlot].rotation + 90) % 360,
                              };
                              return { ...prev, photos: next };
                            })
                          }
                          className="flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <RotateCw className="h-3 w-3" />
                          90°
                        </button>
                      </div>

                      <label className="block">
                        <span className="text-[11px] text-slate-600 dark:text-slate-300">
                          Filter Warna
                        </span>
                        <select
                          value={activePhoto.filter}
                          onChange={(e) => {
                            const val = e.target.value as PhotoFilter;
                            onChange((prev) => {
                              const next = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
                              next[selectedSlot] = { ...next[selectedSlot], filter: val };
                              return { ...prev, photos: next };
                            });
                          }}
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          {PHOTO_FILTER_OPTIONS.map((f) => (
                            <option key={f.value} value={f.value}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {leftTab === 'theme' && (
            <>
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Ukuran Mug (Area Cetak Wrap)
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {MUG_SIZE_PRESETS.map((preset) => {
                    const active = mug.sizePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            sizePresetId: preset.id,
                            widthMm: preset.widthMm,
                            heightMm: preset.heightMm,
                          }))
                        }
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 text-blue-900 dark:border-blue-500 dark:bg-blue-950/35 dark:text-blue-100'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200'
                        }`}
                      >
                        <div className="text-xs font-semibold whitespace-nowrap">{preset.label}</div>
                        <div className="mt-0.5 font-mono text-[10px] tabular-nums opacity-75">
                          {preset.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <label className="block">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Lebar Wrap (mm)
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={widthDraft}
                      onChange={(e) => {
                        setWidthDraft(e.target.value);
                        const parsed = parseFloat(e.target.value.replace(',', '.'));
                        if (Number.isFinite(parsed) && parsed >= 100 && parsed <= 280) {
                          onChange((prev) => ({
                            ...prev,
                            sizePresetId: 'custom',
                            widthMm: Math.round(parsed * 10) / 10,
                          }));
                        }
                      }}
                      onBlur={() => commitDimensionDraft('widthMm', widthDraft)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitDimensionDraft('widthMm', widthDraft);
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tinggi Wrap (mm)
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={heightDraft}
                      onChange={(e) => {
                        setHeightDraft(e.target.value);
                        const parsed = parseFloat(e.target.value.replace(',', '.'));
                        if (Number.isFinite(parsed) && parsed >= 50 && parsed <= 160) {
                          onChange((prev) => ({
                            ...prev,
                            sizePresetId: 'custom',
                            heightMm: Math.round(parsed * 10) / 10,
                          }));
                        }
                      }}
                      onBlur={() => commitDimensionDraft('heightMm', heightDraft)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitDimensionDraft('heightMm', heightDraft);
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Warna Gagang & Dalam Mug
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {MUG_COLOR_PRESETS.map((c) => {
                    const active = mug.mugColorPresetId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            mugColorPresetId: c.id,
                            bodyColor: c.bodyColor,
                            innerColor: c.innerColor,
                            handleColor: c.handleColor,
                          }))
                        }
                        title={c.label}
                        className={`flex flex-col items-center gap-1 rounded-lg border p-1.5 transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/35'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border border-slate-300 dark:border-slate-600">
                          <span
                            className="h-full w-1/2"
                            style={{ backgroundColor: c.bodyColor }}
                          />
                          <span
                            className="h-full w-1/2"
                            style={{ backgroundColor: c.innerColor }}
                          />
                        </div>
                        <span className="w-full truncate text-center text-[10px] text-slate-600 dark:text-slate-300">
                          {c.label.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Tema Latar Belakang Wrap
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {MUG_THEME_PRESETS.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          bgColor: theme.bgColor,
                          frameColor: theme.frameColor,
                          textColor: theme.textColor,
                          subtitleColor: theme.subtitleColor,
                          frameBorderMm: theme.borderWidthMm,
                        }))
                      }
                      className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 p-2 text-center hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                    >
                      <span
                        className="h-5 w-full rounded border border-slate-300/60"
                        style={{
                          backgroundColor: theme.bgColor,
                          boxShadow: `inset 0 0 0 2px ${theme.frameColor}`,
                        }}
                      />
                      <span className="w-full truncate text-[10px] font-medium text-slate-700 dark:text-slate-300">
                        {theme.label}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-700 dark:border-slate-700 dark:text-slate-200">
                    <span>Warna Latar</span>
                    <input
                      type="color"
                      value={mug.bgColor}
                      onChange={(e) => onChange((prev) => ({ ...prev, bgColor: e.target.value }))}
                      className="h-5 w-7 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-700 dark:border-slate-700 dark:text-slate-200">
                    <span>Warna Bingkai</span>
                    <input
                      type="color"
                      value={mug.frameColor}
                      onChange={(e) =>
                        onChange((prev) => ({ ...prev, frameColor: e.target.value }))
                      }
                      className="h-5 w-7 cursor-pointer"
                    />
                  </label>
                </div>

                <label className="block pt-1">
                  <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span>Tebal Bingkai</span>
                    <span className="font-mono tabular-nums">
                      {formatMmValue(mug.frameBorderMm)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3}
                    step={0.2}
                    value={mug.frameBorderMm}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, frameBorderMm: Number(e.target.value) }))
                    }
                    className="mt-1 w-full"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span>Sudut Foto</span>
                    <span className="font-mono tabular-nums">
                      {formatMmValue(mug.photoRadiusMm)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={0.5}
                    value={mug.photoRadiusMm}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, photoRadiusMm: Number(e.target.value) }))
                    }
                    className="mt-1 w-full"
                  />
                </label>
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Gambar Latar Kustom (Opsional)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => bgInputRef.current?.click()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {mug.bgImage ? 'Ganti Gambar Latar' : 'Unggah Gambar Latar'}
                  </button>
                  {mug.bgImage && (
                    <button
                      type="button"
                      title="Hapus gambar latar"
                      onClick={() => onChange((prev) => ({ ...prev, bgImage: '' }))}
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                {mug.bgImage && (
                  <label className="block">
                    <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                      <span>Transparansi Latar</span>
                      <span className="font-mono tabular-nums">
                        {Math.round(mug.bgImageOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={mug.bgImageOpacity}
                      onChange={(e) =>
                        onChange((prev) => ({ ...prev, bgImageOpacity: Number(e.target.value) }))
                      }
                      className="mt-1 w-full"
                    />
                  </label>
                )}
              </div>
            </>
          )}

          {leftTab === 'text' && (
            <div className="space-y-4">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Tampilkan Teks di Mug
                </span>
                <input
                  type="checkbox"
                  checked={mug.showText}
                  onChange={(e) => onChange((prev) => ({ ...prev, showText: e.target.checked }))}
                  className="h-4 w-4 accent-blue-600"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Judul Utama
                </span>
                <input
                  type="text"
                  value={mug.title}
                  onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Misal: Selamat Ulang Tahun"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Subjudul / Tanggal
                </span>
                <input
                  type="text"
                  value={mug.subtitle}
                  onChange={(e) => onChange((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="Misal: Edisi Spesial 2026"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </label>

              <div>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Posisi Teks
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
                  {(
                    [
                      { id: 'top', label: 'Atas' },
                      { id: 'center', label: 'Tengah' },
                      { id: 'bottom', label: 'Bawah' },
                    ] as const
                  ).map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => onChange((prev) => ({ ...prev, textPosition: pos.id }))}
                      className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                        mug.textPosition === pos.id
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Perataan
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
                  {(
                    [
                      { id: 'left', label: 'Kiri' },
                      { id: 'center', label: 'Tengah' },
                      { id: 'right', label: 'Kanan' },
                    ] as const
                  ).map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      onClick={() => onChange((prev) => ({ ...prev, textAlign: al.id }))}
                      className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                        mug.textAlign === al.id
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {al.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                  <span>Ukuran Judul</span>
                  <span className="font-mono tabular-nums">{mug.titleSizePct.toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={16}
                  step={0.5}
                  value={mug.titleSizePct}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, titleSizePct: Number(e.target.value) }))
                  }
                  className="mt-1 w-full"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-700 dark:border-slate-700 dark:text-slate-200">
                  <span>Warna Judul</span>
                  <input
                    type="color"
                    value={mug.textColor}
                    onChange={(e) => onChange((prev) => ({ ...prev, textColor: e.target.value }))}
                    className="h-5 w-7 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-700 dark:border-slate-700 dark:text-slate-200">
                  <span>Subjudul</span>
                  <input
                    type="color"
                    value={mug.subtitleColor}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, subtitleColor: e.target.value }))
                    }
                    className="h-5 w-7 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer Reset */}
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onReset}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/30"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Desain Mug
          </button>
        </div>
      </aside>

      {/* Center Mug Studio Viewport */}
      <section className="order-1 flex shrink-0 flex-col lg:order-2 lg:flex-1 lg:min-w-0 lg:min-h-0">
        {/* Compact Toolbar */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto border-b border-slate-200/80 bg-white/90 px-3 py-2 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#121923]/90 lg:px-4">
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={mug.name}
              onChange={(e) => onChange((prev) => ({ ...prev, name: e.target.value }))}
              aria-label="Nama desain mug"
              className="w-40 rounded-md border border-slate-200 bg-transparent px-2 py-1 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:text-slate-100"
            />
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {formatMmValue(mug.widthMm)} × {formatMmValue(mug.heightMm)} mm
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 shrink-0 dark:bg-slate-900">
            {(
              [
                { id: 'split', label: '3D + Wrap' },
                { id: '3d', label: '3D Mug' },
                { id: 'flat', label: 'Wrap 2D' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPreviewMode(m.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  previewMode === m.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  mirrorForSublimation: !prev.mirrorForSublimation,
                }))
              }
              title="Balik horizontal otomatis saat cetak/unduh untuk press sublimasi mug"
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mug.mirrorForSublimation
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <FlipHorizontal className="h-3.5 w-3.5" />
              Cermin {mug.mirrorForSublimation ? 'Aktif' : 'Off'}
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onExportPng}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              {isExporting ? 'Mengekspor...' : 'Unduh PNG 300 DPI'}
            </button>
          </div>
        </div>

        {/* Workspace Area — side-by-side on xl desktop in split mode */}
        <div
          className={`studio-grid flex flex-1 items-center justify-center overflow-auto p-4 lg:p-5 ${
            previewMode === 'split'
              ? 'flex-col gap-5 xl:flex-row xl:gap-6'
              : 'flex-col gap-4'
          }`}
        >
          {(previewMode === 'split' || previewMode === '3d') && (
            <div className="flex shrink-0 flex-col items-center">
              <MugPreview3D
                mug={mug}
                stripDesign={stripDesign}
                rotationDeg={rotationDeg}
                onRotationChange={setRotationDeg}
                width={previewMode === '3d' ? 500 : 350}
                height={previewMode === '3d' ? 390 : 285}
              />
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1">
                <span className="mr-1 text-[10px] text-slate-500 dark:text-slate-400">
                  Geser putar ·
                </span>
                {(
                  [
                    { label: 'Kiri', deg: -72 },
                    { label: 'Depan', deg: 0 },
                    { label: 'Kanan', deg: 72 },
                    { label: 'Gagang', deg: 180 },
                  ] as const
                ).map((ang) => (
                  <button
                    key={ang.label}
                    type="button"
                    onClick={() => setRotationDeg(ang.deg)}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors whitespace-nowrap ${
                      Math.abs(rotationDeg - ang.deg) < 16
                        ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {ang.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(previewMode === 'split' || previewMode === 'flat') && (
            <div
              className={`flex w-full flex-col items-center ${
                previewMode === 'split' ? 'max-w-[540px] flex-1' : 'max-w-[820px]'
              }`}
            >
              <div className="mb-1.5 flex w-full items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  Pola Cetak Datar (Wrap) · Klik area foto untuk unggah/ganti
                </span>
                <span className="font-mono tabular-nums">
                  {formatMmValue(mug.widthMm)} × {formatMmValue(mug.heightMm)} mm
                  {mug.mirrorForSublimation ? ' · Cermin Sublimasi' : ''}
                </span>
              </div>
              <div className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700">
                <canvas
                  ref={flatCanvasRef}
                  className="block w-full h-auto"
                  style={
                    mug.mirrorForSublimation ? { transform: 'scaleX(-1)' } : undefined
                  }
                />
                {/* Clickable slot overlays matching rendered geometry */}
                {mug.layout !== 'strip' &&
                  slotRects.map((rect, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedSlot(idx);
                        setLeftTab('photos');
                        if (!mug.photos[idx]?.src) {
                          triggerSlotUpload(idx);
                        }
                      }}
                      onDoubleClick={() => triggerSlotUpload(idx)}
                      title={`Slot ${idx + 1} · Klik untuk pilih, klik ganda untuk ganti foto`}
                      style={{
                        left: `${
                          mug.mirrorForSublimation ? 100 - rect.xPct - rect.wPct : rect.xPct
                        }%`,
                        top: `${rect.yPct}%`,
                        width: `${rect.wPct}%`,
                        height: `${rect.hPct}%`,
                      }}
                      className={`absolute rounded transition-shadow focus:outline-none ${
                        selectedSlot === idx
                          ? 'ring-2 ring-blue-500/80 ring-inset'
                          : 'hover:ring-2 hover:ring-blue-400/50 hover:ring-inset'
                      }`}
                      aria-label={`Pilih area foto ${idx + 1}`}
                    />
                  ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};
