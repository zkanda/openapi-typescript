# openapi-typescript

Turn an OpenAPI 3.0 or 3.1 schema into TypeScript types, and call the API with a
fetch client that checks every path, parameter, body and response against them.

This is a fork of [openapi-ts/openapi-typescript](https://github.com/openapi-ts/openapi-typescript)
with a smaller generator that doesn't depend on the `typescript` package, so it
runs whichever TypeScript version your project uses, including TypeScript 7.

## What you get

| Package                                                                         | What it does                                                        |
| :------------------------------------------------------------------------------ | :------------------------------------------------------------------ |
| [`@zkanda/openapi-typescript`](./packages/openapi-typescript)                   | CLI and Node.js API that generate types from a YAML or JSON schema. |
| [`@zkanda/openapi-fetch`](./packages/openapi-fetch)                             | Type-safe `fetch` client that uses those types.                     |
| [`@zkanda/openapi-typescript-helpers`](./packages/openapi-typescript-helpers)   | Shared type helpers. Installed with `openapi-fetch`.                |

## Quick start

You need Node.js 22 or later to generate types.

```sh
npm i -D @zkanda/openapi-typescript
npm i @zkanda/openapi-fetch
npx openapi-typescript ./api.yaml -o ./api.d.ts
```

The input can also be a URL. Then use the types directly, or through the client:

```ts
import createClient from "@zkanda/openapi-fetch";
import type { components, paths } from "./api";

type Post = components["schemas"]["Post"];

const client = createClient<paths>({ baseUrl: "https://example.com/v1/" });

const { data, error } = await client.GET("/posts/{id}", {
  params: { path: { id: "123" } }, // required by the schema, so required here
});

if (data) {
  console.log(data.title); // typed from the 200 response
}
```

In CI, add `--check` to the same command to fail when the generated file is out of date.

## Coming from the original

- **Package names** are scoped under `@zkanda`. The command is still `openapi-typescript`.
- **The Node.js API** returns the generated TypeScript as a string, and `transform` returns one too.
- **Many options are gone**, including `--enum`, `--root-types`, `--immutable` and Redocly config.
  If you rely on them, stay with the original.
- **Three packages are gone**: `openapi-react-query`, `swr-openapi` and `openapi-metadata`.
- **Output is otherwise unchanged** from 7.x for the options that remain, apart from bug fixes.

The [migration guide](./docs/migration-guide.md) has the full list and the steps.

## Documentation

- [Command line](./docs/cli.md): every flag, and generating several schemas.
- [Node.js API](./docs/node.md): generating types from code, and `transform`.
- [openapi-fetch](./docs/openapi-fetch/index.md): the client, middleware and framework examples.
- [Design](./DESIGN.md): how the generator works and the rules the code follows.
- Changelogs: [openapi-typescript](./packages/openapi-typescript/CHANGELOG.md),
  [openapi-fetch](./packages/openapi-fetch/CHANGELOG.md).

Found a bug? [Pull requests](https://github.com/zkanda/openapi-typescript/pulls) are welcome.

## Development

This monorepo uses [Vite+](https://viteplus.dev) (`vp`). Never call `pnpm`, `npm`, or `npx` directly.

```sh
curl -fsSL https://vite.plus | bash   # install Vite+ (Windows: irm https://vite.plus/ps1 | iex)
vp install
vp run build
```

| Task                     | Command                                          |
| :----------------------- | :----------------------------------------------- |
| Build (watch)            | `vp run dev`                                     |
| Test all                 | `vp run test`                                    |
| Test one file            | `vp test run <partial filename>`                 |
| Format, lint, type check | `vp check`                                       |
| Update example snapshots | `vp run update:examples` (in openapi-typescript) |
| Add a changeset          | `vp exec changeset`                              |
| Add a dependency         | `vp add <pkg>`                                   |

Commands run from the root apply to every package; from `packages/<name>` they apply to that package only.

Tests import the built `dist/`, so rebuild (or keep `vp run dev` running) before testing. `openapi-fetch` tests also need `openapi-typescript` built.

Read the [design notes](./DESIGN.md) before changing the generator or the client's types.

Most code in this fork is written with AI assistance, guided and reviewed thoroughly by [@zkanda](https://github.com/zkanda) before merging.

## License

[MIT](./LICENSE). Originally created by [Drew Powers](https://github.com/drwpow) and the openapi-typescript contributors.
