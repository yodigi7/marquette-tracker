# Quality gates

What has to be green before a change is done, and the few rules no config file states on its own.

## The gate

**`pnpm check` green for any code change.** It runs `format:check`, `lint`, `check:links`,
`check:workflows`, `test`, then `build`. The git hooks invoke that command, and CI runs it as the
`Format, lint, test, build` check. The one other required check is `Browser smoke`: it drives the built
app in a real browser, cuts the network, and confirms logged days and the status summary survive a
reload. It stays separate so local runs and hooks need no browser.

**`pnpm test` is required for any change touching `core/engine`**, with table-driven tests written first.
`@tdd` agrees the test seams with the user before writing a test; the engine's seams are already fixed by
the protocol rules in [`src/core/engine/AGENTS.md`](../../src/core/engine/AGENTS.md).

## Where the mechanics live

Do not restate these here — read them:

- **Scripts** — `package.json`.
- **Git hooks** — `.githooks/`, enabled at install time by a `prepare` script that sets
  `core.hooksPath`. Each hook's header states what it runs, how long it takes, and why it is shaped that
  way. `pnpm install` only runs `prepare` when it does real work, so a no-op install will not repair an
  unset hook path: `git config core.hooksPath .githooks`.
- **CI and deploy** — `.github/workflows/`. `ci.yml` validates; `deploy.yml` publishes to Pages;
  `dependabot-automerge.yml` arms auto-merge for grouped patch updates and is disabled until issue #78.
- **Formatting** — `.oxfmtrc.json`.
- **Lint** — `.oxlintrc.json`.

## Gotchas

These are the ones a config file cannot confess:

- **`src/components/ui/` is the only directory carrying a lint override**, and it lives in
  `.oxlintrc.json`. Keep any fix there rather than in an inline comment — `shadcn add` rewrites those
  files and would wipe inline disables.
- **`ci.yml` validates, `deploy.yml` publishes to Pages.** A deploy step never goes in `ci.yml`; keeping
  the two separate is what guarantees a pull request cannot reach a publish step.
- **oxfmt is the only formatter.** Add none beside it.
- **`Browser smoke` is a separate required check.** It needs a build and an activated service worker,
  so it runs only in CI; do not fold it into `pnpm check`.
- **Bypass deliberately.** `git commit --no-verify` / `git push --no-verify` are for a WIP fix you will
  rebase later, not for a failing gate.
