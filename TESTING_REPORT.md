# Testing Report — KIET CampusFix

## Automated Checks

Run all checks together with:

```bash
npm run check:all
```

| Check | Tool | Coverage |
| --- | --- | --- |
| Type checking | TypeScript (`tsc -b --noEmit`) | Strict mode, `noUncheckedIndexedAccess`, unused locals/params |
| Linting | ESLint (`recommendedTypeChecked`) | React Hooks rules, React Refresh, async promise safety |
| Unit tests | Vitest (`src/test/*.test.ts`) | SLA calculations, priority windows, Lost & Found match scorer, CSV escaping |
| Production build | Vite (`vite build`) | Bundles TSX, Tailwind CSS, and all 5 hashed `src/assets/backgrounds/*.png` assets |

## Manual UX Checklist

- Dark Glass default & Light Glass toggle with zero flash on reload
- Split-screen login across Student, Faculty, and Guest roles
- `Cmd+K` / `Ctrl+K` command palette keyboard navigation
- Student issue submission with photo preview & anonymous toggle
- Faculty analytics charts, triage table/board switching, internal notes, bulk CSV export
- Lost & Found tabs, smart matches, claim verification, and approval workflow
- Responsive mobile drawer and stacked triage table cards below 700px container width
