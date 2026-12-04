export class AppError extends Error {
  readonly code: string;
  readonly details?: string;

  constructor(message: string, code = 'APP_ERROR', details?: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
  }
}

export function normalizeError(err: unknown): string {
  if (err instanceof AppError) {
    return err.message;
  }
  if (typeof err === 'object' && err !== null) {
    const maybeErr = err as { message?: unknown; error_description?: unknown; code?: unknown };
    if (typeof maybeErr.message === 'string' && maybeErr.message.trim()) {
      return mapKnownPostgresError(maybeErr.message, typeof maybeErr.code === 'string' ? maybeErr.code : undefined);
    }
    if (typeof maybeErr.error_description === 'string' && maybeErr.error_description.trim()) {
      return maybeErr.error_description;
    }
  }
  if (typeof err === 'string' && err.trim()) {
    return err;
  }
  return 'An unexpected error occurred. Please try again.';
}

function mapKnownPostgresError(message: string, code?: string): string {
  if (code === '42501' || message.toLowerCase().includes('row-level security')) {
    return 'You do not have permission to perform this action.';
  }
  if (code === '23505') {
    return 'A record with this unique identifier already exists.';
  }
  if (code === '23503') {
    return 'The referenced record could not be found or is no longer available.';
  }
  return message;
}
