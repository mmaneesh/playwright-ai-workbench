# Contributing

Thanks for helping. Read `AGENTS.md` (the rules that cannot wait) and `docs/INTENT.md` (what the project is for) first. If they disagree with anything else, `docs/INTENT.md` wins.

## Set up

```sh
npm ci
npx playwright install chromium
```

Node.js 22 or newer. `npm ci` also installs the Husky pre-commit hook.

## Before you open a pull request

- Run `npm run check` and make sure it exits 0. It runs lint, format check, typecheck, the self-tests and the guardrail and docs checkers. It is the same gate CI runs first (the `check` job).
- The pre-commit hook runs a lighter set (`npm run precommit`). It is not a substitute for `npm run check`.
- Run the tests your change touches against the real app and quote the result in the pull request. Browser tests are not part of `npm run check`.
- Do not edit `.claude/skills/` by hand. Edit `.agents/skills/`, then run `npm run skills:sync`.
- One fact has one owner: link to it, do not copy it. The process layer (`AGENTS.md`, `CORE_PRINCIPLES.md`, every agent and skill) never names a specific app. `npm run docs:check` enforces this.
- Record only agreed decisions in `docs/LOG.md`. Update `docs/maintainers/PLAN-LEDGER.md` in the same commit as the work, and tick an item only after it is verified.
- Never commit a password, key, token or saved session. `.env`, `env-config/*.env` (except `env-config/example.env`) and `playwright/.auth/` are git-ignored.

## Branches and pull requests

- Branch from `main`; one change per branch.
- Open a pull request against `main` and fill in the template. CI must pass.
- Describe what changed and why, how you checked it, and any protected file you touched (the guardrail and docs checkers, CI, Docker, the suite configs, `CORE_PRINCIPLES.md`). A human reviews and decides the merge.

## Tests and style

`CORE_PRINCIPLES.md` owns the code standards: locator order, web-first assertions, no fixed waits, page objects without assertions, naming. Follow it rather than restating it here.

## Reporting a bug or asking for a feature

Use the issue templates. For a security problem, follow `SECURITY.md` instead and do not open a public issue.
