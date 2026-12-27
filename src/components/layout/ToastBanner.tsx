import React from 'react';
import { AlertCircle, CheckCircle2, Info, WifiOff } from 'lucide-react';
import type { ToastMessage } from '../../features/strip/types/strip';

interface ToastBannerProps {
  toast: ToastMessage | null;
  isOnline: boolean;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ toast, isOnline }) => {
  return (
    <>
      {!isOnline && (
        <div className="no-print fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg lg:bottom-5">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Mode Offline · Data tersimpan di perangkat</span>
        </div>
      )}

      {toast && (
        <div
          key={toast.id}
          role="status"
          className={`no-print fixed right-4 bottom-20 left-4 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-lg backdrop-blur-md sm:left-auto sm:max-w-sm lg:bottom-5 ${
            toast.tone === 'success'
              ? 'border-emerald-200/90 bg-emerald-50/95 text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/90 dark:text-emerald-200'
              : toast.tone === 'error'
              ? 'border-rose-200/90 bg-rose-50/95 text-rose-800 dark:border-rose-800/80 dark:bg-rose-950/90 dark:text-rose-200'
              : 'border-slate-200/90 bg-white/95 text-slate-800 dark:border-slate-700/80 dark:bg-slate-900/95 dark:text-slate-100'
          }`}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : toast.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <Info className="h-4 w-4 shrink-0" />
          )}
          <span className="truncate">{toast.text}</span>
        </div>
      )}
    </>
  );
};
