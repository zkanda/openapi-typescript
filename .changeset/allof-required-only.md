---
"typehold": minor
---

An `allOf` item with no properties no longer adds `Record<string, never>`, which made every property unusable. If it lists `required`, that now applies to the other items.
