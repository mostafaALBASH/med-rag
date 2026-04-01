---
name: ci-cd
description: Create and modify CI/CD pipelines, GitHub Actions workflows, and deployment configurations. Use when the user mentions CI, CD, deployment, GitHub Actions, Docker, or automated testing pipelines.
---

# CI/CD Conventions

## GitHub Actions
- All workflows in `.github/workflows/`
- Use `npx @anthropic-ai/claude-code -p` (print mode) for non-interactive CI — without `-p`, jobs hang
- Run server tests, client tests, and E2E tests in parallel jobs
- Use conventional commits enforced by commitlint

## Workflow Template
```yaml
name: CI
on: [push, pull_request]
jobs:
  server-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci --workspace=server
      - run: npm test --workspace=server -- --coverage

  client-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci --workspace=client
      - run: npx ng test --no-watch --code-coverage

  e2e-tests:
    runs-on: ubuntu-latest
    needs: [server-tests, client-tests]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run e2e
```

## Key Notes
- The `-p` flag on Claude Code = non-interactive print mode. Without it, CI jobs hang waiting for stdin.
- ChromaDB requires a running instance — use Docker Compose in CI for integration tests
- Embed model downloads are cached between runs using `actions/cache` on `~/.cache/huggingface`
