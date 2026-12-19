---
"typehold-fetch": minor
---

Unknown keys in `params` and `body` are now type errors, so a misspelled query param or body field no longer slips through. As with any TypeScript object, this applies to object literals; fetch options the client doesn’t know (like Next.js’ `next`) are still accepted. Code that passes undeclared keys will get new type errors.
