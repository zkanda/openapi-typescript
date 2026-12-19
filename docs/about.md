---
title: About Typehold
description: Where Typehold comes from, and its goals
---

<script setup>
  import Contributors from './.vitepress/theme/Contributors.vue'
  import data from './data/contributors.json';
</script>

# About Typehold

Typehold continues [openapi-typescript](https://github.com/openapi-ts/openapi-typescript), created by [Drew Powers](https://github.com/drwpow) and no longer maintained. It is an independent project, maintained by [@zkanda](https://github.com/zkanda).

## Project goals

### typehold

1. Support converting any valid OpenAPI schema to TypeScript types, no matter how complicated.
1. Generated types should be statically-analyzable and runtime-free.
1. Generated types should match your original schema as closely as possible, preserving original capitalization, etc.
1. Typegen only needs Node.js to run (no Java, Python, etc.) and works in any environment.
1. Support fetching OpenAPI schemas from files as well as local and remote servers.

### typehold-fetch

1. Types should be strict and inferred automatically from OpenAPI schemas with the absolute minimum number of generics needed.
2. Respect the native Fetch API while reducing boilerplate (such as `await res.json()`).
3. Be as light and performant as possible.

## Thanks

Typehold is built on the work of the 100+ people who contributed to openapi-typescript:

<Contributors :contributors="[...data.maintainers, ...data.contributors]" />
