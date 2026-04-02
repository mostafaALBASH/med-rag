---
globs: "server/src/routes/**/*.ts"
---

When creating or editing API routes:
- Add swagger-jsdoc annotations above every route handler
- Validate request body with Zod schema
- Return { success: boolean, data?: T, error?: string }
- Log errors with Winston, never console.log
- Apply rate limiting to public endpoints
