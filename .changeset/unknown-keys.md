---
"typehold-fetch": minor
---

Unknown keys in `params` and `body` are now type errors, so a misspelled query param or body field no longer slips through. As with any TypeScript object, this applies to object literals; fetch options the client doesn’t know (like Next.js’ `next`) are still accepted. Code that passes undeclared keys will get new type errors.

Two things to know when upgrading:

- The type parameters of the client methods changed. The second one is now the `parseAs` value, not the whole options type, so calls that pass type arguments by hand need updating.
- In a generic wrapper, write a spread that sets `parseAs` to a variable first (`const options = { ...init, parseAs: "text" as const }`). TypeScript can’t check it when it’s written inside the call.
