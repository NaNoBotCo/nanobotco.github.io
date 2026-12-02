# Protected Wholesale Desk handoff

Audit baseline December 2, 2026. Repository main `4592340`, last protected source change `d9d639e`.

## Implementation and verified deployment

The Worker authenticates Cloudflare Access JWTs and exact operator emails. It serves the shell and API with Worker-first asset routing, stores shared workspace state and audit events in D1, locks issued document details, and rejects stale revision writes. UI features include pricing and margin overrides, non-destructive import, quotes, proformas, invoices, receipts, shipping, buyer follow-ups, and THB PromptPay QR. Numbers use optional seller code, kind, year, and sequence.

`wrangler.toml` defines `wholesale-desk-ops`. `wrangler.jay.toml` defines `wholesale-desk-jay`. Each has a separate D1 binding. Both disable preview URLs and enable workers.dev. The [latest audited Actions run](https://github.com/NaNoBotCo/nanobotco.github.io/actions/runs/45158819857) successfully executed both deploy steps at `8012a23`, which includes the latest protected source change. The audit had no authenticated Cloudflare session, so it could not verify live Access policies, operator sign-in, migration state, D1 writes or backups.

GitHub Pages also serves the public shell directly from the monorepo at `/cloudflare-wholesale-desk/public/`. That path bypasses Worker routing for static source and has no D1 workspace. The public copy matched the tracked shell byte for byte. Keep assets public-safe and give operators only the confirmed Access-protected Worker URL.

## Prior work

Existing material references a private catalog prepared and delivered through ChatGPT. Commit records explicitly credit Claude for shipping, receipts and buyer follow-up (`b28a782`), the separate Jay desk (`6cf4c16`), PromptPay (`7613f2b`, `25b8882`), Thai fonts (`0624e9d`), and numbering (`d9d639e`). Other recorded work includes D1 audit-trigger save handling and regression coverage (`84c7fea`, `912cc3c`), without attributable agent credit in those commits. Private chat artifacts and their current locations were outside the audit.

## Verification and release

- Node syntax and 23 repository tests passed in cloud. Coverage includes JWT checks, D1 conflicts and mocked audit-trigger writes, numbering, margins, catalog merge, PromptPay, receipts, shipping and customer timelines. A real D1 integration run and signed-in browser acceptance remain open.
- `migrations/0001_initial.sql` is the schema baseline. Validate each binding and applied migration list privately before any migration. A successful Worker deploy does not verify the schema.
- The Actions workflow validates protected-source changes and deploys both desk configurations from main when a deploy token is available. Pull requests validate without deploying. Review both desk targets before merging runtime or workflow changes.

## Operational acceptance, in order

1. Confirm the canonical protected URLs, owner, exact approved operator list, and the configuration of each Access app and D1 binding. In fresh sessions, verify denied users cannot reach the API or Worker assets, and each approved operator reaches only the intended desk.
2. With authorization, run the [setup acceptance flow](SETUP_CI.md) with synthetic records in a disposable environment first. Verify green D1 save, reload, second-device visibility, stale-write rejection, issued numbering, partial payment, receipt, and Thai print/PromptPay. Validate current revision and existing data before changing an established desk.
3. Establish encrypted private backup storage and responsible operators. Test restore into an isolated desk and document retention and recovery. Git history and D1 audit events do not serve as operational backups.
4. Privately import the approved supplier catalog only if the intended desk requires it. Verify the totals and save status before issuing real documents. Shared full-access operators, conflict reconciliation, no automatic offsite backup, and accountant review remain operational constraints. Add role separation if operators should see different data.

## Cloud dependencies and owner-controlled inputs

Cloud development uses GitHub, Node 22 or newer, Wrangler, and disposable D1. Production deployment uses a scoped `CLOUDFLARE_API_TOKEN` in GitHub Actions and the existing account and separate D1 bindings. Each Worker needs `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, and `AUTHORIZED_EMAILS` set privately. Keep any `TEAM_NAMES` or `SELLER_CODE` configuration in the appropriate desk. Verify the Jay config's dashboard values are stored as Worker secrets as documented in its TOML.

No MacBook is needed for source, Node tests or cloud deployment. If the only copy of the supplier import or a required legacy backup is on the MacBook or in prior chat, recover it once into approved private storage and have the operator import it directly through the protected UI. Keep it outside all public branches, issues, PRs and CI artifacts.
