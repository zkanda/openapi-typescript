import { fileURLToPath } from "node:url";
import { astToString } from "../../../src/lib/ts.js";
import transformSchemaObject from "../../../src/transform/schema-object.js";
import { DEFAULT_CTX, type TestCase } from "../../test-helpers.js";

const DEFAULT_OPTIONS = {
  path: "#/components/schemas/schema-object",
  ctx: { ...DEFAULT_CTX },
};

describe("transformSchemaObject > array", () => {
  const tests: TestCase[] = [
    [
      "basic",
      {
        given: { type: "array", items: { type: "string" } },
        want: "string[]",
        // options: DEFAULT_OPTIONS,
      },
    ],
    // Prevents: "TypeError: Cannot use 'in' operator to search for 'type' in true"
    [
      "boolean items",
      {
        given: { type: "array", items: true },
        want: "unknown[]",
      },
    ],
    [
      "tuple > tuple items",
      {
        given: {
          type: "array",
          items: [{ type: "string" }, { type: "number" }],
          minItems: 2,
          maxItems: 2,
        },
        want: `[
    string,
    number
]`,
        // options: DEFAULT_OPTIONS,
      },
    ],
    [
      "tuple > prefixItems (more items of the `items` type may follow)",
      {
        given: {
          type: "array",
          items: { type: "number" },
          prefixItems: [{ type: "string" }, { type: "string" }],
        },
        want: `[
    string,
    string,
    ...number[]
]`,
      },
    ],
    [
      "tuple > prefixItems without items (anything may follow)",
      {
        given: { type: "array", prefixItems: [{ type: "string" }] },
        want: `[
    string,
    ...unknown[]
]`,
      },
    ],
    [
      "tuple > prefixItems, items: false (nothing may follow)",
      {
        given: { type: "array", prefixItems: [{ type: "string" }], items: false },
        want: `[
    string
]`,
      },
    ],
    [
      "tuple > prefixItems, unevaluatedItems: false (nothing may follow)",
      {
        given: { type: "array", prefixItems: [{ type: "string" }], unevaluatedItems: false },
        want: `[
    string
]`,
      },
    ],
    [
      "tuple > prefixItems, items of a union or an array",
      {
        given: {
          type: "array",
          prefixItems: [{ type: "string" }],
          items: { oneOf: [{ type: "number" }, { type: "array", items: { type: "boolean" } }] },
        },
        want: `[
    string,
    ...(number | boolean[])[]
]`,
      },
    ],
    [
      "ref",
      {
        given: {
          type: "array",
          items: { $ref: "#/components/schemas/ArrayItem" },
        },
        want: `components["schemas"]["ArrayItem"][]`,
        // options: DEFAULT_OPTIONS,
      },
    ],
    [
      "nullable",
      {
        given: { type: ["array", "null"], items: { type: "string" } },
        want: "string[] | null",
        // options: DEFAULT_OPTIONS,
      },
    ],
    [
      "nullable (deprecated syntax)",
      {
        given: { type: "array", items: { type: "string" }, nullable: true },
        want: "string[] | null",
        // options: DEFAULT_OPTIONS,
      },
    ],
    [
      "nullable items",
      {
        given: { type: "array", items: { type: ["string", "null"] } },
        want: "(string | null)[]",
        // options: DEFAULT_OPTIONS,
      },
    ],
    [
      "nullable items (deprecated syntax)",
      {
        given: { type: "array", items: { type: "string", nullable: true } },
        want: "(string | null)[]",
        // options: DEFAULT_OPTIONS,
      },
    ],
  ];

  for (const [testName, { given, want, options = DEFAULT_OPTIONS, ci }] of tests) {
    test.skipIf(ci?.skipIf)(
      testName,
      async () => {
        const result = astToString(transformSchemaObject(given, options));
        if (want instanceof URL) {
          await expect(result).toMatchFileSnapshot(fileURLToPath(want));
        } else {
          expect(result).toBe(`${want}\n`);
        }
      },
      ci?.timeout,
    );
  }
});
