import { useId, useState } from 'react';
import { Upload, X, FileText } from 'lucide-react';
import { validateUploadFile } from '../../lib/validation';
import { formatFileSize } from '../../lib/format';

interface FileUploadDropzoneProps {
  label: string;
  files: File[];
  onChange: (files: File[]) => void;
  allowedMimeTypes?: string[];
  maxSizeMb?: number;
  maxFiles?: number;
  hint?: string;
}

export function FileUploadDropzone({
  label,
  files,
  onChange,
  allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  maxSizeMb = 5,
  maxFiles = 4,
  hint,
}: FileUploadDropzoneProps) {
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);

  const handleSelect = (fileList: FileList | null) => {
    if (!fileList) return;
    setError(null);

    const incoming = Array.from(fileList);
    if (files.length + incoming.length > maxFiles) {
      setError(`Maximum ${maxFiles} files allowed.`);
      return;
    }

    for (const file of incoming) {
      const validationMsg = validateUploadFile(file, allowedMimeTypes, maxSizeMb);
      if (validationMsg) {
        setError(validationMsg);
        return;
      }
    }

    onChange([...files, ...incoming]);
  };

  return (
    <div className="space-y-2 mb-4">
      <label htmlFor={inputId} className="block text-sm font-semibold">
        {label}
      </label>
      {hint && <p className="text-xs text-[var(--cf-text-muted)]">{hint}</p>}

      <div className="border-2 border-dashed border-[var(--cf-border)] rounded-xl p-4 bg-[var(--cf-surface-muted)]/50">
        <input
          id={inputId}
          type="file"
          multiple={maxFiles > 1}
          accept={allowedMimeTypes.join(',')}
          onChange={(e) => {
            handleSelect(e.target.files);
            e.target.value = '';
          }}
          className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:font-semibold file:bg-[var(--cf-brand)] file:text-[var(--cf-brand-contrast)] cursor-pointer"
        />
        <p className="text-xs text-[var(--cf-text-muted)] mt-2 flex items-center gap-1.5">
          <Upload aria-hidden="true" className="w-3.5 h-3.5" />
          <span>
            Up to {maxFiles} files, max {maxSizeMb} MB each. Image EXIF metadata is stripped before upload.
          </span>
        </p>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-[var(--cf-danger)]">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)] text-sm"
            >
              <span className="flex items-center gap-2 min-w-0">
                <FileText aria-hidden="true" className="w-4 h-4 shrink-0 text-[var(--cf-brand)]" />
                <span className="truncate">{file.name}</span>
                <span className="text-xs text-[var(--cf-text-muted)] shrink-0">
                  ({formatFileSize(file.size)})
                </span>
              </span>
              <button
                type="button"
                onClick={() => onChange(files.filter((_, i) => i !== idx))}
                aria-label={`Remove ${file.name}`}
                className="p-1.5 rounded hover:bg-[var(--cf-surface-muted)]"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
