# Lighthouse Audit

## Current Status

- The repo now provides `npm run audit:lighthouse`.
- Reports are written to `docs/lighthouse/`.
- Current audited routes: `/login`, `/dashboard`, `/pos`, `/reports/sales`, `/stock/opname`, `/settings`.
- Latest local audit summary is saved in `docs/lighthouse/SUMMARY.md`.

## Default Route Set

- `/login`
- `/dashboard`
- `/pos`
- `/reports/sales`
- `/stock/opname`
- `/settings`

## How To Run

```bash
npm run audit:lighthouse
```

To audit authenticated routes, export a valid session cookie first:

```bash
$env:LIGHTHOUSE_COOKIE='sb-access-token=...; sb-refresh-token=...'
npm run audit:lighthouse
```

## Performance Fixes Applied Before Final Audit

- Removed global transitions from every element in [globals.css](D:/Railan/apl/POS/src/app/globals.css) and limited transitions to interactive controls.
- Added production metadata, manifest, robots, and sitemap routes so the app shell stops shipping with minimal metadata defaults.
- Replaced emoji-based hero feature icons in [page.tsx](D:/Railan/apl/POS/src/app/(auth)/login/page.tsx) with inline SVG-friendly Lucide icons to reduce font fallback churn.

## Latest Observations

- Login scored strongest on performance and accessibility in the current local run.
- POS and sales report pages remain the slowest audited routes and should be the first targets for deeper runtime optimization.
- SEO scores stay intentionally lower because this is an internal POS app and the root metadata plus `robots.ts` now disable indexing.
