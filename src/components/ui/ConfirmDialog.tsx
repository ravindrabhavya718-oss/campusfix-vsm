import { ModalDialog } from './ModalDialog';

interface ConfirmDialogProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
}

export function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
}: ConfirmDialogProps) {
  return (
    <ModalDialog open={open} onClose={onCancel} title={title} closeOnBackdropClick={!busy}>
      <p className="text-sm text-[var(--cf-text-muted)] mb-5">{description}</p>
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" autoFocus onClick={onCancel} disabled={busy} className="cf-btn cf-btn-secondary">
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`cf-btn ${destructive ? 'cf-btn-danger' : 'cf-btn-primary'}`}
        >
          {busy ? 'Working...' : confirmLabel}
        </button>
      </div>
    </ModalDialog>
  );
}
