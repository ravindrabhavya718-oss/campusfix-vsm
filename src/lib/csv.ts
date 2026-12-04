import { z } from 'zod';

export interface ParsedCsvRow {
  full_name: string;
  email: string;
  institutional_id?: string;
  enrollment_number?: string;
  department_code?: string;
  role: 'student' | 'faculty' | 'campus_staff';
  designation_or_year?: string;
}

const csvUserRowSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  institutional_id: z.string().trim().max(64).optional(),
  enrollment_number: z.string().trim().max(64).optional(),
  department_code: z.string().trim().max(24).optional(),
  role: z.enum(['student', 'faculty', 'campus_staff']),
  designation_or_year: z.string().trim().max(100).optional(),
});

export function parseCsvLines(rawText: string): string[][] {
  const rows: string[][] = [];
  let current: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < rawText.length; i++) {
    const ch = rawText[i];
    const next = rawText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      current.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      current.push(field.trim());
      if (current.some((cell) => cell.length > 0)) rows.push(current);
      current = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      current.push(field.trim());
      if (current.some((cell) => cell.length > 0)) rows.push(current);
      current = [];
      field = '';
    } else {
      field += ch;
    }
  }

  current.push(field.trim());
  if (current.some((cell) => cell.length > 0)) {
    rows.push(current);
  }
  return rows;
}

export function validateUserImportCsv(
  rawText: string,
  defaultRole: 'student' | 'faculty' | 'campus_staff',
): { valid: ParsedCsvRow[]; errors: Array<{ line: number; message: string }> } {
  const table = parseCsvLines(rawText);
  if (table.length < 2) {
    return { valid: [], errors: [{ line: 1, message: 'CSV must include a header row and at least one data row.' }] };
  }

  const headers = (table[0] ?? []).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const valid: ParsedCsvRow[] = [];
  const errors: Array<{ line: number; message: string }> = [];

  for (let i = 1; i < table.length; i++) {
    const cells = table[i] ?? [];
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = cells[idx] ?? '';
    });

    const parsed = csvUserRowSchema.safeParse({
      full_name: record.full_name ?? record.name ?? '',
      email: record.email ?? '',
      institutional_id: record.institutional_id || undefined,
      enrollment_number: record.enrollment_number || undefined,
      department_code: record.department_code || undefined,
      role: (record.role as 'student' | 'faculty' | 'campus_staff' | undefined) || defaultRole,
      designation_or_year: record.designation_or_year || undefined,
    });

    if (!parsed.success) {
      errors.push({
        line: i + 1,
        message: parsed.error.issues.map((iss) => `${iss.path.join('.')}: ${iss.message}`).join('; '),
      });
    } else {
      valid.push(parsed.data);
    }
  }

  return { valid, errors };
}

// Prevent CSV formula injection (=, +, -, @, tab, CR) when exporting spreadsheets
function escapeCsvCell(value: unknown): string {
  const raw =
    value == null
      ? ''
      : typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
        ? String(value)
        : JSON.stringify(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvDownload(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
