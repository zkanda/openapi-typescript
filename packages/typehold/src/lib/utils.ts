import c from "ansi-colors";
import supportsColor from "supports-color";
import type { DiscriminatorObject, OpenAPI3, OpenAPITSOptions, ReferenceObject, SchemaObject } from "../types.js";
import { type Member, tsLiteral, tsPropertyIndex } from "./ts.js";

if (!supportsColor.stdout || supportsColor.stdout.hasBasic === false) {
  c.enabled = false;
}

const DEBUG_GROUPS: Record<string, c.StyleFunction | undefined> = {
  bundle: c.magentaBright,
  ts: c.blueBright,
};

export { c };

/** Escape a JSON Pointer segment */
export function escapePointer<T extends string | number>(fragment: T): T {
  if (typeof fragment === "number") {
    return fragment;
  }
  return fragment.replace(/~/g, "~0").replace(/\//g, "~1") as T;
}

/** Unescape a JSON Pointer segment */
export function unescapePointer(fragment: string): string {
  const unescaped = fragment.replace(/~1/g, "/").replace(/~0/g, "~");
  try {
    return decodeURIComponent(unescaped);
  } catch {
    return unescaped; // not percent-encoded, e.g. a property named "25%"
  }
}

/** Split a $ref into its URI (if any) and unescaped JSON Pointer segments */
export function parseRef(ref: string): { uri: string | null; pointer: string[] } {
  const [uri, pointer = ""] = ref.split("#/");
  return {
    uri: (uri.endsWith("#") ? uri.slice(0, -1) : uri) || null,
    pointer: pointer
      .split("/")
      .map(unescapePointer)
      .filter((p) => !!p),
  };
}

/** Given a discriminator object, get the property name */
export function createDiscriminatorProperty(discriminator: DiscriminatorObject, { path }: { path: string }): Member {
  // get the inferred propertyName value from the last section of the path (as the spec suggests to do)
  let value = parseRef(path).pointer.pop();
  // if mapping, and there’s a match, use this rather than the inferred name
  if (discriminator.mapping) {
    // Mapping value can either be a fully-qualified ref (#/components/schemas/XYZ) or a schema name (XYZ)
    const matchedValue = Object.entries(discriminator.mapping).find(
      ([, v]) => (!v.startsWith("#") && v === value) || (v.startsWith("#") && parseRef(v).pointer.pop() === value),
    );
    if (matchedValue) {
      value = matchedValue[0]; // why was this designed backwards!?
    }
  }
  return { name: tsPropertyIndex(discriminator.propertyName), type: tsLiteral(value) };
}

/** Create a $ref pointer (even from other $refs) */
export function createRef(parts: (number | string | undefined | null)[]): string {
  let pointer = "#";
  for (const part of parts) {
    if (part === undefined || part === null || part === "") {
      continue;
    }
    const maybeRef = parseRef(String(part)).pointer;
    if (maybeRef.length) {
      for (const refPart of maybeRef) {
        pointer += `/${escapePointer(refPart)}`;
      }
    } else {
      pointer += `/${escapePointer(part)}`;
    }
  }
  return pointer;
}

/** Print debug message (cribbed from the `debug` package, but without all the bells & whistles */
export function debug(msg: string, group?: string, time?: number) {
  if (
    process.env.DEBUG &&
    (!group ||
      process.env.DEBUG === "*" ||
      process.env.DEBUG === "typehold:*" ||
      process.env.DEBUG.toLocaleLowerCase() === `typehold:${group.toLocaleLowerCase()}`)
  ) {
    const groupColor = (group && DEBUG_GROUPS[group]) || c.whiteBright;
    const groupName = groupColor(`typehold:${group ?? "info"}`);
    let timeFormatted = "";
    if (typeof time === "number") {
      timeFormatted = c.green(` ${formatTime(time)} `);
    }
    // oxlint-disable-next-line no-console -- this is a CLI
    console.debug(`  ${c.bold(groupName)}${timeFormatted}${msg}`);
  }
}

/** Print error message */
export function error(msg: string) {
  // oxlint-disable-next-line no-console -- this is a CLI
  console.error(c.red(` ✘  ${msg}`));
}

/** Format a performance log in a friendly format */
export function formatTime(t: number) {
  if (typeof t === "number") {
    if (t < 1000) {
      return `${Math.round(10 * t) / 10}ms`;
    }
    if (t < 60000) {
      return `${Math.round(t / 100) / 10}s`;
    }
    return `${Math.round(t / 6000) / 10}m`;
  }
  return t;
}

/** Call Object.entries() and optionally filter deprecated entries */
export function getEntries<T>(
  obj: ArrayLike<T> | Record<string, T>,
  options?: {
    excludeDeprecated?: boolean;
  },
) {
  let entries = Object.entries(obj);
  if (options?.excludeDeprecated) {
    entries = entries.filter(([, v]) => !(v && typeof v === "object" && "deprecated" in v && v.deprecated));
  }
  return entries;
}

/** resolve a $ref in a schema */
export function resolveRef<T>(
  schema: any,
  $ref: string,
  { silent, visited = [] }: { silent: boolean; visited?: string[] },
): T | undefined {
  const { pointer } = parseRef($ref);
  if (!pointer.length) {
    return undefined;
  }
  let node = schema;
  for (const key of pointer) {
    if (node && typeof node === "object" && node[key]) {
      node = node[key];
    } else {
      warn(`Could not resolve $ref "${$ref}"`, silent);
      return undefined;
    }
  }

  // if this is also a $ref, keep tracing
  if (node && typeof node === "object" && node.$ref) {
    if (visited.includes(node.$ref)) {
      warn(`Could not resolve circular $ref "${$ref}"`, silent);
      return undefined;
    }
    return resolveRef(schema, node.$ref, {
      silent,
      visited: [...visited, node.$ref],
    });
  }

  return node;
}

function createDiscriminatorEnum(values: string[], prevSchema?: SchemaObject): SchemaObject {
  return {
    type: "string",
    enum: values,
    description: prevSchema?.description
      ? `${prevSchema.description} (enum property replaced by typehold)`
      : "discriminator enum property added by typehold",
  };
}

/** Adds or replaces the discriminator enum with the passed `values` in a schema defined by `ref` */
function patchDiscriminatorEnum(
  schema: SchemaObject,
  ref: string,
  values: string[],
  {
    discriminator,
    discriminatorRef,
    keepProperty,
  }: { discriminator: DiscriminatorObject; discriminatorRef: string; keepProperty: boolean },
  options: OpenAPITSOptions,
): boolean {
  const resolvedSchema = resolveRef<SchemaObject>(schema, ref, {
    silent: options.silent ?? false,
  });

  if (resolvedSchema?.allOf) {
    // if the schema is an allOf, we can append a new schema object to the allOf array
    resolvedSchema.allOf.push({
      type: "object",
      // discriminator enum properties always need to be required
      required: [discriminator.propertyName],
      properties: {
        [discriminator.propertyName]: createDiscriminatorEnum(values),
      },
    });

    return true;
  } else if (typeof resolvedSchema === "object" && "type" in resolvedSchema && resolvedSchema.type === "object") {
    // if the schema is an object, we can apply the discriminator enums to its properties
    if (!resolvedSchema.properties) {
      resolvedSchema.properties = {};
    }

    // discriminator enum properties always need to be required
    if (!resolvedSchema.required) {
      resolvedSchema.required = [discriminator.propertyName];
    } else if (!resolvedSchema.required.includes(discriminator.propertyName)) {
      resolvedSchema.required.push(discriminator.propertyName);
    }

    // add/replace the discriminator enum property
    if (keepProperty) {
      return true;
    }
    resolvedSchema.properties[discriminator.propertyName] = createDiscriminatorEnum(
      values,
      resolvedSchema.properties[discriminator.propertyName] as SchemaObject,
    );

    return true;
  }

  warn(
    `Discriminator mapping has an invalid schema (neither an object schema nor an allOf array): ${ref} => ${values.join(
      ", ",
    )} (Discriminator: ${discriminatorRef})`,
    options.silent,
  );

  return false;
}

/** Get the refs for a discriminator’s mapping as value → $ref (the spec also allows bare schema names) */
function getMapping(discriminator: DiscriminatorObject): [value: string, ref: string][] {
  return Object.entries(discriminator.mapping ?? {})
    .filter(([, ref]) => !!ref)
    .map(([value, ref]) => [value, /[#/.]/.test(ref) ? ref : createRef(["components", "schemas", ref])]);
}

/** Is this a oneOf/anyOf of schemas? (as opposed to one that only lists alternatives for `required`) */
function isUnion(schema: SchemaObject | undefined): boolean {
  return [...(schema?.oneOf ?? []), ...(schema?.anyOf ?? [])].some((item: any) =>
    item && typeof item === "object"
      ? (item.type && item.type !== "object") ||
        ["$ref", "properties", "allOf", "oneOf", "anyOf", "enum", "const"].some((key) => key in item)
      : item === true,
  );
}

/** Does this oneOf/anyOf include the schema at `ref`, directly or through other compositions? */
export function isInUnion(
  union: SchemaObject,
  ref: string,
  resolve: ($ref: string) => SchemaObject | undefined,
): boolean {
  const visited = new Set<string>();
  const search = (items: (SchemaObject | ReferenceObject)[]): boolean =>
    items.some((item) => {
      if (!item || typeof item !== "object") {
        return false; // boolean schema
      }
      let node: SchemaObject | undefined = item as SchemaObject;
      if ("$ref" in item) {
        if (item.$ref === ref) {
          return true;
        }
        if (visited.has(item.$ref)) {
          return false;
        }
        visited.add(item.$ref);
        node = resolve(item.$ref);
      }
      return !!node && search([...(node.oneOf ?? []), ...(node.anyOf ?? []), ...(node.allOf ?? [])]);
    });
  return search([...(union.oneOf ?? []), ...(union.anyOf ?? [])]);
}

/** Get the values a schema itself allows for a property (`undefined` if it doesn’t restrict them) */
function getDeclaredValues(
  schema: SchemaObject | undefined,
  property: string,
  resolve: ($ref: string) => SchemaObject | undefined,
  visited: string[] = [],
): unknown[] | undefined {
  const declared: unknown[][] = [];
  const { properties } = (schema ?? {}) as { properties?: Record<string, SchemaObject | ReferenceObject | boolean> };
  let propertySchema = properties?.[property];
  if (typeof propertySchema !== "object") {
    propertySchema = undefined; // boolean schema
  }
  if (propertySchema && "$ref" in propertySchema) {
    propertySchema = resolve(propertySchema.$ref);
  }
  if (propertySchema?.const !== undefined && propertySchema.const !== null) {
    declared.push([propertySchema.const]);
  } else if (Array.isArray(propertySchema?.enum)) {
    declared.push(propertySchema.enum.filter((value) => value !== null));
  }
  for (const item of schema?.allOf ?? []) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const $ref = "$ref" in item ? item.$ref : undefined;
    if ($ref && visited.includes($ref)) {
      continue;
    }
    const values = getDeclaredValues(
      $ref ? resolve($ref) : (item as SchemaObject),
      property,
      resolve,
      $ref ? [...visited, $ref] : visited,
    );
    if (values) {
      declared.push(values);
    }
  }
  if (!declared.length) {
    return undefined;
  }
  const values = declared.reduce((a, b) => a.filter((value) => b.includes(value)));
  return values.length ? values : undefined;
}

/**
 * Find the discriminators in a document, and write each one’s values into the schemas it tells apart.
 * - `objects`: the discriminator each schema has, or inherits through `allOf`
 * - `refsHandled`: the schemas that had their values written
 * - `propertiesHandled`: which properties those values were written to
 */
export function scanDiscriminators(schema: OpenAPI3, options: OpenAPITSOptions) {
  const resolve = ($ref: string) => resolveRef<SchemaObject>(schema, $ref, { silent: true });
  const objects: Record<string, DiscriminatorObject> = {};
  const refsHandled: string[] = [];
  const propertiesHandled: Record<string, string[]> = {};

  /** the schemas to write values to. `mapped` values come from a mapping; otherwise, it’s up to the schema */
  const targets = new Map<
    string,
    { ref: string; discriminator: DiscriminatorObject; discriminatorRef: string; mapped: Set<string> }
  >();
  function addTarget(ref: string, discriminator: DiscriminatorObject, discriminatorRef: string, mapped: string[]) {
    const key = `${ref} ${discriminator.propertyName}`;
    const target = targets.get(key) ?? { ref, discriminator, discriminatorRef, mapped: new Set() };
    for (const value of mapped) {
      target.mapped.add(value);
    }
    targets.set(key, target);
  }
  /** Add the members of a union, and of any unions inside it */
  function addMembers(
    union: SchemaObject,
    discriminator: DiscriminatorObject,
    discriminatorRef: string,
    visited = new Set(getMapping(discriminator).map(([, ref]) => ref)),
  ) {
    for (const item of [...(union.oneOf ?? []), ...(union.anyOf ?? [])]) {
      if (item && typeof item === "object" && "$ref" in item && !visited.has(item.$ref)) {
        visited.add(item.$ref);
        const member = resolve(item.$ref);
        if (member && isUnion(member)) {
          addMembers(member, discriminator, discriminatorRef, visited);
        } else {
          addTarget(item.$ref, discriminator, discriminatorRef, []);
        }
      }
    }
  }

  // 1. collect every discriminator, and the schemas in the oneOf next to it
  walk(schema, (obj, path) => {
    const discriminator = obj?.discriminator as DiscriminatorObject | undefined;
    if (!discriminator?.propertyName) {
      return;
    }
    const ref = createRef(path);
    objects[ref] = discriminator;

    if (Array.isArray(obj.oneOf)) {
      addMembers(obj as SchemaObject, discriminator, ref);
      for (const [value, mappedRef] of getMapping(discriminator)) {
        addTarget(mappedRef, discriminator, ref, [value]);
      }
    }
  });

  // 2. collect the schemas that inherit a discriminator through allOf
  const own = { ...objects };
  type Inherited = { discriminator: DiscriminatorObject; parentRef: string };
  function getInherited(ref: string, allOf: (SchemaObject | ReferenceObject)[], visited: string[] = []): Inherited[] {
    const inherited: Inherited[] = [];
    for (const item of allOf) {
      if (!item || typeof item !== "object") {
        continue;
      }
      if (!("$ref" in item)) {
        if (item.discriminator?.propertyName) {
          inherited.push({ discriminator: item.discriminator, parentRef: ref });
        }
        continue;
      }
      const parentRef = item.$ref;
      const parent = resolve(parentRef);
      if (!parent || visited.includes(parentRef)) {
        continue;
      }
      const discriminators = getInherited(parentRef, parent.allOf ?? [], [...visited, parentRef]).map(
        ({ discriminator }) => discriminator,
      );
      if (own[parentRef]) {
        discriminators.unshift(own[parentRef]);
      }
      for (const discriminator of discriminators) {
        // a union isn’t a parent: extending it keeps the values of its members (unless this is one of them)
        if (
          !isUnion(parent) ||
          isInUnion(parent, ref, resolve) ||
          getMapping(discriminator).some(([, mappedRef]) => mappedRef === ref)
        ) {
          inherited.push({ discriminator, parentRef });
        }
      }
    }
    return inherited;
  }
  const unmapped: ({ ref: string } & Inherited)[] = [];
  walk(schema, (obj, path) => {
    // only a named schema can stand for a discriminator value
    const isNamedSchema = path.length === 3 && path[0] === "components" && path[1] === "schemas";
    if (!isNamedSchema || !Array.isArray(obj?.allOf)) {
      return;
    }
    const ref = createRef(path);
    for (const { discriminator, parentRef } of getInherited(ref, obj.allOf)) {
      objects[ref] ??= { ...discriminator };
      const mapped = getMapping(discriminator)
        .filter(([, mappedRef]) => mappedRef === ref)
        .map(([value]) => value);
      const declared = getDeclaredValues(obj as SchemaObject, discriminator.propertyName, resolve);
      if (
        mapped.length ||
        (declared && !declared.includes(path[2])) ||
        objects[ref].propertyName !== discriminator.propertyName
      ) {
        addTarget(ref, discriminator, parentRef, mapped);
      } else {
        unmapped.push({ ref, discriminator, parentRef });
      }
    }
  });
  // createDiscriminatorProperty() adds the schema name as the value, but only to schemas that get no other values
  const targetRefs = new Set([...targets.values()].map(({ ref }) => ref));
  for (const { ref, discriminator, parentRef } of unmapped) {
    if (targetRefs.has(ref)) {
      addTarget(ref, discriminator, parentRef, []);
    }
  }

  // 3. decide on all values before writing any, so they don’t depend on the order of schemas
  const patches = [...targets.values()].map((target) => {
    const { ref, discriminator, mapped } = target;
    if (mapped.size) {
      return { ...target, values: [...mapped], keepProperty: false };
    }
    const resolved = resolve(ref);
    const name = parseRef(ref).pointer.pop();
    if (!name) {
      return undefined;
    }
    // without a mapping the value is the schema name, unless the schema says that can’t be
    const declared = getDeclaredValues(resolved, discriminator.propertyName, resolve);
    return declared && !declared.includes(name)
      ? { ...target, values: declared as string[], keepProperty: true }
      : { ...target, values: [name], keepProperty: false };
  });
  for (const patch of patches) {
    if (patch && patchDiscriminatorEnum(schema as unknown as SchemaObject, patch.ref, patch.values, patch, options)) {
      propertiesHandled[patch.ref] ??= [];
      propertiesHandled[patch.ref].push(patch.discriminator.propertyName);
      if (!refsHandled.includes(patch.ref)) {
        refsHandled.push(patch.ref);
      }
    }
  }

  return { objects, refsHandled, propertiesHandled };
}

/** Walk through any JSON-serializable (i.e. non-circular) object */
export function walk(
  obj: unknown,
  cb: (value: Record<string, unknown>, path: (string | number)[]) => void,
  path: (string | number)[] = [],
): void {
  if (!obj || typeof obj !== "object") {
    return;
  }
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      walk(obj[i], cb, path.concat(i));
    }
    return;
  }
  cb(obj as Record<string, unknown>, path);
  for (const k of Object.keys(obj)) {
    walk((obj as Record<string, unknown>)[k], cb, path.concat(k));
  }
}

/** Print warning message */
export function warn(msg: string, silent = false) {
  if (!silent) {
    // oxlint-disable-next-line no-console -- this is a CLI
    console.warn(c.yellow(` ⚠  ${msg}`));
  }
}
