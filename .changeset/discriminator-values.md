---
"typehold": minor
---

Discriminators now use the right values. Without a `mapping`, a schema’s own `enum` or `const` is kept instead of being replaced by the schema’s name. Properties and response bodies that use `allOf` no longer get their own name as the value, and a schema in several discriminators no longer ends up as `never`. Unions inside unions and schemas with several discriminators get all their values too.
