# Protected Wholesale Desk

Read [README.md](README.md), [SETUP_CI.md](SETUP_CI.md), and [HANDOFF.md](HANDOFF.md). This is the edition for operations after acceptance. The sibling PWA is a public demo.

- Keep the browser shell public-safe. Use synthetic catalogs, buyers, payments, invoices and backups in development. Never commit, log, paste, or publish operational data or credentials. Keep confidential artifacts outside the checkout.
- Preserve Worker-first routing, signed Access token checks and exact operator authorization on every route. Preserve separate D1 databases and Access applications for the two desks. Test missing configuration and denied requests as well as approved access.
- Preserve optimistic revision conflict handling, audit writes, issued document history and per-kind numbering. Put schema changes in new migrations and verify against disposable D1 before any remote migration.
- From this directory, run `node --check src/worker.js` and `node --test tests/*.test.mjs` on Node 22 or newer. The repository workflow includes additional shell-isolation checks.
- Use a branch and PR. For production changes, record the target desk, migration order, compatibility and rollback in the PR. Obtain operator authorization for live imports, migrations and customer-facing acceptance.
