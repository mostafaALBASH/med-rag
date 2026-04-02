---
globs: "**/*.spec.ts"
---

When writing or editing test files:
- Mock all external APIs (openFDA, RxNorm, ChromaDB)
- Use jest.mock() for module mocking
- Test both success AND error paths
- Use descriptive test names: "should [action] when [condition]"
- Group related tests with describe blocks
