import { fileURLToPath } from "node:url";
import openapiTS, { type OpenAPITSOptions } from "../src/index.js";
import type { TestCase } from "./test-helpers.js";

describe("3.1 discriminators", () => {
  const tests: TestCase<any, OpenAPITSOptions>[] = [
    [
      "allOf > mapping",
      {
        given: {
          openapi: "3.1",
          info: { title: "test", version: "1.0" },
          components: {
            schemas: {
              Pet: {
                type: "object",
                required: ["petType"],
                properties: { petType: { type: "string" } },
                discriminator: {
                  propertyName: "petType",
                  mapping: {
                    dog: "#/components/schemas/Dog",
                    poodle: "#/components/schemas/Dog",
                  },
                },
              },
              Cat: {
                allOf: [{ $ref: "#/components/schemas/Pet" }],
              },
              Dog: {
                allOf: [
                  { $ref: "#/components/schemas/Pet" },
                  {
                    type: "object",
                    properties: { bark: { type: "string" } },
                  },
                ],
              },
              Lizard: {
                // mix of object + allOf
                type: "object",
                properties: {
                  lovesRocks: { type: "boolean" },
                },
                allOf: [{ $ref: "#/components/schemas/Pet" }],
              },
              LizardDog: {
                allOf: [{ $ref: "#/components/schemas/Dog" }, { $ref: "#/components/schemas/Lizard" }],
              },
              AnimalSighting: {
                oneOf: [
                  {
                    $ref: "#/components/schemas/Cat",
                  },
                  {
                    $ref: "#/components/schemas/Dog",
                  },
                  {
                    $ref: "#/components/schemas/Lizard",
                  },
                ],
              },
              Beast: {
                anyOf: [
                  {
                    $ref: "#/components/schemas/Cat",
                  },
                  {
                    $ref: "#/components/schemas/Dog",
                  },
                  {
                    $ref: "#/components/schemas/Lizard",
                  },
                ],
              },
            },
          },
        },
        want: `export type paths = Record<string, never>;
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Pet: {
            petType: string;
        };
        Cat: {
            petType: "Cat";
        } & Omit<components["schemas"]["Pet"], "petType">;
        Dog: Omit<components["schemas"]["Pet"], "petType"> & {
            bark?: string;
        } & {
            /**
             * @description discriminator enum property added by typehold
             * @enum {string}
             */
            petType: "dog" | "poodle";
        };
        Lizard: {
            petType: "Lizard";
            lovesRocks?: boolean;
        } & Omit<components["schemas"]["Pet"], "petType">;
        LizardDog: {
            petType: "LizardDog";
        } & (Omit<components["schemas"]["Dog"], "petType"> & Omit<components["schemas"]["Lizard"], "petType">);
        AnimalSighting: components["schemas"]["Cat"] | components["schemas"]["Dog"] | components["schemas"]["Lizard"];
        Beast: components["schemas"]["Cat"] | components["schemas"]["Dog"] | components["schemas"]["Lizard"];
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;`,
        // options: DEFAULT_OPTIONS,
      },
    ],
    [
      "allOf > no mapping",
      {
        given: {
          openapi: "3.1",
          info: { title: "test", version: "1.0" },
          components: {
            schemas: {
              Pet: {
                type: "object",
                required: ["petType"],
                properties: { petType: { type: "string" } },
                discriminator: {
                  propertyName: "petType",
                },
              },
              Cat: {
                allOf: [{ $ref: "#/components/schemas/Pet" }],
              },
              Dog: {
                allOf: [
                  { $ref: "#/components/schemas/Pet" },
                  {
                    type: "object",
                    properties: { bark: { type: "string" } },
                  },
                ],
              },
              Lizard: {
                type: "object",
                properties: {
                  lovesRocks: { type: "boolean" },
                },
                allOf: [{ $ref: "#/components/schemas/Pet" }],
              },
            },
          },
        },
        want: `export type paths = Record<string, never>;
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Pet: {
            petType: string;
        };
        Cat: {
            petType: "Cat";
        } & Omit<components["schemas"]["Pet"], "petType">;
        Dog: {
            petType: "Dog";
        } & (Omit<components["schemas"]["Pet"], "petType"> & {
            bark?: string;
        });
        Lizard: {
            petType: "Lizard";
            lovesRocks?: boolean;
        } & Omit<components["schemas"]["Pet"], "petType">;
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;`,
        // options: DEFAULT_OPTIONS,
      },
    ],
    [
      "allOf > inline inheritance",
      {
        given: {
          openapi: "3.1",
          info: { title: "test", version: "1.0" },
          components: {
            schemas: {
              Cat: {
                allOf: [
                  {
                    type: "object",
                    required: ["name", "petType"],
                    properties: {
                      name: { type: "string" },
                      petType: { type: "string" },
                    },
                    discriminator: {
                      propertyName: "petType",
                    },
                  },
                ],
              },
            },
          },
        },
        want: `export type paths = Record<string, never>;
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Cat: {
            petType: "Cat";
        } & Omit<{
            name: string;
            petType: string;
        }, "petType">;
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;`,
        // options: DEFAULT_OPTIONS,
      },
    ],
    [
      "oneOf > implicit mapping",
      {
        given: {
          openapi: "3.1",
          info: { title: "test", version: "1.0" },
          components: {
            schemas: {
              Pet: {
                type: "object", // note: this is “wrong” but added because this should be ignored (fixes a bug)
                required: ["petType"],
                oneOf: [
                  { $ref: "#/components/schemas/Cat" },
                  { $ref: "#/components/schemas/Dog" },
                  { $ref: "#/components/schemas/Lizard" },
                ],
                discriminator: {
                  propertyName: "petType",
                  mapping: {
                    dog: "#/components/schemas/Dog",
                  },
                },
              } as any,
              Cat: {
                type: "object",
                properties: {
                  name: { type: "string" },
                },
                required: ["petType"],
              },
              Dog: {
                type: "object",
                properties: { bark: { type: "string" } },
                required: ["petType"],
              },
              Lizard: {
                type: "object",
                properties: {
                  lovesRocks: { type: "boolean" },
                },
                required: ["petType"],
              },
            },
          },
        },
        want: `export type paths = Record<string, never>;
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Pet: components["schemas"]["Cat"] | components["schemas"]["Dog"] | components["schemas"]["Lizard"];
        Cat: {
            name?: string;
            /**
             * @description discriminator enum property added by typehold
             * @enum {string}
             */
            petType: "Cat";
        };
        Dog: {
            bark?: string;
            /**
             * @description discriminator enum property added by typehold
             * @enum {string}
             */
            petType: "dog";
        };
        Lizard: {
            lovesRocks?: boolean;
            /**
             * @description discriminator enum property added by typehold
             * @enum {string}
             */
            petType: "Lizard";
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;`,
        // options: DEFAULT_OPTIONS,
      },
    ],
    [
      "oneOf > explicit mapping > replace discriminator enum",
      {
        given: {
          openapi: "3.1.0",
          info: {
            title: "test",
            version: 1,
          },
          paths: {
            "/endpoint": {
              get: {
                responses: {
                  "200": {
                    description: "OK",
                    content: {
                      "application/json": {
                        schema: {
                          oneOf: [
                            {
                              $ref: "#/components/schemas/simpleObject",
                            },
                            {
                              $ref: "#/components/schemas/complexObject",
                            },
                          ],
                          discriminator: {
                            propertyName: "type",
                            mapping: {
                              simple: "#/components/schemas/simpleObject",
                              complex: "#/components/schemas/complexObject",
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          components: {
            schemas: {
              simpleObject: {
                type: "object",
                required: ["type"],
                properties: {
                  type: {
                    $ref: "#/components/schemas/type",
                  },
                  simple: {
                    type: "boolean",
                  },
                },
              },
              complexObject: {
                type: "object",
                required: ["type"],
                properties: {
                  type: {
                    $ref: "#/components/schemas/type",
                  },
                  complex: {
                    type: "boolean",
                  },
                },
              },
              type: {
                type: "string",
                enum: ["simple", "complex"],
              },
            },
          },
        },
        want: `export interface paths {
    "/endpoint": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["simpleObject"] | components["schemas"]["complexObject"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        simpleObject: {
            /**
             * @description discriminator enum property added by typehold
             * @enum {string}
             */
            type: "simple";
            simple?: boolean;
        };
        complexObject: {
            /**
             * @description discriminator enum property added by typehold
             * @enum {string}
             */
            type: "complex";
            complex?: boolean;
        };
        /** @enum {string} */
        type: "simple" | "complex";
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;`,
      },
    ],
    [
      "oneOf > explicit mapping > append enum in allOf",
      {
        given: {
          openapi: "3.1.0",
          info: {
            title: "test",
            version: 1,
          },
          paths: {
            "/endpoint": {
              get: {
                responses: {
                  "200": {
                    description: "OK",
                    content: {
                      "application/json": {
                        schema: {
                          oneOf: [
                            {
                              $ref: "#/components/schemas/simpleObject",
                            },
                            {
                              $ref: "#/components/schemas/complexObject",
                            },
                          ],
                          discriminator: {
                            propertyName: "type",
                            mapping: {
                              simple: "#/components/schemas/simpleObject",
                              complex: "#/components/schemas/complexObject",
                              // special case for different enum value but using the same schema as 'complex'
                              tooComplex: "#/components/schemas/complexObject",
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          components: {
            schemas: {
              baseObject: {
                type: "object",
                required: ["type"],
                properties: {
                  type: {
                    $ref: "#/components/schemas/type",
                  },
                },
              },
              simpleObject: {
                allOf: [
                  {
                    $ref: "#/components/schemas/baseObject",
                  },
                  {
                    type: "object",
                    properties: {
                      simple: {
                        type: "boolean",
                      },
                    },
                  },
                ],
              },
              complexObject: {
                allOf: [
                  {
                    $ref: "#/components/schemas/baseObject",
                  },
                  {
                    type: "object",
                    properties: {
                      complex: {
                        type: "boolean",
                      },
                    },
                  },
                ],
              },
              type: {
                type: "string",
                enum: ["simple", "complex", "tooComplex"],
              },
            },
          },
        },
        want: `export interface paths {
    "/endpoint": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["simpleObject"] | components["schemas"]["complexObject"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        baseObject: {
            type: components["schemas"]["type"];
        };
        simpleObject: components["schemas"]["baseObject"] & {
            simple?: boolean;
        } & {
            /**
             * @description discriminator enum property added by typehold
             * @enum {string}
             */
            type: "simple";
        };
        complexObject: components["schemas"]["baseObject"] & {
            complex?: boolean;
        } & {
            /**
             * @description discriminator enum property added by typehold
             * @enum {string}
             */
            type: "complex" | "tooComplex";
        };
        /** @enum {string} */
        type: "simple" | "complex" | "tooComplex";
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;`,
      },
    ],
  ];

  for (const [testName, { given, want, options, ci }] of tests) {
    test.skipIf(ci?.skipIf)(
      testName,
      async () => {
        const result = await openapiTS(given, options);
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

describe("discriminator values", () => {
  const string = { type: "string" };
  const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
  const object = (properties: Record<string, unknown>, required?: string[]) => ({
    type: "object",
    properties,
    ...(required && { required }),
  });

  /** Generate types for some schemas, without comments and with $refs shortened to <Name> */
  async function generate(schemas: Record<string, unknown>) {
    const result = await openapiTS({
      openapi: "3.0.3",
      info: { title: "test", version: "1.0" },
      paths: {},
      components: { schemas },
    } as any);
    const [, types] = result.match(/^    schemas: \{\n([\s\S]*?)\n    \};/m) ?? [];
    return types
      ?.replace(/\/\*\*[\s\S]*?\*\/\s*/g, "")
      .replace(/components\["schemas"\]\["(\w+)"\]/g, "<$1>")
      .replace(/\s+/g, " ")
      .trim();
  }

  test("oneOf without mapping keeps the values schemas declare", async () => {
    const types = await generate({
      Post: { oneOf: [ref("Text"), ref("Quote")], discriminator: { propertyName: "kind" } },
      Text: object({ kind: { type: "string", enum: ["text"] } }, ["kind"]),
      Quote: object({ kind: { type: "string", enum: ["quote"] } }),
    });
    expect(types).toBe('Post: <Text> | <Quote>; Text: { kind: "text"; }; Quote: { kind: "quote"; };');
  });

  test("allOf without mapping keeps the values schemas declare", async () => {
    const types = await generate({
      Pet: {
        ...object({ type: { type: "string", enum: ["cat", "dog"] } }, ["type"]),
        discriminator: { propertyName: "type" },
      },
      Cat: { allOf: [ref("Pet"), object({ type: { type: "string", enum: ["cat"] } })] },
    });
    expect(types).toBe(
      'Pet: { type: "cat" | "dog"; }; Cat: Omit<<Pet>, "type"> & { type?: "cat"; } & { type: "cat"; };',
    );
  });

  test("allOf of a union keeps the values of its members", async () => {
    const types = await generate({
      Pet: {
        oneOf: [ref("Cat"), ref("Dog")],
        discriminator: {
          propertyName: "type",
          mapping: { cat: "#/components/schemas/Cat", dog: "#/components/schemas/Dog" },
        },
      },
      NamedPet: { allOf: [ref("Pet")], properties: { name: string } },
      Cat: object({}),
      Dog: object({}),
    });
    expect(types).toBe(
      'Pet: <Cat> | <Dog>; NamedPet: { name?: string; } & <Pet>; Cat: { type: "cat"; }; Dog: { type: "dog"; };',
    );
  });

  test("a property doesn’t get its own name as the value", async () => {
    const types = await generate({
      Pet: { ...object({ type: string }, ["type"]), discriminator: { propertyName: "type" } },
      Owner: object({ pet: { description: "Their pet", allOf: [ref("Pet")] } }),
    });
    expect(types).toBe("Pet: { type: string; }; Owner: { pet?: <Pet>; };");
  });

  test("a mapping wins over the schema name, wherever it is", async () => {
    const types = await generate({
      Pet: {
        ...object({ type: string }, ["type"]),
        discriminator: { propertyName: "type", mapping: { cat: "#/components/schemas/Cat" } },
      },
      Cat: { allOf: [ref("Pet")] },
      Owner: object({ pet: { oneOf: [ref("Cat")], discriminator: { propertyName: "type" } } }),
    });
    expect(types).toBe('Pet: { type: string; }; Cat: Omit<<Pet>, "type"> & { type: "cat"; }; Owner: { pet?: <Cat>; };');
  });

  test("a mapping can use schema names", async () => {
    const types = await generate({
      Pet: { oneOf: [ref("Cat")], discriminator: { propertyName: "type", mapping: { cat: "Cat" } } },
      Cat: object({}),
    });
    expect(types).toBe('Pet: <Cat>; Cat: { type: "cat"; };');
  });

  test("inheritance doesn’t depend on the order of schemas or allOf", async () => {
    const types = await generate({
      APoodle: { allOf: [ref("Named"), ref("Dog")] },
      Dog: { allOf: [ref("Pet")] },
      Named: object({ name: string }),
      Pet: {
        ...object({ type: string }, ["type"]),
        discriminator: { propertyName: "type", mapping: { poodle: "#/components/schemas/APoodle" } },
      },
    });
    expect(types).toBe(
      'APoodle: <Named> & Omit<<Dog>, "type"> & { type: "poodle"; }; ' +
        'Dog: { type: "Dog"; } & Omit<<Pet>, "type">; Named: { name?: string; }; Pet: { type: string; };',
    );
  });

  test("a discriminator doesn’t remove required properties", async () => {
    const types = await generate({
      CatProps: object({ kittens: { type: "number" } }),
      Cat: { type: "object", required: ["kittens"], allOf: [ref("CatProps")] },
      Update: {
        oneOf: [ref("CatProps")],
        discriminator: { propertyName: "sound", mapping: { meow: "#/components/schemas/CatProps" } },
      },
    });
    expect(types).toBe(
      'CatProps: { kittens?: number; sound: "meow"; }; Cat: WithRequired<<CatProps>, "kittens">; Update: <CatProps>;',
    );
  });

  // (these are also type-checked, which fails on circular types)
  test("members that extend their own union aren’t circular", async () => {
    const types = await generate({
      Source: {
        ...object({ type: string, id: string }, ["type"]),
        oneOf: [ref("Cloud")],
        discriminator: { propertyName: "type", mapping: { CLOUD: "#/components/schemas/Cloud" } },
      },
      Cloud: { type: "object", allOf: [ref("Source"), object({ region: string })] },
    });
    expect(types).toBe(
      "Source: { type: string; id?: string; } & <Cloud>; " +
        'Cloud: Omit<{ type: string; id?: string; }, "type"> & { region?: string; } & { type: "CLOUD"; };',
    );
  });

  test("members that extend their own union through another schema aren’t circular", async () => {
    const types = await generate({
      Union: { ...object({ id: string }), oneOf: [ref("Member")] },
      Base: { allOf: [ref("Union"), object({ base: string })] },
      Member: { allOf: [ref("Base"), object({ member: string })] },
    });
    expect(types).toBe(
      "Union: { id?: string; } & <Member>; Base: { id?: string; } & { base?: string; }; " +
        "Member: <Base> & { member?: string; };",
    );
  });

  test("a schema can extend several parents with discriminators", async () => {
    const parent = (property: string, mapping?: Record<string, string>) => ({
      ...object({ [property]: string }, [property]),
      discriminator: { propertyName: property, ...(mapping && { mapping }) },
    });
    const types = await generate({
      A: parent("type", { cat: "Cat", kitten: "Kitten" }),
      B: parent("kind"),
      Cat: { allOf: [ref("A"), ref("B")] },
      Kitten: { allOf: [ref("Cat")] },
    });
    expect(types).toBe(
      "A: { type: string; }; B: { kind: string; }; " +
        'Cat: Omit<<A>, "type"> & Omit<<B>, "kind"> & { type: "cat"; } & { kind: "Cat"; }; ' +
        'Kitten: Omit<<Cat>, "type" | "kind"> & { type: "kitten"; } & { kind: "Kitten"; };',
    );
  });

  test("a member can extend another member", async () => {
    const types = await generate({
      Pet: { oneOf: [ref("Dog"), ref("Poodle")], discriminator: { propertyName: "type" } },
      Dog: object({}),
      Poodle: { allOf: [ref("Dog")] },
    });
    expect(types).toBe(
      'Pet: <Dog> | <Poodle>; Dog: { type: "Dog"; }; Poodle: Omit<<Dog>, "type"> & { type: "Poodle"; };',
    );
  });

  test("maps of their own union keep the union", async () => {
    const item = { allOf: [ref("Value"), object({ extra: string })] };
    const types = await generate({
      Value: { oneOf: [ref("Map"), string] },
      Map: { type: "object", additionalProperties: item },
    });
    expect(types).toBe("Value: <Map> | string; Map: { [key: string]: <Value> & { extra?: string; }; };");
  });

  test("a oneOf that only lists required properties isn’t a union", async () => {
    const oneOf = [{ required: ["a"] }, { required: ["b"] }];
    const types = await generate({
      Pet: { ...object({ type: string }, ["type"]), oneOf, discriminator: { propertyName: "type" } },
      Cat: { allOf: [ref("Pet")] },
      Union: { oneOf: [ref("Member")], discriminator: { propertyName: "kind" } },
      Member: { ...object({}), oneOf },
    });
    expect(types).toContain('Cat: { type: "Cat"; } & Omit<<Pet>, "type">;');
    expect(types).toContain('Member: { kind: "Member"; }');
  });

  test("boolean schemas", async () => {
    const types = await generate({
      Pet: { oneOf: [ref("Cat")], discriminator: { propertyName: "type" } },
      Cat: object({ type: true }),
      Any: { anyOf: [true, ref("Cat")] },
      Extended: { allOf: [ref("Any"), object({ name: string })] },
    });
    expect(types).toBe(
      'Pet: <Cat>; Cat: { type: "Cat"; }; Any: unknown | <Cat>; Extended: <Any> & { name?: string; };',
    );
  });

  test("unions inside unions", async () => {
    const types = await generate({
      Pet: { oneOf: [ref("Canine"), ref("Cat")], discriminator: { propertyName: "type" } },
      Canine: { oneOf: [ref("Dog"), ref("Wolf")] },
      Cat: object({ type: string }),
      Dog: object({ type: string }),
      Wolf: object({ type: string }),
    });
    expect(types).toBe(
      'Pet: <Canine> | <Cat>; Canine: <Dog> | <Wolf>; Cat: { type: "Cat"; }; ' +
        'Dog: { type: "Dog"; }; Wolf: { type: "Wolf"; };',
    );
  });
});
