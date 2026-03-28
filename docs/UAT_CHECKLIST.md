# UAT Checklist

## Core Modules

- Authentication: login, logout, redirect by role, invalid credential handling.
- POS: product search, cart edits, split payment, transfer proof, draft save/resume, receipt preview.
- Sales history: filter, detail, print, cancellation flow.
- Purchases: draft PO, edit draft, cancel, print, GRN partial receiving, proof upload.
- Inventory: stock movement report, stock opname create/detail/history, FIFO/FEFO trace visibility.
- Reports: dashboard widgets, filter persistence, CSV/XLSX/PDF export, print.
- Settings: store info, document numbering, inventory defaults, tax, display, printer.

## Demo / Staging Data Strategy

- Use [SEED_DATA.sql](D:/Railan/apl/POS/SEED_DATA.sql) only on staging or demo environments.
- Keep production bootstrap limited to schema, migrations, and operational master data.
- Create demo auth users manually in Supabase Auth for staging so UAT can exercise role-based routing without touching production users.

## Sign-Off Criteria

- No blocking regression in Sprint 3 to Sprint 6 flows.
- Every critical module above passes at least one happy-path run in staging.
- Known limitations are documented before production release.
