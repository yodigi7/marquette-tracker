# Scope decisions

The rules that keep this project small — including what it has deliberately ruled out. Read before adding
a feature, a dependency, or a data path.

Three decisions are hard enough that the code alone misleads about them. Those carry their reasoning in
[`adr/`](./adr/).

## Data and storage

- **Local storage only.** Everything lives in IndexedDB in the browser. No cloud sync, no backend, no
  encryption. The schema stays sync-ready (UUID keys, version flags) for a later layer.
- **Versioned JSON backup and restore are in scope** for local data protection, and the storage schema
  must stay migration-ready.
- **CSV is a separate, low-priority, read-only export** for spreadsheets. It is not a backup and cannot be
  imported. See [ADR-0006](adr/0006-json-backup-and-csv-are-separate-formats.md).
- **No generated document files.** The app never writes a PDF, PNG, or similar. Both printables are handed
  to the browser's own print action. See [ADR-0005](adr/0005-no-generated-document-files.md).

## Monitoring

- **Monitor readings are entered by hand.** No device integration and no import path.
- **The algorithm is on by default**, with a user-facing toggle that puts the app in logging-only mode.
- **Normal cycling protocol only.** No postpartum, non-cycling, or transitioning rules.
- **Current Marquette Institute protocols** (Fehring et al.). The rules live in
  [`src/core/engine/AGENTS.md`](../src/core/engine/AGENTS.md), not here.

## Scope

- **Personal use** — mine and my partner's. Opening it up to other users is not MVP scope.
- **Reminders are deferred until we adopt a backend.** Nothing is scheduled or pushed today. A daily
  logging reminder is wanted and will follow a server. See
  [ADR-0008](adr/0008-reminders-wait-for-a-backend.md).
- **No Python backend in MVP**, deferred entirely. The engine stays pure TS so the logic can be ported
  later for parity. See [ADR-0007](adr/0007-pure-engine-for-a-later-python-port.md).
- **The post-Peak interval is a fixed protocol constant**, not a preference. There is no setting for it
  and no stored value can move it.
- **Day 1 is the first day of menses.** Not a decision to revisit; a definition, recorded in
  [`GLOSSARY.md`](../GLOSSARY.md).

## Working practices

- **YAGNI.** Implement what the ticket says, no more.
- **Dependencies are minimal.** No new dependency without telling me first.
- **Playwright is the browser check.** It verifies the built, offline app in CI as a required check
  named `Browser smoke`. It stays outside `pnpm check` so local runs need no browser.
- **pnpm, not npm.** The lockfile, the hooks, and CI assume pnpm.
- **Vulnerabilities are fixed by bumping, never by forcing nested versions.** When a dependency's tree
  carries an advisory, move the direct dependency — including to a new major for build and test tooling,
  which never ships to the user. A `pnpm.overrides` pin is not the fix: it re-introduces a version the
  parent package did not choose, and it hides when the parent has still not adopted the patch. An advisory
  whose parent has no fixed release stays flagged and goes on a waiting list until that maintainer ships
  one. See [ADR-0009](adr/0009-bump-dependencies-do-not-force-nested-versions.md).
