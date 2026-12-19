# Design

How the packages work inside, and the rules to follow when changing them. For setup and commands, see the [README](./README.md#development).

## How code generation works

Typehold does not depend on the TypeScript compiler. [`packages/typehold/src/lib/ts.ts`](./packages/typehold/src/lib/ts.ts) holds a minimal type AST and printer of its own. TypeScript 7.1 has node factories and a printer again (`typescript/ast/factory`, `typescript/sync`), but we avoid them by choice: printing goes through the native compiler, which is slower for our use and would add about 35 MB to every install, and its formatting could change between releases.

```
OpenAPI spec ──► src/transform/*.ts ──► TypeNode tree ──► astToString() ──► .d.ts
                 (built with the        (plain objects)    (printer)
                  ts*() helpers)
```

### The AST

Plain objects tagged by `kind`. Only what the generator emits is modeled:

| Node                    | Prints as                        |
| :---------------------- | :------------------------------- |
| `keyword`               | `string`, `number`, `never`, …   |
| `literal`               | `"foo"`, `1`, `true`             |
| `ref`                   | `components`, `Record<K, V>`     |
| `indexed`               | `T["key"]`                       |
| `array`, `tuple`        | `T[]`, `[A, B]`, `[A, ...B[]]`   |
| `union`, `intersection` | `A \| B`, `A & B`                |
| `object`                | `{ key: T; }` (from `Member`s)   |
| `verbatim`              | text from the `transform` option |

Declarations (`interface`, `alias`, `raw`) wrap these at the top level. A `Member` is a property or index signature with optional `optional`, `readonly`, and JSDoc `comment`.

### Adding output

1. Build nodes with the helpers, not by hand: `tsUnion`, `tsIntersection` (both dedupe primitives), `tsLiteral`, `tsRecord`, `tsOmit`, `tsWithRequired`, `oapiRef` (`$ref` → `components["schemas"]["Foo"]`), `addJSDocComment`.
2. Add a node kind only when no existing one fits, then give it a case in `printType()`. TypeScript’s exhaustiveness check flags the missing case.

### The printer rule

Formatting is frozen at what TypeScript 5.9’s printer produced: 4-space indent, multi-line object types and tuples, parentheses inside arrays/unions/intersections, and `escapeNonAsciiString()` escaping. The example snapshots in `packages/typehold/examples/` (GitHub, Stripe, DigitalOcean, Octokit) enforce it, not TypeScript, so later TypeScript formatting changes are not followed. `vp run update:examples` regenerates them; any diff there is a formatting change.

### Discriminators

`scanDiscriminators()` runs before the transforms. It writes each discriminator value into the schema it stands for, so TypeScript can narrow the union. The value is, in order:

1. the keys that point to the schema in any `mapping`
2. the `enum` or `const` the schema declares, if its name isn’t one of those
3. the schema’s name, as the OpenAPI spec says

Only named schemas (`#/components/schemas/*`) get a value. Extending a union with `allOf` doesn’t replace its members’ values. A member that extends its own union gets a copy of what’s next to the `oneOf`, because a reference would be circular.

### Validity check

Nothing in the AST stops invalid TypeScript (names and literals are printed verbatim), so every test also type-checks its output. `test/typecheck-output.ts` records each `astToString()` call during a test file, wraps fragments as `type T = …;`, and runs `tsc` over them; names the full document would declare (`components`, `paths`, …) are stubbed. A failure lists the `tsc` errors and the offending source.

## typehold-fetch

Types and runtime are written separately: `src/index.d.ts` holds the type inference, `src/index.js` the runtime. Change both together.

Tests check types as well as values:

- Use `assertType<T>(…)` for the inferred type.
- Use `// @ts-expect-error` to test that invalid input is rejected, scoped to the exact line by splitting the expression.
- Write type tests out by hand; `test.each` hides errors.
