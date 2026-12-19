import type { PathsWithMethod } from "typehold-helpers";
import { describe, expectTypeOf, test } from "vite-plus/test";
import { type FetchOptions, type MaybeOptionalInit, type ParseAs, wrapAsPathBasedClient } from "../../src/index.js";
import { createObservedClient } from "../helpers.js";

type Json<T> = { headers: {}; content: { "application/json": T } };
type Parameters<Query = never, Path = never> = { query?: Query; header?: never; path: Path; cookie?: never };
type Cat = { kind: "cat"; lives?: number };
type Dog = { kind: "dog"; good?: boolean };

// (how a framework or an app adds a fetch option of its own: Next.js declares `next` this way)
declare global {
  interface RequestInit {
    next?: { revalidate?: number };
  }
}

interface paths {
  "/items/{id}": {
    get: {
      parameters: Parameters<{ limit?: number; sort?: string }, { id: number }>;
      requestBody?: never;
      responses: { 200: Json<{ name: string }> };
    };
  };
  "/items": {
    post: {
      parameters: { query?: never; header?: never; path?: never; cookie?: never };
      requestBody: { content: { "application/json": { name: string; note?: string; tags?: { label: string }[] } } };
      responses: { 200: Json<{ name: string }> };
    };
    put: {
      parameters: { query?: never; header?: never; path?: never; cookie?: never };
      requestBody: { content: { "application/json": Cat | Dog } };
      responses: { 200: Json<{ name: string }> };
    };
    patch: {
      parameters: { query?: never; header?: never; path?: never; cookie?: never };
      requestBody: { content: { "application/json": { name?: string; [key: string]: unknown } } };
      responses: { 200: Json<{ name: string }> };
    };
  };
}

