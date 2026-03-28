# RLS Audit

Audit source: [DATABASE_SCHEMA.sql](D:/Railan/apl/POS/DATABASE_SCHEMA.sql)

## Summary

- `products` is the only table in the base schema that currently shows explicit `CREATE POLICY` statements.
- Several app-critical tables enable RLS but do not define visible policies in `DATABASE_SCHEMA.sql`.
- Several join/detail tables used by hooks still have neither `ENABLE ROW LEVEL SECURITY` nor explicit policies in the base schema.

## High-Risk Gaps

| Table | Used by app | RLS enabled | Explicit policy in schema | Note |
| --- | --- | --- | --- | --- |
| `categories` | Yes | Yes | No | Fresh installs rely on missing policy coverage. |
| `customers` | Yes | Yes | No | Customer CRUD is exposed in app hooks. |
| `goods_receipt_notes` | Yes | Yes | No | GRN reads and detail pages depend on it. |
| `purchase_orders` | Yes | Yes | No | PO screens depend on consistent policy behavior. |
| `sales_transactions` | Yes | Yes | No | Sales history and reporting depend on it. |
| `stock_movements` | Yes | Yes | No | Reporting and inventory tracing depend on it. |
| `suppliers` | Yes | Yes | No | Supplier CRUD is exposed in app hooks. |
| `user_profiles` | Yes | Yes | No | Auth/session profile reads depend on it. |
| `product_batches` | Yes | No | No | Critical for FIFO/FEFO and stock availability. |
| `sales_transaction_items` | Yes | No | No | Used in reports and sales detail. |
| `settings` | Yes | No | No | Settings screen reads and updates this table. |
| `stock_opnames` | Yes | No | No | Sprint 6 stock opname depends on it. |
| `user_roles` | Yes | No | No | Role-based routing and permissions depend on it. |

## Recommendation

- Treat this as a deployment audit result, not as completed remediation.
- Before production rollout, add explicit policies for every app-facing table or move all critical writes/reads behind audited RPC endpoints.
- Re-run this audit after schema policy work so the checklist can be marked complete with confidence.
