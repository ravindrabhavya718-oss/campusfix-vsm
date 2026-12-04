import { useId, type ReactNode } from 'react';

interface FormFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: (props: {
    id: string;
    'aria-describedby'?: string;
    'aria-invalid'?: 'true';
  }) => ReactNode;
}

export function FormField({ label, required, hint, error, children }: FormFieldProps) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5 mb-4">
      <label htmlFor={inputId} className="text-sm font-semibold">
        {label}
        {required && (
          <span aria-hidden="true" className="text-[var(--cf-danger)] ml-1">
            *
          </span>
        )}
      </label>
      {hint && (
        <span id={hintId} className="text-xs text-[var(--cf-text-muted)]">
          {hint}
        </span>
      )}
      {children({
        id: inputId,
        'aria-describedby': describedBy,
        ...(error ? { 'aria-invalid': 'true' as const } : {}),
      })}
      {error && (
        <span id={errorId} className="text-xs font-medium text-[var(--cf-danger)]">
          {error}
        </span>
      )}
    </div>
  );
}
