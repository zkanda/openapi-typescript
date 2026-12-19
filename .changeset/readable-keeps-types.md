---
"typehold-helpers": patch
"typehold-fetch": patch
---

`Readable` and `Writable` (used for all `typehold-fetch` request and response types) no longer break tuples, readonly arrays, `Date`, `Blob`, branded types, and optional `null` properties.
