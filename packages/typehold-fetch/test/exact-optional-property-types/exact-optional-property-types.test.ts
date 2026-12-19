import { describe, expectTypeOf, test } from "vite-plus/test";
import type { FetchOptions, ParseAs } from "../../src/index.js";
import type { components, paths } from "../common/schemas/common.js";
import { createObservedClient } from "../helpers.js";

// Type tests with `exactOptionalPropertyTypes` enabled in tsconfig.json.
// There, an optional `parseAs` has the same type as a required one.

type Resource = components["schemas"]["Resource"];

describe("parseAs", () => {
  test("sets the type of data", async () => {
    const client = createObservedClient<paths>();
    const params = { path: { id: 1 } };
    const json = await client.GET("/resources/{id}", { params });
    expectTypeOf(json.data).toEqualTypeOf<Resource | undefined>();
    const text = await client.GET("/resources/{id}", { params, parseAs: "text" });
    expectTypeOf(text.data).toEqualTypeOf<string | undefined>();

    const raw = Math.random() > 2;
    const maybe = await client.GET("/resources/{id}", { params, parseAs: raw ? "blob" : undefined });
    expectTypeOf(maybe.data).toEqualTypeOf<Blob | Resource | undefined>();
  });

  test("a FetchOptions variable gives the default", async () => {
    const client = createObservedClient<paths>();
    const init: FetchOptions<paths["/resources/{id}"]["get"]> = { params: { path: { id: 1 } } };
    const declared = await client.GET("/resources/{id}", init);
    expectTypeOf(declared.data).toEqualTypeOf<Resource | undefined>();
    const spread = await client.GET("/resources/{id}", { ...init });
    expectTypeOf(spread.data).toEqualTypeOf<Resource | undefined>();
  });

  // (known limit: a required `parseAs` of any value can’t be told from the optional one above)
  test("any value gives the default", async () => {
    const client = createObservedClient<paths>();
    const anyParseAs = await client.GET("/resources/{id}", {
      params: { path: { id: 1 } },
      parseAs: "text" as ParseAs,
    });
    expectTypeOf(anyParseAs.data).toEqualTypeOf<Resource | undefined>();
  });
});
