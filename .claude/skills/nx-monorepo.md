# NX Monorepo

## Trigger
Activate when: setting up NX workspace, creating apps or libs, configuring module boundaries, running affected commands, configuring caching, managing tsconfig paths, or discussing monorepo architecture.

## Core Patterns

### 1. Workspace Setup
```bash
npx create-nx-workspace@latest med-rag \
  --preset=empty \
  --pm=npm \
  --nxCloud=skip
```

### 2. App vs Lib Mental Model
- **Apps** (`apps/`): Deployable units. Thin — they wire together libs. Never contain reusable business logic.
- **Libs** (`libs/`): Where ALL code lives. Four categories:
  - `shared/` — No app-specific logic. Used by multiple apps and libs.
  - `feat/` — Feature modules (chat, auth). Used by ONE app typically.
  - `data-access/` — HTTP services, NgRx state, API interfaces.
  - `ui/` — Presentational components only (no business logic, no HTTP).

### 3. Generate Apps and Libs
```bash
# Angular app with SSR + Jest + Cypress
nx g @nx/angular:app web --style=scss --routing --ssr --standalone --unitTestRunner=jest --e2eTestRunner=cypress

# Express app
nx g @nx/express:app rag-api --unitTestRunner=jest

# Shared TypeScript lib (CJS output for Node.js consumers)
nx g @nx/js:lib shared/api-interfaces --bundler=tsc --unitTestRunner=jest

# Angular-specific lib
nx g @nx/angular:lib feat/chat --standalone --routing
```

### 4. Project Tags — Boundary Enforcement
```json
// apps/web/project.json
{ "tags": ["app:web", "scope:app"] }

// apps/rag-api/project.json
{ "tags": ["app:api", "scope:app"] }

// libs/shared/api-interfaces/project.json
{ "tags": ["scope:shared", "type:api-interfaces"] }

// libs/shared/config/project.json
{ "tags": ["scope:shared", "type:config"] }

// libs/feat/chat/project.json
{ "tags": ["scope:feat", "type:feature"] }
```

### 5. Module Boundary Rules (eslint.config.js or .eslintrc.json)
```json
{
  "@nx/enforce-module-boundaries": ["error", {
    "enforceBuildableLibDependency": true,
    "allow": [],
    "depConstraints": [
      { "sourceTag": "scope:app", "onlyDependOnLibsWithTags": ["scope:shared", "scope:feat", "scope:data-access"] },
      { "sourceTag": "scope:feat", "onlyDependOnLibsWithTags": ["scope:shared", "scope:data-access"] },
      { "sourceTag": "scope:data-access", "onlyDependOnLibsWithTags": ["scope:shared"] },
      { "sourceTag": "scope:shared", "onlyDependOnLibsWithTags": ["scope:shared"] }
    ]
  }]
}
```

### 6. tsconfig.base.json Path Aliases
```json
{
  "compilerOptions": {
    "paths": {
      "@med-rag/shared/api-interfaces": ["libs/shared/api-interfaces/src/index.ts"],
      "@med-rag/shared/config": ["libs/shared/config/src/index.ts"],
      "@med-rag/shared/ui": ["libs/shared/ui/src/index.ts"],
      "@med-rag/shared/models": ["libs/shared/models/src/index.ts"],
      "@med-rag/shared/utils": ["libs/shared/utils/src/index.ts"],
      "@med-rag/feat/chat": ["libs/feat/chat/src/index.ts"],
      "@med-rag/data-access/api": ["libs/data-access/api/src/index.ts"]
    }
  }
}
```

### 7. nx.json — Caching and Target Defaults
```json
{
  "targetDefaults": {
    "build": { "cache": true, "dependsOn": ["^build"] },
    "test": { "cache": true },
    "lint": { "cache": true }
  },
  "defaultBase": "main"
}
```

### 8. NX Affected — Incremental CI
```bash
nx affected:build   # Build only changed apps/libs and their dependents
nx affected:test    # Test only affected projects
nx affected:lint    # Lint only affected projects

# Show what's affected
nx show projects --affected --base=main --head=HEAD
```

