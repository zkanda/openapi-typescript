---
"typehold-fetch": minor
---

`Blob`, `File`, `ArrayBuffer`, typed array, `URLSearchParams`, and `ReadableStream` bodies are sent as-is instead of as `{}`. Strings are no longer wrapped in quotes when `Content-Type` is set to a non-JSON type.
