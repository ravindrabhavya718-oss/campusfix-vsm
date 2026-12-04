import { describe, expect, it } from 'vitest';
import { complaintSchema, registerSchema, validateUploadFile } from '../lib/validation';
import { sanitizeFilename, sanitizePlainText } from '../lib/sanitize';
import { buildCsvDownload, validateUserImportCsv } from '../lib/csv';

describe('Validation, sanitization, and CSV security', () => {
  it('strips dangerous HTML/script payloads from plain text', () => {
    const dirty = '<script>alert("xss")</script>Broken fan in Room 101';
    expect(sanitizePlainText(dirty)).toBe('Broken fan in Room 101');
  });

  it('sanitizes filenames safely', () => {
    expect(sanitizeFilename('../../etc/passwd?.png')).toBe('.._.._etc_passwd_.png'.replace(/_/g, '-'));
  });

  it('rejects mismatched registration passwords and weak passwords', () => {
    const res = registerSchema.safeParse({
      fullName: 'Test Student',
      email: 'student@example.edu',
      password: 'weak',
      confirmPassword: 'other',
      requestedRole: 'student',
      institutionalId: 'ID-001',
    });
    expect(res.success).toBe(false);
  });

  it('validates complaint schema constraints', () => {
    const valid = complaintSchema.safeParse({
      title: 'Water cooler leakage',
      description: 'Drinking water dispenser near ground floor corridor is leaking continuously.',
      categoryId: '11111111-1111-4111-8111-111111111111',
      priority: 'high',
      isAnonymous: false,
    });
    expect(valid.success).toBe(true);
  });

  it('validates upload file MIME type and size limits', () => {
    const badFile = new File(['hello'], 'payload.exe', { type: 'application/x-msdownload' });
    expect(validateUploadFile(badFile)).toContain('Unsupported file type');

    const goodFile = new File(['img'], 'photo.png', { type: 'image/png' });
    expect(validateUploadFile(goodFile)).toBeNull();
  });

  it('validates CSV bulk imports and neutralizes formula injection on export', () => {
    const csv = [
      'full_name,email,institutional_id,department_code,role',
      'Asha Rao,asha@example.edu,VSM-01,CSE,student',
      'Bad Row,not-an-email,VSM-02,CSE,student',
    ].join('\n');

    const parsed = validateUserImportCsv(csv, 'student');
    expect(parsed.valid).toHaveLength(1);
    expect(parsed.errors).toHaveLength(1);

    const exported = buildCsvDownload(['Title'], [['=cmd|calc']]);
    expect(exported).toContain("'=cmd|calc");
  });
});
