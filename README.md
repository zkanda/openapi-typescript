<div align="center">

<img src="docs/assets/mascot.svg" alt="The Typehold mascot: a water buffalo with horns shaped like curly braces" width="180">

# Typehold

</div>

Types that hold to your API. Typehold turns an OpenAPI 3.0 or 3.1 schema into
TypeScript types, and its fetch client checks every path, parameter, body and
response against them.

Typehold continues [openapi-typescript](https://github.com/openapi-ts/openapi-typescript)
by Drew Powers, which is no longer maintained. It is an independent project with a
smaller generator that doesn't depend on the `typescript` package, so it runs
whichever TypeScript version your project uses, including TypeScript 7.

## What you get

| Package                                           | What it does                                                        |
| :------------------------------------------------ | :------------------------------------------------------------------ |
| [`typehold`](./packages/typehold)                 | CLI and Node.js API that generate types from a YAML or JSON schema. |
| [`typehold-fetch`](./packages/typehold-fetch)     | Type-safe `fetch` client that uses those types.                     |
| [`typehold-helpers`](./packages/typehold-helpers) | Shared type helpers. Installed with `typehold-fetch`.               |

## Quick start

You need Node.js 22 or later to generate types.

```sh
npm i -D typehold
npm i typehold-fetch
npx typehold ./api.yaml -o ./api.d.ts
```

The input can also be a URL. Then use the types directly, or through the client:

```ts
import createClient from "typehold-fetch";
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

## Coming from openapi-typescript

- **Swap the packages:** `openapi-typescript` becomes `typehold`, and `openapi-fetch` becomes
  `typehold-fetch`. The `openapi-typescript` command still works, so scripts can stay as they are.
- **The generated types are the same** as 7.x for the options that remain, apart from bug fixes.
  The comment at the top of the file changes, so regenerate once.
- **The Node.js API** returns the generated TypeScript as a string, and `transform` returns one too.
- **Many options are gone**, including `--enum`, `--root-types`, `--immutable` and Redocly config.
  So are the `openapi-react-query`, `swr-openapi` and `openapi-metadata` packages.

The [migration guide](./docs/migration-guide.md) has the full list and the steps, including
from the `@zkanda/*` packages.

## Documentation

- [Command line](./docs/cli.md): every flag, and generating several schemas.
- [Node.js API](./docs/node.md): generating types from code, and `transform`.
- [typehold-fetch](./docs/typehold-fetch/index.md): the client, middleware and framework examples.
- [Design](./DESIGN.md): how the generator works and the rules the code follows.
- Changelogs: [typehold](./packages/typehold/CHANGELOG.md),
  [typehold-fetch](./packages/typehold-fetch/CHANGELOG.md).

Found a bug, or missing something? [Open an issue](https://github.com/zkanda/typehold/issues/new/choose). Pull requests are welcome too.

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
| Update example snapshots | `vp run update:examples` (in packages/typehold) |
| Add a changeset          | `vp exec changeset`                              |
| Add a dependency         | `vp add <pkg>`                                   |

Commands run from the root apply to every package; from `packages/<name>` they apply to that package only.

Tests import the built `dist/`, so rebuild (or keep `vp run dev` running) before testing. `typehold-fetch` tests also need `typehold` built.

Read the [design notes](./DESIGN.md) before changing the generator or the client's types.

Most code in this project is written with AI assistance, guided and reviewed thoroughly by [@zkanda](https://github.com/zkanda) before merging.

## License

[MIT](./LICENSE). Originally created by [Drew Powers](https://github.com/drwpow) and the
openapi-typescript [contributors](https://github.com/openapi-ts/openapi-typescript/graphs/contributors).
