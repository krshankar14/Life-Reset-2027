import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';

export const ToastBar: React.FC = () => {
  const { toast, dismissToast } = useAppData();
  if (!toast) return null;

  const Icon =
    toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? AlertCircle : Info;
  const iconColor =
    toast.tone === 'success'
      ? 'text-[#16A34A]'
      : toast.tone === 'error'
        ? 'text-[#DC2626]'
        : 'text-[#0D9488]';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50"
    >
      <div className="flex items-center gap-3 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 shadow-lg border border-slate-700/60">
        <Icon className={`w-5 h-5 shrink-0 ${iconColor}`} />
        <p className="text-sm flex-1 leading-snug">{toast.text}</p>
        {toast.undoAction && (
          <button
            type="button"
            onClick={async () => {
              const fn = toast.undoAction;
              dismissToast();
              if (fn) await fn();
            }}
            className="min-h-[36px] px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold text-white whitespace-nowrap shrink-0"
          >
            Undo
          </button>
        )}
        {toast.retryAction && (
          <button
            type="button"
            onClick={async () => {
              const fn = toast.retryAction;
              dismissToast();
              if (fn) await fn();
            }}
            className="min-h-[36px] px-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0D766E] text-xs font-semibold text-white whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        )}
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
