import { X } from 'lucide-react';
import React, { useEffect, useId, useRef } from 'react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'default' | 'wide' | 'drawer';
  children: React.ReactNode;
  footer?: React.ReactNode;
  hideHeader?: boolean;
  ariaLabel?: string;
}

export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  size = 'default',
  children,
  footer,
  hideHeader = false,
  ariaLabel,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  // Sync React open prop with native dialog.showModal() / dialog.close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Listen for native close event (Esc, back gesture, or programmatic close)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  // Pointer-based light-dismiss fallback when closedby is unavailable (e.g., Safari)
  const isOutside = (event: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  const sizeClass =
    size === 'drawer' ? 'dialog-drawer' : size === 'wide' ? 'dialog-wide' : '';

  const dialogProps: Record<string, unknown> = {
    closedby: 'any',
  };

  return (
    <dialog
      ref={dialogRef}
      {...dialogProps}
      aria-labelledby={hideHeader ? undefined : titleId}
      aria-label={hideHeader ? ariaLabel ?? title : undefined}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutside(e) && dialogRef.current?.open) {
          dialogRef.current.close();
        }
        pressedOutsideRef.current = false;
      }}
      className={`${sizeClass} overflow-visible outline-none ${
        size === 'drawer' ? 'h-full' : 'm-auto w-full p-2 sm:p-4'
      }`}
    >
      {open && (
        <div
          className={`glass-panel-strong glass-edge flex flex-col overflow-hidden text-[var(--text-primary)] ${
            size === 'drawer'
              ? 'h-full rounded-none border-y-0 border-r-0 sm:rounded-l-3xl'
              : 'max-h-[86dvh] rounded-3xl'
          }`}
        >
          {!hideHeader && (
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--glass-border)] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h1
                  id={titleId}
                  className="truncate text-lg font-bold tracking-tight text-[var(--text-primary)]"
                >
                  {title}
                </h1>
                {subtitle && (
                  <p className="mt-0.5 text-sm text-[var(--text-muted)]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close dialog"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-secondary)] transition hover:border-[var(--glass-border-strong)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

          {footer && (
            <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[var(--glass-border)] px-5 py-3.5 sm:px-6">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
