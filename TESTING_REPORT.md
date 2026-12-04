# Testing & Quality Assurance Report — CampusFix

## Automated Test Suite (`npm run test`)

| Test File | Scope Covered |
| --- | --- |
| `src/test/rbac.test.ts` | 5-role permission boundaries (`student`, `faculty`, `campus_staff`, `department_admin`, `super_admin`), primary role resolution, and complaint status transition authorization |
| `src/test/validation-and-security.test.ts` | Zod form validation (`registerSchema`, `complaintSchema`), `DOMPurify` XSS stripping, filename sanitization, MIME/size upload checks, CSV import validation, and CSV formula-injection neutralization |
| `src/test/ui-accessibility.test.tsx` | Native `<dialog>` modal semantics, semantic `ResponsiveTable` (`<caption>`, `<th scope>`), `FormField` `aria-describedby`/`aria-invalid` linkage, and `LoginPage` autocomplete attributes |
| `src/test/migrations-integrity.test.ts` | Verifies RLS is enabled across all 26 PostgreSQL tables, anonymous reporter `NULL` constraint `chk_anonymous_no_reporter`, and absence of legacy/fabricated institutional strings |

## Verification Pipeline

Execute all checks together:

```bash
npm run check:all
```

This runs:
1. `tsc -b --noEmit` (TypeScript strict mode — 0 errors)
2. `eslint .` (TypeScript + React Hooks lint rules — 0 errors, 2 fast-refresh warnings)
3. `vitest run` (4 test files, 16/16 tests passed)
4. `vite build` (Production bundle + PWA `manifest.webmanifest` and `sw.js` generated)
