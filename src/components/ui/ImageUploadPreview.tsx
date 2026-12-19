import { ImagePlus, Trash2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';

interface ImageUploadPreviewProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  label?: string;
  helperText?: string;
}

export function ImageUploadPreview({
  value,
  onChange,
  label = 'Attach Photo (optional)',
  helperText = 'PNG, JPG, or WebP up to 2 MB. Saved to this browser or secure project storage.',
}: ImageUploadPreviewProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Use a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be 2 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        {label}
      </label>

      {value ? (
        <div className="group relative overflow-hidden rounded-2xl border border-[var(--glass-border-strong)] bg-black/20">
          <img
            src={value}
            alt="Uploaded preview"
            className="h-44 w-full object-cover"
          />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-rose-200 backdrop-blur-md transition hover:bg-rose-500/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files[0]);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          aria-label={label}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-7 text-center transition ${
            dragging
              ? 'border-cyan-400 bg-cyan-500/10'
              : 'border-[var(--glass-border-strong)] bg-[var(--glass-bg-subtle)] hover:border-cyan-400/60 hover:bg-cyan-500/5'
          }`}
        >
          <span className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--glass-border)] bg-white/5 text-[var(--accent-cyan)]">
            <ImagePlus className="h-5 w-5" />
          </span>
          <p className="text-sm font-medium text-[var(--text-primary)]">
            Drop an image here or <span className="text-[var(--accent-cyan)]">browse</span>
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{helperText}</p>
        </div>
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {error && <p className="text-xs font-medium text-rose-400">{error}</p>}
    </div>
  );
}
