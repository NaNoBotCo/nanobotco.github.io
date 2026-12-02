# Working in this repository

GitHub is the shared source of truth. Start from a current `main` checkout, use a short-lived branch per task, and hand off through a pull request. Record the scope, verification commands and results, deployment impact, and unresolved decisions in the PR. Continue existing work from its branch or PR. Use GitHub issues or the project handoff for durable follow-up.

Read the closest project instructions before editing:

- [Protected Wholesale Desk](cloudflare-wholesale-desk/AGENTS.md) and [operational handoff](cloudflare-wholesale-desk/HANDOFF.md)
- [Public Wholesale Desk PWA](wholesale-desk/AGENTS.md) and [handoff](wholesale-desk/HANDOFF.md)
- [Pavicaya](pavicaya/AGENTS.md) and [handoff](pavicaya/HANDOFF.md)

This repository and its Pages root are public. Use synthetic fixtures. Keep supplier catalogs and acquisition costs, customer records, private research lists, credentials, operational exports, and backups in owner-controlled private storage. Review the staged file list and diff before any push. Keep work scoped to the relevant directory and avoid incidental edits to sibling sites. Treat a merge to `main` as publication. Protected Wholesale Desk runtime and workflow changes can also trigger Worker deployments.
