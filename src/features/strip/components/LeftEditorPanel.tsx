import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Circle,
  ImagePlus,
  Palette,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  BORDER_SIZE_OPTIONS,
  ORNAMENT_OPTIONS,
  ORNAMENT_SIZE_OPTIONS,
  QUICK_STICKER_EMOJIS,
  SIDE_PATTERN_OPTIONS,
  STRIP_SIZE_PRESETS,
  THEME_PRESETS,
  formatMmValue,
} from '../constants/presets';
import type {
  BgImageFit,
  BgImageTarget,
  BorderSizeValue,
  EditorTab,
  OrnamentSizeValue,
  PhotoCount,
  SidePattern,
  StripColors,
  StripDesign,
  StripShape,
  StripSizePreset,
} from '../types/strip';

interface LeftEditorPanelProps {
  design: StripDesign;
  activeTab: EditorTab;
  selectedPhotoIndex: number | null;
  onTabChange: (tab: EditorTab) => void;
  onUploadMultiplePhotos: (files: FileList) => void;
  onUploadSinglePhoto: (index: number, file: File) => void;
  onSelectPhoto: (index: number) => void;
  onSwapPhotos: (fromIndex: number, toIndex: number) => void;
  onClearPhoto: (index: number) => void;
  onClearAllPhotos: () => void;
  onSelectTheme: (themeId: string) => void;
  onColorChange: <K extends keyof StripColors>(key: K, value: StripColors[K]) => void;
  onSidePatternChange: (pattern: SidePattern) => void;
  onUploadThemeImage: (file: File) => void;
  onUpdateThemeImage: (patch: Partial<Pick<StripDesign, 'bgImageFit' | 'bgImageOpacity' | 'bgImageTarget'>>) => void;
  onClearThemeImage: () => void;
  onSizeChange: (widthMm: number, heightMm: number, shape?: StripShape, photoCount?: PhotoCount) => void;
  customSizePresets: StripSizePreset[];
  onAddSizePreset: (preset: Omit<StripSizePreset, 'id' | 'isCustom'>) => void;
  onDeleteSizePreset: (id: string) => void;
  onOrnamentChange: (ornament: string) => void;
  onOrnamentSizeChange: (size: OrnamentSizeValue) => void;
  onUploadSticker: (file: File) => void;
  onAddEmojiSticker: (emoji: string) => void;
  onClearStickers: () => void;
  onCaptionChange: (patch: Partial<Pick<StripDesign, 'caption' | 'captionColor' | 'showCaption'>>) => void;
  onRequestReset: () => void;
}

