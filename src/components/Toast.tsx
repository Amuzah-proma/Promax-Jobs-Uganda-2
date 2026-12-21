import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  type: ToastType;
  text: string;
}

export function Toast({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  if (!toast) return null;

  const styles =
    toast.type === 'success'
      ? 'bg-[#0a2240] text-white border-emerald-500/40'
      : toast.type === 'error'
      ? 'bg-red-700 text-white border-red-400/40'
      : 'bg-[#11325c] text-white border-blue-400/40';

  const Icon =
    toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-4 left-4 sm:left-auto sm:max-w-md z-50 transition-transform duration-200"
    >
      <div className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-lg ${styles}`}>
        <Icon className="w-5 h-5 shrink-0 mt-0.5" />
        <p className="text-sm leading-snug flex-1">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-white/75 hover:text-white cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
