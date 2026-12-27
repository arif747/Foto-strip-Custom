import React from 'react';
import { Printer } from 'lucide-react';
import type { AppView } from '../../features/strip/types/strip';

interface AppHeaderProps {
  view: AppView;
  isExporting: boolean;
  onChangeView: (view: AppView) => void;
  onPrint: () => void;
}

const NAV_ITEMS: ReadonlyArray<{ id: AppView; label: string }> = [
  { id: 'editor', label: 'Desain' },
  { id: 'mug', label: 'Custom Mug' },
  { id: 'print', label: 'Tata Cetak' },
  { id: 'projects', label: 'Proyek' },
];

export const AppHeader: React.FC<AppHeaderProps> = ({
  view,
  isExporting,
  onChangeView,
  onPrint,
}) => {
  return (
    <header className="no-print pt-safe sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#121923]/85 lg:h-12 lg:gap-6 lg:px-5">
      {/* Zone 1: Single-line Brand Title */}
      <button
        type="button"
        onClick={() => onChangeView('editor')}
        className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
      >
        Custom Foto Strip
      </button>

      {/* Zone 2: Clean Text Nav Links (desktop; mobile uses bottom thumb bar) */}
      <nav
        className="hidden items-center gap-6 text-[13px] font-medium lg:flex"
        aria-label="Navigasi utama"
      >
        {NAV_ITEMS.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'font-semibold text-blue-600 dark:text-blue-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
              {active && (
                <span className="absolute right-0 -bottom-[11px] left-0 h-[2px] rounded-full bg-blue-600 dark:bg-blue-400" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 Primary Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          disabled={isExporting}
          onClick={onPrint}
          className="flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 whitespace-nowrap shrink-0 lg:min-h-[32px]"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>{view === 'mug' ? 'Cetak Mug' : 'Cetak Strip'}</span>
        </button>
      </div>
    </header>
  );
};
