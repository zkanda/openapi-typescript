# Working on Typehold

Typehold turns OpenAPI 3.x documents into TypeScript types, with a small typed
`fetch` client on top. It began as a fork of openapi-typescript.

Read `DESIGN.md` before changing the generator or the client's types. The
README is for people deciding whether to use Typehold; `docs/` is for people
using it. Update both in the same PR as the behavior they describe.

## Principles

### The output is the product

- **Output must be valid TypeScript.** Every test type-checks what it prints.
- **Output stays stable.** Any change in `packages/typehold/examples/` is a
  change for every user. Read the snapshot diff before accepting it, and be
  able to explain each line.
- **Types tell the truth.** A type matches what the API sends and accepts.
  When the two disagree, fix the type; don't loosen it to hide the problem.
- **Fail loudly.** An unknown flag or an input we can't handle is an error
  with a clear message, not a guess.

### Small on purpose

- **No TypeScript compiler at runtime.** The generator has its own AST and
  printer in `src/lib/ts.ts`. `DESIGN.md` says why.
- **Few options.** Don't add a flag when the right default would do, and don't
  bring back an option removed in 8.0 (`docs/migration-guide.md`).
- **Few dependencies.** Ask before adding one to a published package.
- **The client stays small.** CI enforces its size limit (`size-limit` in
  `package.json`).

### One way of doing things

- **One loader.** All reading, `$ref` resolving and bundling of documents
  happens in `src/lib/bundle.ts`.
- **One printer.** Build nodes with the `ts*()` helpers; only `astToString()`
  turns them into text.
- **Types and runtime together.** `typehold-fetch` has `src/index.js` and
  `src/index.d.ts`, both written by hand. Change both in the same PR.

## Code

Always use [Vite+](https://viteplus.dev) (`vp`). Never call `pnpm`, `npm` or
`npx` directly.

```bash
vp install
vp run build            # tests use the built dist/, so build first
vp run test
vp check                # format, lint, type check (--fix to apply)
vp run size
vp exec <bin>           # a local binary, e.g. vp exec changeset
vp add <pkg>
```

- Run one test file with `vp test run <partial filename>` from its package.
- CI runs lint, tests on Linux, macOS and Windows, browser tests and the size
  limit on every pull request.
- Vite+ docs: `node_modules/vite-plus/docs` or https://viteplus.dev/guide/.

## Code map

- `packages/typehold/`: the generator
  - `bin/cli.js`: the command line
  - `src/index.ts`: the Node.js API, `openapiTS()`
  - `src/lib/bundle.ts`: loads a document and bundles its external `$ref`s
  - `src/lib/ts.ts`: the AST, its helpers and the printer
  - `src/lib/utils.ts`: JSON Pointers, `$ref`s and discriminators
  - `src/transform/`: one file per OpenAPI object; `schema-object.ts` does most of the work
  - `examples/`: real API documents and their generated types, used as snapshots
- `packages/typehold-fetch/`: the `fetch` client
- `packages/typehold-helpers/`: type helpers shared by the client and its users
- `docs/`: user documentation, as plain Markdown
- `scripts/stage-publish.mjs`: stages a release on npm, run by CI

## Testing

- **A bug fix starts with a test that fails without it.**
- **Generator:** give a schema and the exact output you want, next to the
  similar tests in `packages/typehold/test/`.
- **Client:** test types as well as behavior. `DESIGN.md` says how.
- **Snapshots:** `vp test run -u` in `packages/typehold` rewrites the examples.
  `vp run update:examples` also downloads the API documents again, so keep
  that in its own PR.

## User-facing text

- Plain and short; one idea per line.
- Error messages say what is wrong and what to do about it.

## Workflow

- One branch per change. Never commit to `main`.
- Commit, open a PR and merge only when asked.
- Commit messages end with a `Co-Authored-By:` line.
- No model identifiers in repository files.
- Each PR that changes what a user sees adds a changeset in `.changeset/`,
  written for the person upgrading.
- Merging to `main` opens or updates a "Version Packages" PR. Merging that PR
  stages the new versions on npm, and a maintainer approves them there.
- Ask before posting on the original project's issues.

Notes for one machine or person go in `AGENTS.local.md`, which git ignores.
Read it if it exists.
