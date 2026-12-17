# Kitchen Manager

This repo does two jobs. It is a monorepo starter kit (web, Tauri desktop and Expo mobile on one Nitro API), and it is the live app at justinthymeapp.com. Keep app-specific values (names, domains, bundle ids) as placeholders that `pnpm personalize` rewrites, so the kit stays generic. See README.md for the layout, setup and dev commands.

## Verifying a change

`pnpm check` runs Biome and every package's typecheck. Tests are per package. Root `pnpm test` runs only the API.

| Suite | Command | Needs |
|---|---|---|
| API | `pnpm --filter @kitchen-manager/api test` | Postgres from `docker compose up -d`. The tests create and migrate their own `kitchen_manager_test` database. |
| PowerSync client | `pnpm --filter @kitchen-manager/powersync test` | Nothing |
| Web components | `pnpm --filter @kitchen-manager/web test` | Chromium, installed with `pnpm --filter @kitchen-manager/web exec playwright install chromium`. Every Storybook story runs as a test, `play` functions included. |

The e2e suites (web, desktop, mobile) are in README.md's "Tests" section.

When you change how a web component responds to input, cover it with a `play` function on that component's story.

## Dependencies

- Change dependencies by editing `package.json` (or `pnpm add` in that package), then run `pnpm install`. The lockfile diff should cover only those packages. `pnpm update` without a package name re-resolves the whole workspace.
- pnpm refuses versions published very recently. If an install fails on release age, add that exact version to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`.
- `e2e` and `apps/web` pin the same Playwright version so one Chromium build serves both. Bump them together.

## Commits and PRs

- Use conventional commits with a scope where one fits: `feat(mobile): …`, `refactor(web): …`, `fix(api): …`.
- Commit messages end with the body. Never add a `Co-Authored-By` trailer for an AI assistant.
- Merging to `main` needs one approving review, and pushing new commits dismisses existing approvals. Rebase or force-push before review starts. Branches don't have to be up to date with `main` to merge.
