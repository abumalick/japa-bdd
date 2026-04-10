# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun run build          # Build with tsup (ESM only, output to build/)
bun run dev            # Watch mode build
bun run test           # Run all tests
bun run typecheck      # Type check without emitting
bun run lint           # ESLint on src/ and tests/
```

Run a single test file:
```bash
npx tsx tests/expressions.spec.ts
```

## Architecture

**japa-bdd** — BDD/Gherkin testing library for Japa and AdonisJS. Provides Given/When/Then DSL with Cucumber expression support.

### Core flow

1. **Step definitions** use `Given()`, `When()`, `Then()` from `src/dsl.ts` to register handlers in `globalStepRegistry` (singleton in `src/core/registry.ts`)
2. **Scenarios** are built via `ScenarioBuilder` (extends `StepBuffer`) which queues steps and creates Japa test instances
3. **ScenarioRunner** executes queued steps: matches each step text against registry using `CucumberExpression` or RegExp, extracts params, calls handler with `ScenarioContext`
4. **ScenarioContext** wraps Japa's `TestContext` via Proxy and provides world state (`set`/`get`/`require`/`has`) for step-to-step data sharing

### Key modules

- `src/core/expressions.ts` — `CucumberExpression` parser supporting `{string}`, `{int}`, `{float}`, `{word}`, optionals `text(s)`, alternatives `a/b`. Custom parameter types via `ParameterType`.
- `src/core/registry.ts` — `StepRegistry` stores definitions by type+feature, finds matches with param extraction
- `src/core/scenario_builder.ts` — `createScenarioFactory(testFn)` produces scenario builders with Japa test modifiers (tags/retry/timeout/skip/pin)
- `src/helpers/doc_generator.ts` — Activated via `GENERATE_DOCS=true` env var. Captures screenshots and generates Markdown docs.
- `src/helpers/browser_debug.ts` — On test failure: captures screenshot, HTML snapshot, console logs to `tmp/`
- `src/extractor.ts` — Autoloads step files, exports step/scenario lists for CLI commands

### Feature auto-detection

Feature name is inferred from stack trace file paths:
- Nested: `definitions/{feature}/given.steps.ts` → feature name
- Flat: `{feature}.steps.ts`
- Snake_case converted to Title Case

### AdonisJS integration

- `configure.ts` — Scaffolds config and starter step files via codemods
- `commands/` — `bdd:steps` (list/find unused steps) and `bdd:scenarios` (list scenarios)
- Config: `stepsDirectory`, `scenariosDirectory`, `outputDirectory`

### Exports

Main entry re-exports everything from `index.ts`. Subpath exports: `japa-bdd/helpers/browser-debug`, `japa-bdd/helpers/doc-generator`, `japa-bdd/extractor`, `japa-bdd/commands`, `japa-bdd/configure`.

## Conventions

- ESM-only (`"type": "module"`)
- Peer deps: `@japa/runner` (required), `@adonisjs/core` and `playwright` (optional)
- ESLint uses AdonisJS preset; `@typescript-eslint/no-floating-promises` enforced
- Tests use `@japa/runner` with `@japa/assert` plugin. Test files: `tests/**/*.spec.ts`
