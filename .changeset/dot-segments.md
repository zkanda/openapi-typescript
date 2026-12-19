---
"typehold-fetch": minor
---

Path params that would form a `.` or `..` segment now throw an error. They used to send the request to a different path.
