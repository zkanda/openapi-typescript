---
"typehold-helpers": patch
"typehold-fetch": patch
---

When an operation declares no 2XX response, `data` now has the type of its `default` response instead of `never`. With no 2XX declared, a successful response can only be the `default` one.