### 9. Local Dev — Serve Both Apps Concurrently
```json
// package.json
{
  "scripts": {
    "dev": "concurrently \"nx serve web\" \"nx serve rag-api\"",
    "dev:api": "nx serve rag-api",
    "dev:web": "nx serve web"
  }
}
```

### 10. Proxy Config (Angular dev server → Express)
```json
// apps/web/proxy.conf.json
{
  "/api": {
    "target": "http://localhost:3000",
    "secure": false,
    "changeOrigin": true
  }
}
```
```json
// apps/web/project.json serve target
{
  "serve": {
    "options": {
      "proxyConfig": "apps/web/proxy.conf.json"
    }
  }
}
```

### 11. NX Project Graph
```bash
nx graph   # Opens interactive dependency graph in browser
nx graph --file=graph.html   # Save to file
```

### 12. NX Release and Versioning
```bash
nx release version   # Bump versions based on commits
nx release changelog # Generate changelogs
nx release publish   # Publish to npm
```

## Pitfalls

1. **`nx init` on existing non-NX layout** — wraps existing config in place without restructuring to `apps/`/`libs/`. Use `create-nx-workspace` for a clean start.
2. **Circular dependencies** — NX detects these automatically. Use `nx graph` to spot them early.
3. **Server-side lib consuming Angular-only code** — `libs/shared/` must be isomorphic (no browser APIs). Use platform guards if needed.
4. **Missing `index.ts` barrel** — each lib must export through `src/index.ts`. NX generators create this automatically.
5. **`module: NodeNext` + ESM libs** — Express apps with `module: NodeNext` may fail to import ESM-only libs. Configure lib bundler to output CJS: `--bundler=tsc` with `"module": "CommonJS"` in the lib's tsconfig.
6. **TypeScript version mismatches** — apps can have different TS versions. The `tsconfig.base.json` should not lock a version; each app extends it with its own version.
7. **Forgetting `dependsOn: ["^build"]`** — without this, `nx build web` won't automatically build lib dependencies first.

## Interview Gold

**Q: Why NX over a plain npm/yarn workspace?**
A: Three killer features: (1) **Module boundaries** — enforced at lint time, preventing architecture drift; you can never accidentally import a feat lib from another feat lib. (2) **Affected commands** — `nx affected:test` only runs tests for changed projects and their dependents, making CI 5-10x faster in large repos. (3) **Computation cache** — repeated builds/tests are served from cache (local or remote), giving near-instant feedback for unchanged code.

**Q: What's the difference between an app and a lib in NX?**
A: Apps are deployment units — they're thin shells that wire together libraries. All reusable logic lives in libs. This means the same lib can be consumed by multiple apps (e.g., `shared/api-interfaces` is used by both the Angular SSR app AND the Express backend). The key rule: if you'd ever want to reuse it, it's a lib.

**Q: How do you enforce that a shared lib never imports from a feature lib?**
A: NX module boundary rules in ESLint. You tag each project (e.g., `scope:shared`, `scope:feat`) and define `depConstraints` that say "projects tagged `scope:shared` can only depend on other `scope:shared` projects." ESLint catches violations at development time, and CI catches them in PRs.

**Q: How does `nx affected` know what changed?**
A: It compares the current branch HEAD against the base branch (configurable, defaults to `main`). It builds a project graph of all dependencies, then finds all projects that are transitive dependents of any changed file. If you change `libs/shared/api-interfaces`, it affects every app and lib that imports from it.

**Q: What is NX computation caching?**
A: NX hashes the inputs of every task (source files, env vars, tsconfig, etc.) and stores the output. On the next run, if inputs haven't changed, it replays the cached output instead of running the task. With NX Cloud, this cache is shared across all developers and CI agents — meaning a build that passed in CI is never rebuilt locally.

## References

- https://nx.dev/concepts/mental-model
- https://nx.dev/concepts/decisions/project-dependency-rules
- https://nx.dev/recipes/angular
- https://nx.dev/concepts/cache
- https://nx.dev/reference/nx-json
