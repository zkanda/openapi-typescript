---
"typehold": major
"typehold-fetch": minor
"typehold-helpers": minor
---

Rename to Typehold: `@zkanda/openapi-typescript` → `typehold`, `@zkanda/openapi-fetch` → `typehold-fetch`, `@zkanda/openapi-typescript-helpers` → `typehold-helpers`. Update installs and imports. The CLI command is now `typehold`; `openapi-typescript` still works as an alias. Comments in generated files now say `typehold`, so regenerate once if you use `--check`. Debug output is enabled with `DEBUG=typehold:*`.
