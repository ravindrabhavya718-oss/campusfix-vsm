import { createContext, useCallback, useContext, useId, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  notify: (title: string, variant?: ToastVariant, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const baseId = useId();

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (title: string, variant: ToastVariant = 'info', description?: string) => {
      const id = `${baseId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, variant, description }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 6000);
    },
    [baseId, dismiss],
  );

  const politeToasts = toasts.filter((t) => t.variant !== 'error');
  const errorToasts = toasts.filter((t) => t.variant === 'error');

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="fixed inset-block-end-4 inset-inline-end-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
        <div aria-live="polite" aria-atomic="true" className="flex flex-col gap-2">
          {politeToasts.map((toast) => (
            <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </div>
        <div role="alert" aria-live="assertive" aria-atomic="true" className="flex flex-col gap-2">
          {errorToasts.map((toast) => (
            <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const Icon =
    toast.variant === 'success' ? CheckCircle2 : toast.variant === 'error' ? AlertCircle : Info;
  const borderClass =
    toast.variant === 'success'
      ? 'border-emerald-600/40'
      : toast.variant === 'error'
        ? 'border-red-600/50'
        : 'border-sky-600/40';

  return (
    <div
      className={`pointer-events-auto cf-card p-3.5 shadow-lg border-2 ${borderClass} flex items-start gap-3`}
    >
      <Icon
        aria-hidden="true"
        className={`w-5 h-5 shrink-0 mt-0.5 ${
          toast.variant === 'success'
            ? 'text-emerald-600 dark:text-emerald-400'
            : toast.variant === 'error'
              ? 'text-red-600 dark:text-red-400'
              : 'text-sky-600 dark:text-sky-400'
        }`}
      />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm">{toast.title}</p>
        {toast.description && <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">{toast.description}</p>}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="p-1 rounded hover:bg-[var(--cf-surface-muted)] shrink-0"
      >
        <X aria-hidden="true" className="w-4 h-4" />
      </button>
    </div>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
