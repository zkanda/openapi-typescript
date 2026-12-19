---
"typehold": minor
---

`prefixItems` tuples now allow the items that may follow them. `items` gives their type: `[string, string, ...number[]]`. Without `items` they can be anything: `[string, ...unknown[]]`. To get a closed tuple like before, add `items: false` (or `unevaluatedItems: false`) to the schema.

`--check` now says so when the output file doesn’t exist, instead of printing a raw file-system error.
