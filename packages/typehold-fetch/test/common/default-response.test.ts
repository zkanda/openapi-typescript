import { describe, expect, expectTypeOf, test } from "vite-plus/test";
import { createObservedClient } from "../helpers.js";

type Json<T> = { headers: {}; content: { "application/json": T } };
type NoParams = { query?: never; header?: never; path?: never; cookie?: never };
type Operation<Responses> = { parameters: NoParams; requestBody?: never; responses: Responses };
type Version = { version: string };
type Problem = { message: string };

interface paths {
  "/default-only": { get: Operation<{ default: Json<Version> }> };
  "/ok-and-default": { get: Operation<{ 200: Json<Version>; default: Json<Problem> }> };
  "/error-and-default": { get: Operation<{ 404: Json<Problem>; default: Json<Version> }> };
  "/error-only": { get: Operation<{ 404: Json<Problem> }> };
}

describe("the default response", () => {
  test("is the successful one when no 2XX response is declared", async () => {
    const client = createObservedClient<paths>({}, async () => Response.json({ version: "1" }));
    const { data, error } = await client.GET("/default-only");
    expectTypeOf(data).toEqualTypeOf<Version | undefined>();
    expectTypeOf(error).toEqualTypeOf<Version | undefined>();
    expect(data).toEqual({ version: "1" });

    const mixed = await client.GET("/error-and-default");
    expectTypeOf(mixed.data).toEqualTypeOf<Version | undefined>();
    expectTypeOf(mixed.error).toEqualTypeOf<Problem | Version | undefined>();
  });

  test("is an error when a 2XX response is declared", async () => {
    const client = createObservedClient<paths>({}, async () => Response.json({ version: "1" }));
    const { data, error } = await client.GET("/ok-and-default");
    expectTypeOf(data).toEqualTypeOf<Version | undefined>();
    expectTypeOf(error).toEqualTypeOf<Problem | undefined>();
  });

  test("no 2XX and no default leaves data without a type", async () => {
    const client = createObservedClient<paths>({}, async () => Response.json({}));
    const { data } = await client.GET("/error-only");
    expectTypeOf(data).toEqualTypeOf<undefined>();
  });
});
