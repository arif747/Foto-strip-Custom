import React, { useRef, useState } from 'react';
import {
  Download,
  Images,
  Layers,
  Printer,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { formatStripDimension } from '../../strip/constants/presets';
import type {
  PrintPaperMode,
  PrintSettings,
  SavedProject,
  StripDesign,
} from '../../strip/types/strip';
import { computePrintGrid } from '../../strip/utils/exportCanvas';
import { PhotoStripView } from '../../strip/components/PhotoStripView';

interface PrintLayoutViewProps {
  design: StripDesign;
  projects: SavedProject[];
  settings: PrintSettings;
  slotOverrides: Record<number, StripDesign>;
  isExporting: boolean;
  onChange: (patch: Partial<PrintSettings>) => void;
  onUploadSlotPhotos: (slotIndex: number, files: FileList) => void;
  onBatchUploadPhotos: (files: FileList, totalSlots: number) => void;
  onAssignSlotProject: (slotIndex: number, projectId: string) => void;
  onAutoFillFromProjects: (totalSlots: number) => void;
  onResetSlot: (slotIndex: number) => void;
  onResetAllSlots: () => void;
  onPrint: () => void;
  onExportSheet: () => void;
}

const PAPER_MODES: Array<{ id: PrintPaperMode; label: string; desc: string }> = [
  { id: 'single', label: 'Tunggal', desc: 'Sesuai ukuran strip' },
  { id: '4r', label: 'Kertas 4R', desc: '102 × 152 mm' },
  { id: 'a4', label: 'Kertas A4', desc: '210 × 297 mm' },
];

export const PrintLayoutView: React.FC<PrintLayoutViewProps> = ({
  design,
  projects,
  settings,
  slotOverrides,
  isExporting,
  onChange,
  onUploadSlotPhotos,
  onBatchUploadPhotos,
  onAssignSlotProject,
  onAutoFillFromProjects,
  onResetSlot,
  onResetAllSlots,
  onPrint,
  onExportSheet,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const slotFileInputRef = useRef<HTMLInputElement | null>(null);
  const batchFileInputRef = useRef<HTMLInputElement | null>(null);
  const activeUploadSlotRef = useRef<number>(0);

  const grid = computePrintGrid(design, settings);
  const previewMaxH = 500;
  const previewMaxW = 640;
  const pxPerMm = Math.min(previewMaxW / grid.paper.widthMm, previewMaxH / grid.paper.heightMm);
  const sheetW = grid.paper.widthMm * pxPerMm;
  const sheetH = grid.paper.heightMm * pxPerMm;

  const isMultiPaper = settings.paper !== 'single';
  const isCustomMode = isMultiPaper && settings.slotMode === 'custom';
  const activePhotoCount = design.photoCount ?? 3;
  const isCircle = (design.shape ?? 'rect') === 'circle';

  const getEffectiveDesign = (index: number): StripDesign => {
    if (!isCustomMode) return design;
    const override = slotOverrides[index];
    if (!override) return design;
    return {
      ...override,
      widthMm: design.widthMm,
      heightMm: design.heightMm,
      shape: design.shape,
    };
  };

  const getSlotSelectValue = (index: number): string => {
    const override = slotOverrides[index];
    if (!override) return '__current__';
    const matched = projects.find((p) => p.name === override.name && p.updatedAt && override === p.design);
    if (matched) return matched.id;
    return '__custom__';
  };

  return (
    <div className="no-print flex flex-1 min-h-0 flex-col overflow-y-auto pb-20 lg:flex-row lg:overflow-hidden lg:pb-0">
      {/* Hidden file pickers */}
      <input
        ref={slotFileInputRef}
        type="file"
        accept="image/*"
        multiple={activePhotoCount > 1}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onUploadSlotPhotos(activeUploadSlotRef.current, e.target.files);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={batchFileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onBatchUploadPhotos(e.target.files, grid.actualCopies);
            e.target.value = '';
          }
        }}
      />

      {/* Left Print Config */}
      <aside className="order-2 flex w-full shrink-0 flex-col border-t border-slate-200/80 bg-white p-3.5 dark:border-slate-800/80 dark:bg-[#121923] lg:order-1 lg:h-full lg:w-[304px] lg:overflow-y-auto lg:border-t-0 lg:border-r">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Tata Letak Cetak</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Cetak ukuran asli atau susun banyak strip (sama / beda foto) di 4R atau A4.
          </p>
        </div>

        <div className="mt-3 space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Ukuran Kertas</span>
          <div className="space-y-1.5">
            {PAPER_MODES.map((m) => {
              const active = settings.paper === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChange({ paper: m.id })}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 text-blue-900 dark:border-blue-500 dark:bg-blue-950/35 dark:text-blue-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-semibold">{m.label}</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-75">
                    {m.id === 'single'
                      ? formatStripDimension(design.widthMm, design.heightMm, design.shape ?? 'rect')
                      : m.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {isMultiPaper && (
          <div className="mt-4 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            {/* Slot Mode Toggle */}
            <div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Isi Strip di Kertas
              </span>
              <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => onChange({ slotMode: 'same' })}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    !isCustomMode
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  Sama Semua
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ slotMode: 'custom' })}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isCustomMode
                      ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-800 dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  Beda Tiap Strip
                </button>
              </div>
            </div>

            {/* Per-slot editor when custom mode is enabled */}
            {isCustomMode && (
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => batchFileInputRef.current?.click()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
                  >
                    <Images className="h-3.5 w-3.5" />
                    Muat Banyak Foto
                  </button>
                  {projects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onAutoFillFromProjects(grid.actualCopies)}
                      className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      Dari Proyek
                    </button>
                  )}
                  {Object.keys(slotOverrides).length > 0 && (
                    <button
                      type="button"
                      title="Samakan semua slot dengan desain aktif"
                      onClick={onResetAllSlots}
                      className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {activePhotoCount === 1
                    ? 'Tiap 1 foto akan mengisi 1 strip berbeda. Klik strip di kertas atau tombol Ganti Foto di bawah.'
                    : 'Tiap 3 foto akan mengisi 1 strip berbeda. Klik strip di kertas atau tombol Ganti Foto di bawah.'}
                </p>

                <div className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
                  {Array.from({ length: grid.actualCopies }).map((_, i) => {
                    const effective = getEffectiveDesign(i);
                    const hasOverride = Boolean(slotOverrides[i]);
                    const isSelected = selectedSlot === i;
                    const firstPhoto = effective.photos[0]?.src;
                    return (
                      <div
                        key={i}
                        onClick={() => setSelectedSlot(i)}
                        className={`flex items-center gap-2 rounded-lg border p-1.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-blue-500 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex h-10 w-8 shrink-0 items-center justify-center overflow-hidden rounded bg-slate-100 text-[10px] font-semibold text-slate-400 dark:bg-slate-800">
                          {firstPhoto ? (
                            <img
                              src={firstPhoto}
                              alt={`Slot ${i + 1}`}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span>#{i + 1}</span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                              Strip #{i + 1}
                            </span>
                            {hasOverride && (
                              <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400">
                                Kustom
                              </span>
                            )}
                          </div>
                          <select
                            value={getSlotSelectValue(i)}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => onAssignSlotProject(i, e.target.value)}
                            className="mt-0.5 w-full rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <option value="__current__">Desain Aktif</option>
                            {hasOverride && getSlotSelectValue(i) === '__custom__' && (
                              <option value="__custom__">Foto Kustom</option>
                            )}
                            {projects.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            title={`Ganti foto Strip #${i + 1}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSlot(i);
                              activeUploadSlotRef.current = i;
                              slotFileInputRef.current?.click();
                            }}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Upload className="h-3 w-3" />
                          </button>
                          {hasOverride && (
                            <button
                              type="button"
                              title="Kembalikan ke desain aktif"
                              onClick={(e) => {
                                e.stopPropagation();
                                onResetSlot(i);
                              }}
                              className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                            >
                              <RotateCcw className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Orientasi</span>
              <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
                {(['portrait', 'landscape'] as const).map((ori) => (
                  <button
                    key={ori}
                    type="button"
                    onClick={() => onChange({ orientation: ori })}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      settings.orientation === ori
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {ori === 'portrait' ? 'Potret' : 'Lanskap'}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                <span>Jumlah Strip per Lembar</span>
                <span className="font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                  {grid.actualCopies} / {grid.maxPerPage}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={Math.max(1, grid.maxPerPage)}
                step={1}
                value={Math.min(settings.copies, grid.maxPerPage)}
                onChange={(e) => onChange({ copies: Number(e.target.value) })}
                className="mt-1.5 w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                <span>Jarak Antar Strip</span>
                <span className="font-mono tabular-nums text-slate-500">{settings.gapMm} mm</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={settings.gapMm}
                onChange={(e) => onChange({ gapMm: Number(e.target.value) })}
                className="mt-1.5 w-full"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Garis Bantu Potong
              </span>
              <input
                type="checkbox"
                checked={settings.showCutMarks}
                onChange={(e) => onChange({ showCutMarks: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
            </label>
          </div>
        )}

        <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onPrint}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            <Printer className="h-4 w-4" />
            Cetak Sekarang
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={onExportSheet}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            {isExporting ? 'Menyiapkan PNG...' : 'Unduh Lembar PNG (300 DPI)'}
          </button>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          Tips cetak Windows: pilih skala <strong>100% / Ukuran Aktual</strong> dan aktifkan <strong>Grafis Latar Belakang</strong> pada jendela cetak browser.
        </p>
      </aside>

      {/* Right Paper Preview */}
      <div className="studio-grid order-1 flex shrink-0 flex-col items-center justify-center overflow-auto p-4 lg:order-2 lg:flex-1 lg:p-6">
        <div className="mb-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-200">{grid.paper.label}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{grid.actualCopies} strip</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {grid.cols} × {grid.rows} maks
          </span>
          {isCustomMode && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-blue-600 dark:text-blue-400">Mode Beda Tiap Strip</span>
            </>
          )}
        </div>

        <div
          className="relative bg-white shadow-xl ring-1 ring-slate-200 dark:ring-slate-700"
          style={{ width: `${sheetW}px`, height: `${sheetH}px` }}
        >
          {Array.from({ length: grid.actualCopies }).map((_, i) => {
            const col = i % grid.cols;
            const row = Math.floor(i / grid.cols);
            const leftPx = (grid.marginX + col * (design.widthMm + grid.gap)) * pxPerMm;
            const topPx = (grid.marginY + row * (design.heightMm + grid.gap)) * pxPerMm;
            const stripW = design.widthMm * pxPerMm;
            const slotDesign = getEffectiveDesign(i);
            const isSlotSelected = isCustomMode && selectedSlot === i;
            return (
              <div
                key={i}
                onClick={() => {
                  if (isCustomMode) {
                    setSelectedSlot(i);
                    activeUploadSlotRef.current = i;
                  }
                }}
                onDoubleClick={() => {
                  if (isCustomMode) {
                    setSelectedSlot(i);
                    activeUploadSlotRef.current = i;
                    slotFileInputRef.current?.click();
                  }
                }}
                title={isCustomMode ? `Strip #${i + 1} · Klik untuk pilih, klik ganda untuk ganti foto` : undefined}
                className={isCustomMode ? 'cursor-pointer' : undefined}
                style={{
                  position: 'absolute',
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  padding: settings.showCutMarks && isMultiPaper ? `${1.2 * pxPerMm}px` : 0,
                  margin: settings.showCutMarks && isMultiPaper ? `-${1.2 * pxPerMm}px` : 0,
                  borderRadius: isCircle ? '50%' : undefined,
                  border:
                    settings.showCutMarks && isMultiPaper
                      ? '1px dashed rgba(100, 116, 139, 0.55)'
                      : 'none',
                  boxShadow: isSlotSelected ? '0 0 0 2px #2563EB' : undefined,
                }}
              >
                <PhotoStripView design={slotDesign} widthPx={stripW} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
