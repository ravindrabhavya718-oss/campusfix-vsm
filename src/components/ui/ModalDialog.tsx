import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  closeOnBackdropClick?: boolean;
}

export function ModalDialog({
  open,
  onClose,
  title,
  children,
  closeOnBackdropClick = true,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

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

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: closeOnBackdropClick ? 'any' : 'closerequest' } as Record<string, string>)}
      onPointerDown={(e) => {
        if (!closeOnBackdropClick || !dialogRef.current) return;
        pressedOutsideRef.current = isOutside(e, dialogRef.current);
      }}
      onPointerUp={(e) => {
        if (!closeOnBackdropClick || !dialogRef.current) return;
        if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutsideRef.current && isOutside(e, dialogRef.current)) {
          dialogRef.current.close();
        }
        pressedOutsideRef.current = false;
      }}
      className="w-full"
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[var(--cf-border)]">
        <h1 id={titleId} className="text-lg font-bold leading-snug">
          {title}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
          className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-lg hover:bg-[var(--cf-surface-muted)]"
        >
          <X aria-hidden="true" className="w-5 h-5" />
        </button>
      </div>
      <div className="p-5 overflow-y-auto max-h-[75dvh]">{children}</div>
    </dialog>
  );
}