describe("unknown keys", () => {
  const client = createObservedClient<paths>();

  test("query params", async () => {
    await client.GET("/items/{id}", { params: { path: { id: 1 }, query: { limit: 1, sort: "name" } } });
    await client.GET("/items/{id}", {
      params: {
        path: { id: 1 },
        // @ts-expect-error `sorted` isn’t in the schema
        query: { limit: 1, sorted: "name" },
      },
    });
  });

  test("path params", async () => {
    await client.GET("/items/{id}", {
      params: {
        // @ts-expect-error `slug` isn’t in the schema
        path: { id: 1, slug: "a" },
      },
    });
  });

  test("params", async () => {
    await client.GET("/items/{id}", {
      params: {
        path: { id: 1 },
        // @ts-expect-error `body` doesn’t belong in params
        body: {},
      },
    });
  });

  test("body", async () => {
    await client.POST("/items", { body: { name: "a", note: "b", tags: [{ label: "c" }] } });
    await client.POST("/items", {
      body: {
        name: "a",
        // @ts-expect-error `notes` isn’t in the schema
        notes: "b",
      },
    });
    await client.POST("/items", {
      body: {
        name: "a",
        tags: [
          {
            label: "c",
            // @ts-expect-error `colour` isn’t in the schema
            colour: "red",
          },
        ],
      },
    });
  });

  test("body unions", async () => {
    await client.PUT("/items", { body: { kind: "cat", lives: 9 } });
    await client.PUT("/items", {
      body: {
        kind: "cat",
        // @ts-expect-error `good` belongs to the other member
        good: true,
      },
    });
  });

  test("request(), and path-based clients", async () => {
    await client.request("get", "/items/{id}", {
      params: {
        path: { id: 1 },
        // @ts-expect-error `sorted` isn’t in the schema
        query: { sorted: "name" },
      },
    });
    await wrapAsPathBasedClient(client)["/items/{id}"].GET({
      params: {
        path: { id: 1 },
        // @ts-expect-error `sorted` isn’t in the schema
        query: { sorted: "name" },
      },
    });
  });

  test("unknown options", async () => {
    // @ts-expect-error `parms` is not an option
    await client.GET("/items/{id}", { parms: { path: { id: 1 } } }).catch(() => {});
    // @ts-expect-error `hedaers` is not an option
    await client.GET("/items/{id}", { params: { path: { id: 1 } }, hedaers: { a: "b" } });
    // @ts-expect-error `bdy` is not an option
    await client.POST("/items", { bdy: { name: "a" } }).catch(() => {});
    // @ts-expect-error `revalidat` is not part of `next`
    await client.GET("/items/{id}", { params: { path: { id: 1 } }, next: { revalidat: 60 } });
    // @ts-expect-error `parms` is not an option
    await client.request("get", "/items/{id}", { params: { path: { id: 1 } }, parms: 1 });
    // @ts-expect-error `parms` is not an option
    await wrapAsPathBasedClient(client)["/items/{id}"].GET({ params: { path: { id: 1 } }, parms: 1 });
  });

  test("still allowed: additionalProperties, wider variables, and declared fetch options", async () => {
    await client.PATCH("/items", { body: { name: "a", anything: 1 } });

    // (TypeScript only reports unknown keys in object literals)
    const item = { name: "a", id: 1 };
    await client.POST("/items", { body: item });
    const init = { params: { path: { id: 1 }, query: { limit: 1, page: 2 } } };
    await client.GET("/items/{id}", init);

    await client.GET("/items/{id}", { params: { path: { id: 1 } }, next: { revalidate: 60 }, cache: "no-store" });
  });

  // (these fail if the options type is an intersection of several object types, see `FetchOptions`)
  test("generic wrappers can spread their options", async () => {
    type Path = PathsWithMethod<paths, "get">;
    async function wrapper<P extends Path>(path: P, init: FetchOptions<paths[P]["get"]>) {
      const own: FetchOptions<paths[P]["get"]> = { ...init, baseUrl: "https://example.com", cache: "no-store" };
      await client.GET(path, own);
      await client.GET(path, { ...init });
      await client.GET(path, { ...init, baseUrl: "https://example.com" });
      await client.GET(path, { ...init, cache: "no-store", next: { revalidate: 60 } });
      const text = await client.GET(path, { ...init, parseAs: "text" });
      expectTypeOf(text.data).toEqualTypeOf<string | undefined>();
      const raw = Math.random() > 2;
      const maybe = await client.GET(path, { ...init, parseAs: raw ? "blob" : undefined });
      return maybe.data;
    }
    const data = await wrapper("/items/{id}", { params: { path: { id: 1 } } });
    expectTypeOf(data).toEqualTypeOf<Blob | { name: string } | undefined>();
  });

  test("required options are still required", async () => {
    // @ts-expect-error params are required
    await client.GET("/items/{id}");
    // @ts-expect-error path is required
    await client.GET("/items/{id}", { params: {} });
    // @ts-expect-error body is required
    await client.POST("/items", {});
  });

  test("parseAs still sets the type of data", async () => {
    const params = { path: { id: 1 } };
    const json = await client.GET("/items/{id}", { params });
    expectTypeOf(json.data).toEqualTypeOf<{ name: string } | undefined>();
    const text = await client.GET("/items/{id}", { params, parseAs: "text" });
    expectTypeOf(text.data).toEqualTypeOf<string | undefined>();
    const stream = await client.request("get", "/items/{id}", { params, parseAs: "stream" });
    expectTypeOf(stream.data).toEqualTypeOf<ReadableStream<Uint8Array<ArrayBuffer>> | null | undefined>();

    type Item = { name: string } | undefined;
    const absent = await client.GET("/items/{id}", { params, parseAs: undefined });
    expectTypeOf(absent.data).toEqualTypeOf<Item>();
    const declared: FetchOptions<paths["/items/{id}"]["get"]> = { params };
    expectTypeOf((await client.GET("/items/{id}", declared)).data).toEqualTypeOf<Item>();
    expectTypeOf((await client.GET("/items/{id}", { ...declared })).data).toEqualTypeOf<Item>();
    const maybeInit: MaybeOptionalInit<paths["/items/{id}"], "get"> = { params };
    expectTypeOf((await client.GET("/items/{id}", maybeInit)).data).toEqualTypeOf<Item>();

    // (any value: data may be any kind of body)
    const anyParseAs = await client.GET("/items/{id}", { params, parseAs: "text" as ParseAs });
    type AnyBody = string | ArrayBuffer | Blob | ReadableStream<Uint8Array<ArrayBuffer>> | null;
    expectTypeOf(anyParseAs.data).toEqualTypeOf<AnyBody | Item>();

    // (type arguments given by hand can’t infer parseAs)
    const explicit = await client.GET<"/items/{id}">("/items/{id}", { params, parseAs: "text" });
    expectTypeOf(explicit.data).toEqualTypeOf<Item>();

    // (if it might be undefined, the response might be parsed as JSON)
    const raw = Math.random() > 2;
    const maybe = await client.GET("/items/{id}", { params, parseAs: raw ? "text" : undefined });
    expectTypeOf(maybe.data).toEqualTypeOf<string | Item>();
    const optional: { params: typeof params; parseAs?: "text" } = { params };
    expectTypeOf((await client.GET("/items/{id}", optional)).data).toEqualTypeOf<string | Item>();
    const either = await client.GET("/items/{id}", { params, parseAs: raw ? "text" : "blob" });
    expectTypeOf(either.data).toEqualTypeOf<string | Blob | undefined>();
    const pathBased = await wrapAsPathBasedClient(client)["/items/{id}"].GET({ params, parseAs: "text" });
    expectTypeOf(pathBased.data).toEqualTypeOf<string | undefined>();

    const options = { params, parseAs: "blob" } as const;
    const blob = await client.GET("/items/{id}", options);
    expectTypeOf(blob.data).toEqualTypeOf<Blob | undefined>();
  });
});
