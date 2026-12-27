import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Moon,
  RotateCw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { PHOTO_FILTER_OPTIONS, formatStripDimension } from '../constants/presets';
import type { PhotoSlot, StickerItem, StripDesign } from '../types/strip';
import { PWAInstallButton } from '../../../shared/components/PWAInstallButton';

interface RightInspectorPanelProps {
  design: StripDesign;
  selectedPhotoIndex: number | null;
  selectedSticker: StickerItem | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onUpdatePhoto: (index: number, patch: Partial<PhotoSlot>) => void;
  onResetPhotoAdjust: (index: number) => void;
  onReplacePhoto: (index: number) => void;
  onClearPhoto: (index: number) => void;
  onUpdateSticker: (id: string, patch: Partial<StickerItem>) => void;
  onDuplicateSticker: (id: string) => void;
  onReorderSticker: (id: string, direction: 'up' | 'down') => void;
  onDeleteSticker: (id: string) => void;
  onRenameDesign: (name: string) => void;
  onInstalled?: () => void;
}

export const RightInspectorPanel: React.FC<RightInspectorPanelProps> = ({
  design,
  selectedPhotoIndex,
  selectedSticker,
  darkMode,
  onToggleDarkMode,
  onUpdatePhoto,
  onResetPhotoAdjust,
  onReplacePhoto,
  onClearPhoto,
  onUpdateSticker,
  onDuplicateSticker,
  onReorderSticker,
  onDeleteSticker,
  onRenameDesign,
  onInstalled,
}) => {
  const selectedPhoto =
    selectedPhotoIndex !== null ? design.photos[selectedPhotoIndex] : null;

  return (
    <aside className="no-print hidden shrink-0 flex-col border-l border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#121923] xl:order-3 xl:flex xl:h-full xl:w-[236px]">
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2 dark:border-slate-800">
        <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100">
          {selectedSticker
            ? 'Inspektor Stiker'
            : selectedPhoto
            ? `Inspektor Foto ${(selectedPhotoIndex ?? 0) + 1}`
            : 'Properti Desain'}
        </span>
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label="Ubah tema gelap atau terang"
          title={darkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>
      </div>

      <div className="flex-1 space-y-3.5 overflow-y-auto p-3">
        {/* Selected Sticker Controls */}
        {selectedSticker ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-white text-xl dark:bg-slate-800">
                {selectedSticker.kind === 'emoji' ? (
                  selectedSticker.src
                ) : (
                  <img
                    src={selectedSticker.src}
                    alt="Preview stiker"
                    className="h-8 w-8 object-contain"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {selectedSticker.kind === 'emoji' ? 'Stiker Emoji' : 'Stiker Gambar'}
                </div>
                <div className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  X {Math.round(selectedSticker.left)}% · Y {Math.round(selectedSticker.top)}%
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block">
                <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                  <span>Ukuran</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {Math.round(selectedSticker.sizePct)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={70}
                  step={1}
                  value={selectedSticker.sizePct}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, { sizePct: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                  <span>Rotasi</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {selectedSticker.rotation}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={selectedSticker.rotation}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, { rotation: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                  <span>Transparansi</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {Math.round(selectedSticker.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={selectedSticker.opacity}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, { opacity: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onReorderSticker(selectedSticker.id, 'up')}
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ArrowUp className="h-3 w-3" />
                Maju
              </button>
              <button
                type="button"
                onClick={() => onReorderSticker(selectedSticker.id, 'down')}
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ArrowDown className="h-3 w-3" />
                Mundur
              </button>
              <button
                type="button"
                onClick={() => onDuplicateSticker(selectedSticker.id)}
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Copy className="h-3 w-3" />
                Duplikat
              </button>
              <button
                type="button"
                onClick={() => onDeleteSticker(selectedSticker.id)}
                className="flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
              >
                <Trash2 className="h-3 w-3" />
                Hapus
              </button>
            </div>
          </div>
        ) : selectedPhoto && selectedPhotoIndex !== null ? (
          <div className="space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onReplacePhoto(selectedPhotoIndex)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
              >
                <Upload className="h-3.5 w-3.5" />
                {selectedPhoto.src ? 'Ganti Foto' : 'Upload Foto'}
              </button>
              {selectedPhoto.src && (
                <button
                  type="button"
                  onClick={() => onClearPhoto(selectedPhotoIndex)}
                  aria-label="Hapus foto"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-rose-600 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {selectedPhoto.src ? (
              <>
                <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <label className="block">
                    <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                      <span>Zoom Foto</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {Math.round(selectedPhoto.zoom * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={2.5}
                      step={0.05}
                      value={selectedPhoto.zoom}
                      onChange={(e) =>
                        onUpdatePhoto(selectedPhotoIndex, { zoom: Number(e.target.value) })
                      }
                      className="mt-1.5 w-full"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                      <span>Geser Horizontal</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {selectedPhoto.offsetX}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={selectedPhoto.offsetX}
                      onChange={(e) =>
                        onUpdatePhoto(selectedPhotoIndex, { offsetX: Number(e.target.value) })
                      }
                      className="mt-1.5 w-full"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                      <span>Geser Vertikal</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {selectedPhoto.offsetY}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      value={selectedPhoto.offsetY}
                      onChange={(e) =>
                        onUpdatePhoto(selectedPhotoIndex, { offsetY: Number(e.target.value) })
                      }
                      className="mt-1.5 w-full"
                    />
                  </label>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-700 dark:text-slate-300">Rotasi</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePhoto(selectedPhotoIndex, {
                          rotation: (selectedPhoto.rotation + 90) % 360,
                        })
                      }
                      className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <RotateCw className="h-3 w-3" />
                      <span className="font-mono tabular-nums">{selectedPhoto.rotation}°</span>
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Filter Warna
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {PHOTO_FILTER_OPTIONS.map((f) => {
                      const active = selectedPhoto.filter === f.value;
                      return (
                        <button
                          key={f.value}
                          type="button"
                          onClick={() => onUpdatePhoto(selectedPhotoIndex, { filter: f.value })}
                          className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onResetPhotoAdjust(selectedPhotoIndex)}
                  className="w-full rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Atur Ulang Posisi &amp; Filter
                </button>
              </>
            ) : (
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Upload foto terlebih dahulu untuk mengatur zoom, geser posisi, rotasi, dan filter warna.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nama Proyek
              </span>
              <input
                type="text"
                maxLength={50}
                value={design.name}
                onChange={(e) => onRenameDesign(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>

            <div className="space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Ukuran Cetak</span>
                <span className="font-mono font-medium tabular-nums text-slate-800 dark:text-slate-100">
                  {formatStripDimension(design.widthMm, design.heightMm, design.shape ?? 'rect')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Foto Terpasang</span>
                <span className="font-mono font-medium tabular-nums text-slate-800 dark:text-slate-100">
                  {design.photos.slice(0, design.photoCount ?? 3).filter((p) => p.src).length} / {design.photoCount ?? 3}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Stiker Tambahan</span>
                <span className="font-mono font-medium tabular-nums text-slate-800 dark:text-slate-100">
                  {design.stickers.length}
                </span>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pintasan Keyboard Windows
              </div>
              <div className="mt-2 space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex justify-between">
                  <span>Simpan Proyek</span>
                  <kbd className="font-mono text-slate-700 dark:text-slate-200">Ctrl + S</kbd>
                </div>
                <div className="flex justify-between">
                  <span>Cetak Strip</span>
                  <kbd className="font-mono text-slate-700 dark:text-slate-200">Ctrl + P</kbd>
                </div>
                <div className="flex justify-between">
                  <span>Undo / Redo</span>
                  <kbd className="font-mono text-slate-700 dark:text-slate-200">Ctrl + Z / Y</kbd>
                </div>
                <div className="flex justify-between">
                  <span>Geser Stiker</span>
                  <kbd className="font-mono text-slate-700 dark:text-slate-200">Tombol Panah</kbd>
                </div>
                <div className="flex justify-between">
                  <span>Hapus Stiker</span>
                  <kbd className="font-mono text-slate-700 dark:text-slate-200">Delete</kbd>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Windows Install Footer */}
      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <PWAInstallButton onInstalled={onInstalled} />
      </div>
    </aside>
  );
};
