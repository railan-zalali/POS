# Deployment Checklist

## Environment

- `NEXT_PUBLIC_SUPABASE_URL` points to the intended Supabase project.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` is set for the same project.
- `NEXT_PUBLIC_APP_URL` matches the final app URL. Use local URL in development and the production URL in Vercel.
- `SUPABASE_SERVICE_ROLE_KEY` is stored only in server-side environments and never exposed in client code.

## Infrastructure

- Run `DATABASE_SCHEMA.sql` on a fresh database before applying every file in `supabase/migrations/`.
- Ensure storage buckets exist: `product-images`, `grn-proofs`, `receipts`, `imports`, `store-assets`.
- Verify atomic RPC availability: `create_purchase_order_atomic`, `update_purchase_order_draft_atomic`, `create_grn_atomic`, `create_sale_atomic`, `create_stock_opname_atomic`.

## Release Checks

- Run `npm run lint`
- Run `npm run build`
- Run `npm run analyze`
- Review `.next/analyze/client.html`, `.next/analyze/nodejs.html`, and `.next/analyze/edge.html`
- Run `npm run audit:lighthouse`
- Review `docs/lighthouse/SUMMARY.md`

## Vercel Steps

- Create or update the Vercel project.
- Set the same environment variables from `.env.example` in the Vercel dashboard.
- Confirm the build command is `npm run build`.
- Treat `vercel --prod` as a manual release step after all checks pass.

## Post-Deploy Smoke Test

- Login and confirm role-based redirect works.
- Complete one POS checkout with cash or transfer proof.
- Create one PO and receive it through GRN.
- Open dashboard, stock opname, settings, and one report export.
- Confirm `manifest.webmanifest`, `robots.txt`, and `sitemap.xml` are reachable.
