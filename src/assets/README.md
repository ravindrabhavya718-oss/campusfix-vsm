# KIET CampusFix — Background Assets Guide

All portal and hero background images live in `src/assets/backgrounds/` and are statically imported via [`src/assets/index.ts`](./index.ts) so Vite hashes and bundles them cleanly.

## Included Files

| Filename | Export Name | Where It Renders | Current Dimensions |
| --- | --- | --- | --- |
| `hero-campus-bg.png` | `heroCampusBg` | Landing page & Hero showcase | 1344 × 756 (16:9 PNG) |
| `student-portal-bg.png` | `studentPortalBg` | Student Overview, Submit Issue, My Tickets | 1344 × 756 (16:9 PNG) |
| `faculty-portal-bg.png` | `facultyPortalBg` | Faculty Analytics & Ticket Triage Console | 1344 × 756 (16:9 PNG) |
| `lost-found-bg.png` | `lostFoundBg` | Public Lost & Found Gallery & Claim Modals | 1344 × 756 (16:9 PNG) |
| `auth-mesh-bg.png` | `authMeshBg` | Role Login Modal, Auth Accent & Settings | 1344 × 756 (16:9 PNG) |

## Recommended Specifications

- **Aspect ratio:** `16:9` widescreen (landscape)
- **Recommended resolution:** `1920 × 1080` (Full HD) or `2560 × 1440` (QHD)
- **Target file size:** Under `~500 KB` per image for production deploys (compress PNGs with `pngquant` / TinyPNG, or export high-quality WebP)
- **Visual guidance:** Keep the center low-contrast and free of embedded text or sharp busy objects so glossy frosted-glass cards and text maintain WCAG contrast on top.

## How to Swap Backgrounds Without Editing Code

1. Prepare your replacement image using the **exact same filename** listed above (for example, overwrite `src/assets/backgrounds/hero-campus-bg.png`).
2. Save it directly into `src/assets/backgrounds/`.
3. Restart `npm run dev` (or run `npm run build`). Vite will automatically pick up and bundle the new asset — no TypeScript or React changes required.

> **Fallback safety:** If any image is missing or fails to load at runtime, the `<GlassBackground />` component automatically falls back to a layered CSS indigo / violet / electric cyan / magenta mesh gradient.

## Optional: Switching to WebP for Smaller Bundles

The currently included files are lossless 24-bit PNGs (~0.9 MB – 1.4 MB each). To optimize them below 500 KB while preserving quality:

- Keep `.png` extensions using a lossy PNG optimizer (`pngquant --quality=70-85 --ext .png --force src/assets/backgrounds/*.png`), **or**
- Convert to `.webp` and update the import paths inside `src/assets/index.ts`.
