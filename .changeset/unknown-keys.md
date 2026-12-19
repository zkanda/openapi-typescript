---
"typehold-fetch": minor
---

Unknown keys in the request options are now type errors, so a misspelled option, query param or body field no longer slips through. As with any TypeScript object, this applies to object literals. Code that passes undeclared keys will get new type errors.

A fetch option that isn’t part of the standard is accepted once it’s declared on the global `RequestInit` interface. Next.js already does that for `next`. For your own:

```ts
declare global {
  interface RequestInit {
    dispatcher?: Dispatcher;
  }
}
```

The same goes for a custom property you attach to the request for your middleware to read.

When upgrading: the type parameters of the client methods changed. The second one is now the `parseAs` value, not the whole options type, so calls that pass type arguments by hand need updating.
