# Testing Report — KIET CampusFix

## Automated Application Checks

Run all application checks together with:

```bash
npm run check:all
```

| Check | Tool | Coverage |
| --- | --- | --- |
| Type checking | TypeScript (`tsc -b --noEmit`) | Strict application and Supabase client types |
| Linting | ESLint | React Hooks rules and project lint configuration |
| Unit tests | Vitest (`src/test/*.test.ts`) | SLA calculations, Lost & Found matching, CSV escaping, and Supabase profile adapters |
| Production build | Vite | Bundles the application and all five background assets |

## Database Migration Tests

[`supabase/tests/database.test.sql`](supabase/tests/database.test.sql) contains pgTAP checks for the KIET schema, enums, RLS coverage, client write restrictions, a comment-visibility policy, and both Storage buckets. It installs pgTAP in its transaction and includes the `extensions` schema in its search path, so it can also be run directly in the Supabase SQL Editor after the migration.

To run them locally, start the Supabase stack and run `supabase test db`. This requires Docker and the Supabase CLI. The migration and SQL tests have **not** been applied to or executed against a hosted Supabase project as part of this source-only change.

## Manual UX Checklist

- Dark Glass default and Light Glass toggle
- Demo role switching, Supabase Student sign-in/sign-up, and anonymous Guest sign-in
- `Cmd+K` / `Ctrl+K` command palette keyboard navigation
- Student issue submission with photo preview and anonymous toggle
- Faculty analytics, ticket triage, internal notes, and bulk CSV export
- Lost & Found browsing, matching, claim verification, and approval workflow
- Responsive mobile navigation and triage views
