---
"typehold": minor
---

CLI flags can now come before the schema. `typehold --additional-properties api.yaml` used to wait for stdin forever. Unknown flags, including ones removed in 8.0, are now an error instead of being ignored.