const TABS: Array<{ id: EditorTab; label: string; icon: React.ReactNode }> = [
  { id: 'photos', label: 'Foto', icon: <ImagePlus className="h-3.5 w-3.5" /> },
  { id: 'theme', label: 'Tema', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { id: 'colors', label: 'Warna', icon: <Palette className="h-3.5 w-3.5" /> },
  { id: 'ornaments', label: 'Ornamen', icon: <Type className="h-3.5 w-3.5" /> },
];

export const LeftEditorPanel: React.FC<LeftEditorPanelProps> = ({
  design,
  activeTab,
  selectedPhotoIndex,
  onTabChange,
  onUploadMultiplePhotos,
  onUploadSinglePhoto,
  onSelectPhoto,
  onSwapPhotos,
  onClearPhoto,
  onClearAllPhotos,
  onSelectTheme,
  onColorChange,
  onSidePatternChange,
  onUploadThemeImage,
  onUpdateThemeImage,
  onClearThemeImage,
  onSizeChange,
  customSizePresets,
  onAddSizePreset,
  onDeleteSizePreset,
  onOrnamentChange,
  onOrnamentSizeChange,
  onUploadSticker,
  onAddEmojiSticker,
  onClearStickers,
  onCaptionChange,
  onRequestReset,
}) => {
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const slotInputRefs = useRef<Array<HTMLInputElement | null>>([null, null, null]);
  const stickerInputRef = useRef<HTMLInputElement | null>(null);
  const themeImageInputRef = useRef<HTMLInputElement | null>(null);
  const [newPresetName, setNewPresetName] = useState('');

  const currentShape: StripShape = design.shape ?? 'rect';
  const currentPhotoCount: PhotoCount = design.photoCount ?? 3;
  const allSizePresets = [...STRIP_SIZE_PRESETS, ...customSizePresets];

  const [widthDraft, setWidthDraft] = useState(String(design.widthMm));
  const [heightDraft, setHeightDraft] = useState(String(design.heightMm));
  const editingFieldRef = useRef<'width' | 'height' | 'diameter' | null>(null);

  useEffect(() => {
    if (editingFieldRef.current !== 'width' && editingFieldRef.current !== 'diameter') {
      setWidthDraft(String(design.widthMm));
    }
  }, [design.widthMm]);

  useEffect(() => {
    if (editingFieldRef.current !== 'height') {
      setHeightDraft(String(design.heightMm));
    }
  }, [design.heightMm]);

  const parseDecimalMm = (raw: string): number | null => {
    const cleaned = raw.trim().replace(',', '.');
    if (!cleaned || cleaned === '.') return null;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  };

  const commitDimension = (field: 'width' | 'height' | 'diameter', rawValue: string) => {
    editingFieldRef.current = null;
    const parsed = parseDecimalMm(rawValue);
    if (field === 'diameter') {
      if (parsed === null) {
        setWidthDraft(String(design.widthMm));
        return;
      }
      const clamped = Math.max(10, Math.min(200, Number(parsed.toFixed(2))));
      setWidthDraft(String(clamped));
      onSizeChange(clamped, clamped, 'circle', currentPhotoCount);
      return;
    }
    if (field === 'width') {
      if (parsed === null) {
        setWidthDraft(String(design.widthMm));
        return;
      }
      const clamped = Math.max(10, Math.min(200, Number(parsed.toFixed(2))));
      setWidthDraft(String(clamped));
      onSizeChange(clamped, design.heightMm, 'rect', currentPhotoCount);
      return;
    }
    if (parsed === null) {
      setHeightDraft(String(design.heightMm));
      return;
    }
    const clamped = Math.max(10, Math.min(300, Number(parsed.toFixed(2))));
    setHeightDraft(String(clamped));
    onSizeChange(design.widthMm, clamped, 'rect', currentPhotoCount);
  };

  const colorFields: Array<{ key: Exclude<keyof StripColors, 'borderSize'>; label: string }> = [
    { key: 'border', label: 'Warna Pinggiran' },
    { key: 'bg', label: 'Warna Background' },
    { key: 'photoBorder', label: 'Warna Bingkai Foto' },
    { key: 'checker1', label: 'Warna Motif Film' },
    { key: 'checker2', label: 'Warna Kotak Motif' },
    { key: 'bar', label: 'Garis Atas & Bawah' },
    { key: 'photoBg', label: 'Dasar Slot Kosong' },
  ];

  const hasAnyPhoto = design.photos.some((p) => Boolean(p.src));

  return (
    <aside className="no-print order-2 flex w-full shrink-0 flex-col border-t border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#121923] lg:order-1 lg:h-full lg:w-[288px] lg:border-t-0 lg:border-r">
      {/* Segmented Tabs */}
      <div className="border-b border-slate-200 p-2 dark:border-slate-800">
        <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-800 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Panel Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {activeTab === 'photos' && (
          <div className="space-y-3.5">
            <div>
              <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Upload Foto</h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Pilih hingga 3 foto atau tarik langsung ke slot kanvas.
              </p>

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

              <button
                type="button"
                onClick={() => multiInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.length) {
                    onUploadMultiplePhotos(e.dataTransfer.files);
                  }
                }}
                className="mt-2 flex w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-center transition-colors hover:border-blue-500 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:border-blue-500 dark:hover:bg-blue-950/20"
              >
                <Upload className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                  Pilih 3 Foto Sekaligus
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  JPG, PNG, WebP · Seret &amp; lepas
                </span>
              </button>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {currentPhotoCount === 1 ? 'Slot Foto (1 Foto)' : 'Slot Foto (1 – 3)'}
                </h3>
                {hasAnyPhoto && (
                  <button
                    type="button"
                    onClick={onClearAllPhotos}
                    className="flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline dark:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                    Hapus Semua
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {design.photos.slice(0, currentPhotoCount).map((slot, index) => {
                  const isSelected = selectedPhotoIndex === index;
                  return (
                    <div
                      key={slot.id}
                      onClick={() => onSelectPhoto(index)}
                      className={`flex items-center gap-3 rounded-lg border p-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/50 dark:border-blue-500 dark:bg-blue-950/25'
                          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
                      }`}
                    >
                      <input
                        ref={(el) => {
                          slotInputRefs.current[index] = el;
                        }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            onUploadSinglePhoto(index, file);
                            e.target.value = '';
                          }
                        }}
                      />

                      <div className="flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100 text-[10px] font-semibold text-slate-400 dark:bg-slate-800">
                        {slot.src ? (
                          <img src={slot.src} alt={`Slot ${index + 1}`} className="h-full w-full object-cover" />
                        ) : (
                          <span>#{index + 1}</span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          Foto {index + 1}
                        </div>
                        <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {slot.src ? 'Terpasang · Klik untuk atur' : 'Belum ada gambar'}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Ganti foto"
                          onClick={(e) => {
                            e.stopPropagation();
                            slotInputRefs.current[index]?.click();
                          }}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          {slot.src ? 'Ganti' : 'Pilih'}
                        </button>
                        {slot.src && (
                          <button
                            type="button"
                            title="Hapus foto ini"
                            onClick={(e) => {
                              e.stopPropagation();
                              onClearPhoto(index);
                            }}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Swap shortcuts (only when 3 photos active) */}
              {currentPhotoCount === 3 && (
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSwapPhotos(0, 1)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ArrowUpDown className="h-3 w-3" />
                    Tukar 1 &amp; 2
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwapPhotos(1, 2)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ArrowUpDown className="h-3 w-3" />
                    Tukar 2 &amp; 3
                  </button>
                </div>
              )}
            </div>

            {/* Strip Dimensions & Presets */}
            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ukuran Strip (mm)
                </h3>
                <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {currentShape === 'circle'
                    ? `Ø ${formatMmValue(design.widthMm)} mm`
                    : `${formatMmValue(design.widthMm)}×${formatMmValue(design.heightMm)} mm`}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {allSizePresets.map((preset) => {
                  const active =
                    Math.abs(design.widthMm - preset.widthMm) < 0.05 &&
                    Math.abs(design.heightMm - preset.heightMm) < 0.05 &&
                    currentShape === preset.shape &&
                    currentPhotoCount === preset.photoCount;
                  return (
                    <div key={preset.id} className="relative group">
                      <button
                        type="button"
                        onClick={() =>
                          onSizeChange(
                            preset.widthMm,
                            preset.heightMm,
                            preset.shape,
                            preset.photoCount
                          )
                        }
                        className={`w-full rounded-lg border px-2 py-2 text-left transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        <div className="truncate pr-3 text-[11px] font-semibold leading-tight">
                          {preset.label}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 font-mono text-[10px] tabular-nums opacity-75">
                          <span>
                            {preset.shape === 'circle'
                              ? `Ø ${formatMmValue(preset.widthMm)}`
                              : `${formatMmValue(preset.widthMm)}×${formatMmValue(preset.heightMm)}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{preset.photoCount} foto</span>
                        </div>
                      </button>
                      {preset.isCustom && (
                        <button
                          type="button"
                          title={`Hapus preset ${preset.label}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSizePreset(preset.id);
                          }}
                          className="absolute top-1 right-1 rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Ukuran Custom */}
              <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ukuran Custom
                </h4>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSizeChange(design.widthMm, design.heightMm, 'rect', currentPhotoCount)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                      currentShape === 'rect'
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <Square className="h-3 w-3" />
                    Persegi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = Math.max(15, Math.min(120, design.widthMm));
                      onSizeChange(d, d, 'circle', 1);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                      currentShape === 'circle'
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <Circle className="h-3 w-3" />
                    Bulat
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {([1, 3] as PhotoCount[]).map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() =>
                        onSizeChange(design.widthMm, design.heightMm, currentShape, count)
                      }
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                        currentPhotoCount === count
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      Isi {count} Foto
                    </button>
                  ))}
                </div>

                {currentShape === 'circle' ? (
                  <label className="block">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Diameter Bulat (mm)
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="Contoh: 36 atau 40,5"
                      value={widthDraft}
                      onFocus={() => {
                        editingFieldRef.current = 'diameter';
                      }}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (!/^\d*[.,]?\d{0,2}$/.test(raw)) return;
                        setWidthDraft(raw);
                        const parsed = parseDecimalMm(raw);
                        if (parsed !== null && parsed >= 10 && parsed <= 200) {
                          const val = Number(parsed.toFixed(2));
                          onSizeChange(val, val, 'circle', currentPhotoCount);
                        }
                      }}
                      onBlur={() => commitDimension('diameter', widthDraft)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </label>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Lebar (mm)
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="26,9"
                        value={widthDraft}
                        onFocus={() => {
                          editingFieldRef.current = 'width';
                        }}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (!/^\d*[.,]?\d{0,2}$/.test(raw)) return;
                          setWidthDraft(raw);
                          const parsed = parseDecimalMm(raw);
                          if (parsed !== null && parsed >= 10 && parsed <= 200) {
                            const val = Number(parsed.toFixed(2));
                            onSizeChange(val, design.heightMm, 'rect', currentPhotoCount);
                          }
                        }}
                        onBlur={() => commitDimension('width', widthDraft)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.currentTarget.blur();
                          }
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Tinggi (mm)
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="43,9"
                        value={heightDraft}
                        onFocus={() => {
                          editingFieldRef.current = 'height';
                        }}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (!/^\d*[.,]?\d{0,2}$/.test(raw)) return;
                          setHeightDraft(raw);
                          const parsed = parseDecimalMm(raw);
                          if (parsed !== null && parsed >= 10 && parsed <= 300) {
                            const val = Number(parsed.toFixed(2));
                            onSizeChange(design.widthMm, val, 'rect', currentPhotoCount);
                          }
                        }}
                        onBlur={() => commitDimension('height', heightDraft)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.currentTarget.blur();
                          }
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </label>
                  </div>
                )}
                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                  Bisa dikosongkan &amp; pakai titik atau koma (10 – 200 mm).
                </p>
              </div>

              {/* Add Preset */}
              <div className="mt-3 space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Add Preset
                </h4>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const defaultLabel =
                      currentShape === 'circle'
                        ? `Bulat ${formatMmValue(design.widthMm)} mm`
                        : `${formatMmValue(design.widthMm)}×${formatMmValue(design.heightMm)}`;
                    onAddSizePreset({
                      label: newPresetName.trim() || defaultLabel,
                      widthMm: design.widthMm,
                      heightMm: currentShape === 'circle' ? design.widthMm : design.heightMm,
                      shape: currentShape,
                      photoCount: currentPhotoCount,
                    });
                    setNewPresetName('');
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    maxLength={24}
                    value={newPresetName}
                    onChange={(e) => setNewPresetName(e.target.value)}
                    placeholder="Nama preset baru..."
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'theme' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Pilih Tema Desain</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Terapkan palet warna dan ornamen instan, lalu ubah sesuka hati di tab Warna.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {THEME_PRESETS.map((theme) => {
                const active = design.themeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onSelectTheme(theme.id)}
                    className={`flex flex-col rounded-xl border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-50/50 dark:border-blue-500 dark:bg-blue-950/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className="flex h-12 w-full items-center justify-between overflow-hidden rounded-md px-2"
                      style={{
                        backgroundColor: theme.colors.bg,
                        border: `2px solid ${theme.colors.border}`,
                      }}
                    >
                      <div className="flex items-center gap-1">
                        <span
                          className="h-6 w-2 rounded-[2px]"
                          style={{ backgroundColor: theme.colors.checker1 }}
                        />
                        <span
                          className="h-6 w-2 rounded-[2px]"
                          style={{ backgroundColor: theme.colors.checker2 }}
                        />
                      </div>
                      <span className="text-base leading-none">{theme.ornament}</span>
                      <span
                        className="h-6 w-5 rounded-[2px] border"
                        style={{
                          backgroundColor: theme.colors.bar,
                          borderColor: theme.colors.photoBorder,
                        }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {theme.name}
                      </span>
                      {active && (
                        <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                          Aktif
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Custom Gambar Tema
                </h3>
                {design.bgImage && (
                  <button
                    type="button"
                    onClick={onClearThemeImage}
                    className="flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline dark:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                    Hapus
                  </button>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Gunakan gambar sendiri (JPG/PNG/WebP) sebagai latar atau bingkai tema strip.
              </p>

              <input
                ref={themeImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadThemeImage(file);
                    e.target.value = '';
                  }
                }}
              />

              {design.bgImage ? (
                <div className="mt-2.5 space-y-3">
                  <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-900/60">
                    <img
                      src={design.bgImage}
                      alt="Gambar tema aktif"
                      className="h-12 w-12 shrink-0 rounded-md object-cover border border-slate-200 dark:border-slate-700"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        Gambar Kustom Aktif
                      </div>
                      <button
                        type="button"
                        onClick={() => themeImageInputRef.current?.click()}
                        className="mt-0.5 text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Ganti Gambar
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Posisi Gambar
                    </span>
                    <div className="mt-1 grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'full', label: 'Penuh' },
                          { id: 'sides', label: 'Samping' },
                          { id: 'center', label: 'Tengah' },
                        ] as Array<{ id: BgImageTarget; label: string }>
                      ).map((opt) => {
                        const active = (design.bgImageTarget ?? 'full') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onUpdateThemeImage({ bgImageTarget: opt.id })}
                            className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                              active
                                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Tampilan Gambar
                    </span>
                    <div className="mt-1 grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'cover', label: 'Penuhi' },
                          { id: 'repeat', label: 'Pola' },
                          { id: 'contain', label: 'Pas' },
                        ] as Array<{ id: BgImageFit; label: string }>
                      ).map((opt) => {
                        const active = (design.bgImageFit ?? 'cover') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onUpdateThemeImage({ bgImageFit: opt.id })}
                            className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                              active
                                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="block">
                    <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                      <span>Transparansi Gambar</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {Math.round((design.bgImageOpacity ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={design.bgImageOpacity ?? 1}
                      onChange={(e) =>
                        onUpdateThemeImage({ bgImageOpacity: Number(e.target.value) })
                      }
                      className="mt-1 w-full"
                    />
                  </label>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => themeImageInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) onUploadThemeImage(file);
                  }}
                  className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-500 hover:bg-blue-50/40 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-blue-500"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Gambar Tema
                </button>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pola Bingkai Samping
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {SIDE_PATTERN_OPTIONS.map((opt) => {
                  const active = design.sidePattern === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onSidePatternChange(opt.value)}
                      className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'colors' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Custom Warna</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Mode: {design.themeId === 'custom' ? 'Custom' : THEME_PRESETS.find((t) => t.id === design.themeId)?.name}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {colorFields.map(({ key, label }) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{label}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] uppercase tabular-nums text-slate-500 dark:text-slate-400">
                      {design.colors[key]}
                    </span>
                    <input
                      type="color"
                      value={design.colors[key]}
                      onChange={(e) => onColorChange(key, e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded-md border border-slate-300 dark:border-slate-600"
                    />
                  </div>
                </label>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ketebalan Pinggiran
                </span>
                <select
                  value={design.colors.borderSize}
                  onChange={(e) => onColorChange('borderSize', e.target.value as BorderSizeValue)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {BORDER_SIZE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Caption / Label Bawah */}
            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Teks Bawah Strip
                </span>
                <button
                  type="button"
                  onClick={() => onCaptionChange({ showCaption: !design.showCaption })}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    design.showCaption
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {design.showCaption ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>
              {design.showCaption && (
                <div className="mt-2.5 space-y-2">
                  <input
                    type="text"
                    maxLength={28}
                    value={design.caption}
                    onChange={(e) => onCaptionChange({ caption: e.target.value })}
                    placeholder="Contoh: Jakarta 2026"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900/60">
                    <span className="text-[11px] text-slate-600 dark:text-slate-300">Warna Teks</span>
                    <input
                      type="color"
                      value={design.captionColor}
                      onChange={(e) => onCaptionChange({ captionColor: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded border border-slate-300 dark:border-slate-600"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'ornaments' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Ornamen Bawaan</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Ornamen otomatis dipasang di atas, bawah, kiri, dan kanan bingkai strip.
              </p>

              <div className="mt-3 space-y-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Pilih Ornamen</span>
                  <select
                    value={design.ornament}
                    onChange={(e) => onOrnamentChange(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {ORNAMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.value === 'none' ? opt.label : `${opt.value} ${opt.label}`}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Ukuran Ornamen</span>
                  <select
                    value={design.ornamentSize}
                    onChange={(e) => onOrnamentSizeChange(e.target.value as OrnamentSizeValue)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {ORNAMENT_SIZE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tambah Stiker Bebas
                </h3>
                <span className="font-mono text-[11px] tabular-nums text-slate-400">
                  {design.stickers.length} terpasang
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Geser stiker langsung di kanvas dengan mouse atau layar sentuh.
              </p>

              <div className="mt-2.5 grid grid-cols-8 gap-1">
                {QUICK_STICKER_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onAddEmojiSticker(emoji)}
                    title={`Tambah ${emoji}`}
                    className="flex h-8 w-full items-center justify-center rounded-md border border-slate-200 bg-white text-base transition-colors hover:border-blue-400 hover:bg-blue-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500 dark:hover:bg-blue-950/30"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <input
                ref={stickerInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadSticker(file);
                    e.target.value = '';
                  }
                }}
              />

              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => stickerInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Stiker Sendiri (PNG/JPG)
                </button>

                {design.stickers.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearStickers}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Semua Stiker Tambahan
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Panel Action */}
      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <button
          type="button"
          onClick={onRequestReset}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Desain
        </button>
      </div>
    </aside>
  );
};
