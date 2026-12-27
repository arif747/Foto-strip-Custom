import React from 'react';
import { Coffee, FolderOpen, Layers, Printer } from 'lucide-react';
import type { AppView } from '../../features/strip/types/strip';

interface MobileBottomNavProps {
  view: AppView;
  onChangeView: (view: AppView) => void;
}

const MOBILE_TABS: ReadonlyArray<{
  id: AppView;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'editor', label: 'Desain', icon: Layers },
  { id: 'mug', label: 'Mug', icon: Coffee },
  { id: 'print', label: 'Cetak', icon: Printer },
  { id: 'projects', label: 'Proyek', icon: FolderOpen },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  view,
  onChangeView,
}) => {
  return (
    <nav
      aria-label="Navigasi bawah seluler"
      className="no-print pb-safe fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200/80 bg-white/92 backdrop-blur-lg dark:border-slate-800/80 dark:bg-[#121923]/92 lg:hidden"
    >
      <div className="grid h-16 grid-cols-4 items-center px-1">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeView(tab.id)}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl transition-colors active:scale-[0.96] ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <div
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? 'bg-blue-50 dark:bg-blue-950/60' : ''
                }`}
              >
                <Icon className="h-[19px] w-[19px]" />
              </div>
              <span className={`text-[10px] leading-none ${active ? 'font-semibold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
