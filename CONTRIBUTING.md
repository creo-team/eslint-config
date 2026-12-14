# Contributing

## Setup

```bash
npm install
```

## Commands

- `npm run lint` — run ESLint; warnings fail it
- `npm run fix` — auto-fix lint issues
- `npm run build` — compile to `dist/`
- `npm test` — run Vitest then lint
- `npm run test:types` — type-check consumer usage against `dist/` (run after `build`)
- `npm run typecheck` — TypeScript 7 check without emitting
- `npm run docs:rules` — regenerate `docs/RULES.md` and `docs/rules.json` after changing any rule
- `npm run test:watch` — Vitest watch mode

## TypeScript toolchain

Two TypeScripts are installed side by side ([why](CLAUDE.md#package-update-policy)):

- `tsc` is TypeScript 7 (`@typescript/native`); `build`, `typecheck`, and `test:types` use it.
- `typescript` is the TypeScript 6 API (`@typescript/typescript6`), which typescript-eslint loads; its compiler is `tsc6`.

## What gets published

`dist/` (compiled entry points, `.d.ts`/`.d.mts` declarations, and source maps), the rule catalog (`docs/RULES.md`, `docs/rules.json`) and `llms.txt`, plus `package.json`, `README.md`, and `LICENSE`. Tests, examples, source, and configs are not published. See `files` in `package.json`.

## Release

Trunk-based. Bump `version` in `package.json`, push `main`.

**Flow:** Push to main → the Release workflow (`github-release.yaml`) creates the tag and GitHub Release for the `package.json` version (using `GH_TOKEN_RELEASES`) → `release: published` triggers the Publish workflow (`npm-publish.yaml`) → `npm publish`, whose `prepublishOnly` runs `npm test`, the build and `test:types` first.

**Auth:** OIDC Trusted Publishing. Configure workflow filename `npm-publish.yaml` at npmjs.com → Package → Access → Trusted Publisher. No npm token needed.

**GH_TOKEN_RELEASES:** Required repo secret. The Release workflow uses it so release events trigger Publish (events from `GITHUB_TOKEN` don't trigger other workflows). Create a PAT with `repo` scope → Repo → Settings → Secrets → New repository secret.

**Dry runs:** Only Release has one: run it manually from Actions with `dry-run` checked to preview the tag and notes. Publish has no dry run: a manual dispatch publishes the given tag to npm for real.

## Verification before submit

```bash
npm test
npm run build
npm run test:types
```

## Validate monorepo example

```bash
cd examples/monorepo
npm install
npm run lint
```

Should pass with zero errors. Uses the published `@creo-team/eslint-config` from npm.

## IDE and AI (Cursor / Claude)

- **ESLint MCP:** Use the [ESLint MCP server](https://eslint.org/docs/latest/use/mcp) so Cursor or Claude can lint and fix. Add to `.cursor/mcp.json` or your editor’s MCP config.
- **Project docs:** See [AGENTS.md](./AGENTS.md) and [CLAUDE.md](./CLAUDE.md) for agent instructions.
