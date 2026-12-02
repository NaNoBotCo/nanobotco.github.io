# Public Wholesale Desk PWA handoff

Audit baseline December 2, 2026, main `4592340`. [GitHub Pages](https://nanobotco.github.io/wholesale-desk/) returned HTTP 200 and matched the tracked shell byte for byte. The repository Pages source is main at the root. The monorepo had no open PRs or issues at audit time.

The self-contained HTML prices goods, manages seller and buyer settings, makes quotes, proformas and invoices, prints to PDF, and imports/exports JSON. The manifest and narrowly scoped service worker support installation and offline shell use. Workspace data stays in plaintext localStorage on the shared Pages origin. There is no server, access control, sync, or automatic backup. Use synthetic demo data only and route real operations to the protected edition.

The initial shell was committed in `e0dead3`; the latest path change `2bed469` clarifies the language switch. The README records ChatGPT delivery of the separate 157-SKU private catalog. Reviewed path history did not identify which agent implemented the public shell or language change.

The service worker passed Node syntax checking. A clean Chromium session on localhost installed the shell and reloaded it offline. There is no checked-in app test suite or dedicated deployment workflow. For changes, smoke-test the Pages subpath, service worker upgrade and offline load, then EN/Thai UI, imports, pricing, PDF and backup round-trip with fictional records. Prioritize maintenance of the demo label and keep the README and UI aligned on synthetic-only use.

No runtime credentials, package install, or MacBook are required. If the operator needs to rescue old local records, export them once from the original browser and profile to private storage, then validate compatibility before any protected import. Do not put the export in Git.
