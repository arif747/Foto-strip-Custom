import React from 'react';
import { Download, Printer } from 'lucide-react';
import type { PrintPaperMode, PrintSettings, StripDesign } from '../types/strip';
import { computePrintGrid } from '../utils/exportCanvas';
import { PhotoStripView } from './PhotoStripView';

interface PrintLayoutViewProps {
  design: StripDesign;
  settings: PrintSettings;
  isExporting: boolean;
  onChange: (patch: Partial<PrintSettings>) => void;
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
  settings,
  isExporting,
  onChange,
  onPrint,
  onExportSheet,
}) => {
  const grid = computePrintGrid(design, settings);
  const previewMaxH = 540;
  const previewMaxW = 680;
  const pxPerMm = Math.min(previewMaxW / grid.paper.widthMm, previewMaxH / grid.paper.heightMm);
  const sheetW = grid.paper.widthMm * pxPerMm;
  const sheetH = grid.paper.heightMm * pxPerMm;

  return (
    <div className="no-print flex flex-1 min-h-0 flex-col lg:flex-row">
      {/* Left Print Config */}
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#161D27] lg:h-full lg:w-[336px] lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Tata Letak Cetak</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Atur ukuran kertas printer Windows. Cetak langsung ukuran strip atau susun banyak salinan di kertas 4R/A4.
          </p>
        </div>

        <div className="mt-5 space-y-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Ukuran Kertas</span>
          <div className="space-y-2">
            {PAPER_MODES.map((m) => {
              const active = settings.paper === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChange({ paper: m.id })}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 text-blue-900 dark:border-blue-500 dark:bg-blue-950/35 dark:text-blue-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-semibold">{m.label}</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-75">
                    {m.id === 'single' ? `${design.widthMm} × ${design.heightMm} mm` : m.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {settings.paper !== 'single' && (
          <div className="mt-5 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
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

        <div className="mt-6 space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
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
      <div className="studio-grid flex flex-1 flex-col items-center justify-center overflow-auto p-6 lg:p-10">
        <div className="mb-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-200">{grid.paper.label}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{grid.actualCopies} strip</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {grid.cols} × {grid.rows} maks
          </span>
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
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  padding: settings.showCutMarks && settings.paper !== 'single' ? `${1.2 * pxPerMm}px` : 0,
                  margin: settings.showCutMarks && settings.paper !== 'single' ? `-${1.2 * pxPerMm}px` : 0,
                  borderRadius: (design.shape ?? 'rect') === 'circle' ? '50%' : undefined,
                  border:
                    settings.showCutMarks && settings.paper !== 'single'
                      ? '1px dashed rgba(100, 116, 139, 0.55)'
                      : 'none',
                }}
              >
                <PhotoStripView design={design} widthPx={stripW} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
