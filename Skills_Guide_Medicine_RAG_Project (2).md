# Complete Skills Guide for the Medicine RAG Checker Project

## How Skills Work (30-Second Primer)

Skills are folders with a `SKILL.md` file that Claude Code loads dynamically. Claude reads only the `name` and `description` at startup (~100 tokens), then loads the full instructions on-demand when triggered. This is called **progressive disclosure**.

```
.claude/skills/
├── my-skill/
│   ├── SKILL.md          ← Required (frontmatter + instructions)
│   ├── scripts/           ← Optional (executable code)
│   ├── references/        ← Optional (docs loaded on-demand)
│   └── assets/            ← Optional (templates, fonts, icons)
```

Skills live in two places:
- **Personal:** `~/.claude/skills/` (available in all your projects)
- **Project:** `.claude/skills/` (shared with your team via git)

---

## The Complete Skills List for Your Project

Your project needs **two categories** of skills: official Anthropic skills you copy from their repo, and custom skills you write yourself for the RAG pipeline.

---

## CATEGORY A: Official Anthropic Skills (Copy from GitHub)

These are production-grade skills maintained by Anthropic. You install them via the plugin system OR copy the SKILL.md files directly.

### How to Install (Easiest Method)

In Claude Code, run:
```
/plugin marketplace add anthropics/skills
/plugin install document-skills@anthropic-agent-skills
/plugin install example-skills@anthropic-agent-skills
```

### How to Copy Manually (If You Want Them in Your Repo)

Clone the repo and copy the folders you need into `.claude/skills/`:
```bash
git clone https://github.com/anthropics/skills.git /tmp/anthropic-skills
```

---

### All 17 Official Anthropic Skills

Source repo: **https://github.com/anthropics/skills/tree/main/skills**

#### Document Skills (Source-Available)

| # | Skill Name | Source Path | Copy Link | Needed for Your Project? |
|---|---|---|---|---|
| 1 | **docx** | `skills/docx/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/docx/SKILL.md) | NO — your project is web-based, not doc-based |
| 2 | **pdf** | `skills/pdf/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/pdf/SKILL.md) | MAYBE — if you want to export interaction reports as PDF |
| 3 | **pptx** | `skills/pptx/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/pptx/SKILL.md) | NO |
| 4 | **xlsx** | `skills/xlsx/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/xlsx/SKILL.md) | MAYBE — if you want to export drug data as spreadsheets |

#### Example Skills (Open Source — Apache 2.0)

| # | Skill Name | Source Path | Copy Link | Needed for Your Project? |
|---|---|---|---|---|
| 5 | **algorithmic-art** | `skills/algorithmic-art/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/algorithmic-art/SKILL.md) | NO |
| 6 | **brand-guidelines** | `skills/brand-guidelines/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/brand-guidelines/SKILL.md) | OPTIONAL — useful if you want consistent styling |
| 7 | **canvas-design** | `skills/canvas-design/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/canvas-design/SKILL.md) | NO |
| 8 | **claude-api** | `skills/claude-api/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/claude-api/SKILL.md) | YES — your project calls the Claude API for generation |
| 9 | **doc-coauthoring** | `skills/doc-coauthoring/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/doc-coauthoring/SKILL.md) | NO |
| 10 | **frontend-design** | `skills/frontend-design/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) | YES — your Angular frontend needs good design |
| 11 | **internal-comms** | `skills/internal-comms/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/internal-comms/SKILL.md) | NO |
| 12 | **mcp-builder** | `skills/mcp-builder/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/mcp-builder/SKILL.md) | YES — you're building a ChromaDB MCP server |
| 13 | **skill-creator** | `skills/skill-creator/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md) | YES — use this to create your custom skills properly |
| 14 | **slack-gif-creator** | `skills/slack-gif-creator/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/slack-gif-creator/SKILL.md) | NO |
| 15 | **theme-factory** | `skills/theme-factory/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/theme-factory/SKILL.md) | OPTIONAL — for consistent UI theming |
| 16 | **web-artifacts-builder** | `skills/web-artifacts-builder/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/web-artifacts-builder/SKILL.md) | NO — you're using Angular, not artifacts |
| 17 | **webapp-testing** | `skills/webapp-testing/SKILL.md` | [View SKILL.md](https://github.com/anthropics/skills/blob/main/skills/webapp-testing/SKILL.md) | YES — E2E testing your Angular app with Playwright |

### Summary: Which Official Skills to Copy

**MUST COPY (4 skills):**
```bash
# From your cloned /tmp/anthropic-skills repo:
cp -r /tmp/anthropic-skills/skills/claude-api     .claude/skills/
cp -r /tmp/anthropic-skills/skills/frontend-design .claude/skills/
cp -r /tmp/anthropic-skills/skills/mcp-builder     .claude/skills/
cp -r /tmp/anthropic-skills/skills/webapp-testing   .claude/skills/
```

**RECOMMENDED (2 skills):**
```bash
cp -r /tmp/anthropic-skills/skills/skill-creator    .claude/skills/
cp -r /tmp/anthropic-skills/skills/brand-guidelines  .claude/skills/
```

**OPTIONAL (2 skills):**
```bash
cp -r /tmp/anthropic-skills/skills/theme-factory    .claude/skills/
cp -r /tmp/anthropic-skills/skills/pdf              .claude/skills/
```

---

## CATEGORY B: Custom Skills You Create

These skills are specific to your RAG Medicine Checker project. You write them yourself inside `.claude/skills/`. Below is the full SKILL.md content for each — copy and paste directly.

---

### Custom Skill 1: `angular-component`

**Path:** `.claude/skills/angular-component/SKILL.md`

```markdown
---
name: angular-component
description: Create Angular 19 components following project conventions. Use this skill whenever creating new Angular components, pages, dialogs, or UI elements. Also use when the user mentions Angular Material, standalone components, signals, or NgRx integration. Trigger even for modifications to existing components.
---

# Angular 19 Component Creation

## Rules
1. Always use **standalone components** (Angular 19 default — no NgModules)
2. Use **OnPush** change detection strategy
3. Import Angular Material modules directly in the component's `imports` array
4. Use **Angular signals** for local component state
5. Use **NgRx** for shared state — dispatch actions from components, select from store
6. Never subscribe to Observables in components — use the `async` pipe or `toSignal()`
7. Use **Tailwind CSS** utilities for layout, **Angular Material** for interactive elements
8. Every component must have a corresponding `.spec.ts` test file

## File Structure
```
feature-name/
├── feature-name.component.ts       # Component class + template (inline or separate)
├── feature-name.component.scss     # Scoped styles (Tailwind + custom)
├── feature-name.component.html     # Template (if not inline)
├── feature-name.component.spec.ts  # Unit tests
└── feature-name.model.ts           # Interfaces/types for this feature
```

## Template
```typescript
import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Store } from '@ngrx/store';
// Import Angular Material modules as needed

@Component({
  selector: 'app-feature-name',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<!-- template here -->`
})
export class FeatureNameComponent {
  private readonly store = inject(Store);
  // Use signals for local state
  readonly isLoading = signal(false);
}
```

## Testing Template
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideMockStore } from '@ngrx/store/testing';

describe('FeatureNameComponent', () => {
  let fixture: ComponentFixture<FeatureNameComponent>;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FeatureNameComponent],
      providers: [provideMockStore({ initialState: {} })]
    }).compileComponents();
    fixture = TestBed.createComponent(FeatureNameComponent);
  });
  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
```
```

---

### Custom Skill 2: `express-route`

**Path:** `.claude/skills/express-route/SKILL.md`

```markdown
---
name: express-route
description: Create Express.js API routes and middleware following project conventions. Use when adding new API endpoints, middleware, or modifying existing Express routes. Also trigger when the user mentions REST API, endpoint, route handler, or backend API.
---

# Express.js Route Creation

## Rules
1. Use **TypeScript** with strict mode
2. Validate all request bodies with **Zod** schemas
3. Use **Winston** for logging — never console.log
4. All responses follow format: `{ success: boolean, data?: T, error?: string }`
5. Add **swagger-jsdoc** annotations to every route
6. Apply proper error handling — wrap async handlers with try/catch
7. Use **express-rate-limit** on public-facing endpoints
8. Create a `.spec.ts` test file using **Jest + Supertest**

## Route Template
```typescript
import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { logger } from '../utils/logger';

const router = Router();

const RequestSchema = z.object({
  // define schema
});

/**
 * @swagger
 * /api/resource:
 *   post:
 *     summary: Description
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Resource'
 *     responses:
 *       200:
 *         description: Success
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const body = RequestSchema.parse(req.body);
    // business logic here
    res.json({ success: true, data: result });
  } catch (error) {
    logger.error('Route error', { error, path: req.path });
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }
});

export default router;
```

## Test Template
```typescript
import request from 'supertest';
import app from '../index';

describe('POST /api/resource', () => {
  it('should return 200 with valid input', async () => {
    const res = await request(app)
      .post('/api/resource')
      .send({ /* valid body */ });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should return 400 with invalid input', async () => {
    const res = await request(app)
      .post('/api/resource')
      .send({});
    expect(res.status).toBe(400);
  });
});
```
```

---

### Custom Skill 3: `rag-pipeline`

**Path:** `.claude/skills/rag-pipeline/SKILL.md`

```markdown
---
name: rag-pipeline
description: Work on the RAG retrieval pipeline for the medicine interaction checker. Use this skill whenever the user mentions retrieval, embeddings, vector search, ChromaDB, re-ranking, chunking, ingestion, or anything related to the RAG architecture. Also trigger for synonym resolution, drug name lookup, or RxNorm integration.
---

# RAG Pipeline Architecture

## Pipeline Stages
1. **Query Preprocessing** → extract drug names, resolve synonyms via RxNorm
2. **Metadata-Filtered Vector Search** → ChromaDB with section_type filter
3. **Cross-Encoder Re-Ranking** → ms-marco-MiniLM via @xenova/transformers
4. **Citation Extraction** → assign [1], [2] references with source URLs

## Key Technical Decisions
- **Chunking:** Section-based, NOT token-window. Each chunk = one section of one drug label.
- **Embedding model:** all-MiniLM-L6-v2 via @xenova/transformers (local, free)
- **Vector store:** ChromaDB with metadata filtering
- **Re-ranker:** cross-encoder/ms-marco-MiniLM-L6-v2 (local, free)
- **Synonym resolution:** RxNorm API at query time, cached with node-cache (24h TTL)

## ChromaDB Collection Schema
```
Collection: "drug_labels"
Metadata fields:
  - drug_name: string (generic name, lowercase)
  - brand_names: string (comma-separated)
  - section_type: enum ["drug_interactions", "warnings", "contraindications", "adverse_reactions", "dosage_and_administration"]
  - ndc_code: string
  - source_url: string (DailyMed link)
  - last_updated: string (ISO date)
```

## Confidence Scoring
- **High (>0.8):** Top chunk explicitly mentions both queried drugs
- **Medium (>0.5):** Mentions one drug + the other's drug class
- **Low (<0.5):** No chunk mentions both → return "not found" (NEVER fabricate)

## API Endpoints Used
- openFDA: `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"{name}"&limit=5`
- RxNorm: `https://rxnav.nlm.nih.gov/REST/rxcui.json?name={name}&search=2`
- RxNorm ingredient: `https://rxnav.nlm.nih.gov/REST/rxcui/{rxcui}/related.json?tty=IN`

## Anti-Hallucination Rules
- NEVER generate interaction data not present in retrieved chunks
- If retrieval confidence is low, explicitly say "No data found"
- Every claim in the generated response MUST cite a specific chunk reference
```

---

### Custom Skill 4: `ngrx-store`

**Path:** `.claude/skills/ngrx-store/SKILL.md`

```markdown
---
name: ngrx-store
description: Create and modify NgRx store slices, actions, reducers, effects, and selectors for the Angular frontend. Use when the user mentions state management, store, actions, effects, reducers, selectors, or NgRx.
---

# NgRx Store Conventions

## File Structure Per Feature
```
store/
├── interaction/
│   ├── interaction.actions.ts
│   ├── interaction.reducer.ts
│   ├── interaction.effects.ts
│   ├── interaction.selectors.ts
│   └── interaction.model.ts
```

## Rules
1. Use **createActionGroup** for related actions
2. Use **createFeature** for reducer + selectors in one place
3. Effects use **inject(Actions)** + inject(Service) pattern
4. All HTTP calls happen in Effects, NEVER in components
5. Use **entity adapter** for collections (e.g., list of drug results)
6. Selectors are memoized — compose them for derived state

## Action Template
```typescript
import { createActionGroup, props, emptyProps } from '@ngrx/store';

export const InteractionActions = createActionGroup({
  source: 'Interaction',
  events: {
    'Check Interactions': props<{ medications: string[] }>(),
    'Check Interactions Success': props<{ result: InteractionResult }>(),
    'Check Interactions Failure': props<{ error: string }>(),
    'Clear Results': emptyProps(),
    'Load Demo Case': props<{ caseId: number }>(),
  }
});
```
```

---

### Custom Skill 5: `api-testing`

**Path:** `.claude/skills/api-testing/SKILL.md`

```markdown
---
name: api-testing
description: Write backend tests using Jest and Supertest for Express.js API endpoints. Use when the user asks to test routes, services, or middleware. Also trigger when writing unit tests for the retrieval pipeline, synonym resolution, or generation service.
---

# Backend Testing Conventions

## Rules
1. Every service file has a corresponding `.spec.ts` in `server/tests/`
2. Mock external APIs (openFDA, RxNorm) — never hit real APIs in tests
3. Use **jest.mock()** for module mocking
4. Use **supertest** for HTTP endpoint testing
5. Test both success and error paths
6. Mock ChromaDB responses for retrieval tests

## Mocking External APIs
```typescript
import axios from 'axios';
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

mockedAxios.get.mockResolvedValue({
  data: { results: [{ /* mock FDA label */ }] }
});
```

## Test Structure
```typescript
describe('ServiceName', () => {
  describe('methodName', () => {
    it('should handle valid input', async () => { /* ... */ });
    it('should handle missing data gracefully', async () => { /* ... */ });
    it('should throw on invalid input', async () => { /* ... */ });
  });
});
```
```

---

### Custom Skill 6: `ci-cd`

**Path:** `.claude/skills/ci-cd/SKILL.md`

```markdown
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
```

## Key CCA Exam Point
The `-p` flag on Claude Code = non-interactive print mode. Without it, CI jobs hang waiting for stdin. This is directly tested on the CCA Foundations exam.
```

---

## Complete `.claude/skills/` Folder Structure

After copying official skills and creating custom ones:

```
.claude/skills/
│
├── ── OFFICIAL (copied from github.com/anthropics/skills) ──
│
├── claude-api/                  ← Claude API integration patterns
│   └── SKILL.md
├── frontend-design/             ← Production-grade UI design
│   └── SKILL.md
├── mcp-builder/                 ← Build MCP servers
│   └── SKILL.md                 (+ references/ and scripts/ subdirectories)
├── webapp-testing/              ← Playwright E2E testing
│   └── SKILL.md
├── skill-creator/               ← Meta-skill for creating/testing skills
│   └── SKILL.md                 (+ scripts/ subdirectory)
├── brand-guidelines/            ← Consistent visual branding
│   └── SKILL.md
│
├── ── CUSTOM (you create these) ──
│
├── angular-component/           ← Angular 19 component conventions
│   └── SKILL.md
├── express-route/               ← Express.js API route conventions
│   └── SKILL.md
├── rag-pipeline/                ← RAG retrieval pipeline architecture
│   └── SKILL.md
├── ngrx-store/                  ← NgRx state management patterns
│   └── SKILL.md
├── api-testing/                 ← Jest + Supertest testing conventions
│   └── SKILL.md
└── ci-cd/                       ← CI/CD and GitHub Actions
    └── SKILL.md
```

**Total: 12 skills (6 official + 6 custom)**

---

## How to Install Everything (Step-by-Step)

### Option 1: Plugin Install (Recommended for Official Skills)

```bash
# In Claude Code:
/plugin marketplace add anthropics/skills
/plugin install document-skills@anthropic-agent-skills
/plugin install example-skills@anthropic-agent-skills
```

This installs ALL 17 official skills at once. Claude Code will only load the ones relevant to your current task.

### Option 2: Manual Copy (For a Curated Set)

```bash
# 1. Clone the official repo
git clone https://github.com/anthropics/skills.git /tmp/anthropic-skills

# 2. Create your skills directory
mkdir -p .claude/skills

# 3. Copy the 6 official skills you need
cp -r /tmp/anthropic-skills/skills/claude-api      .claude/skills/
cp -r /tmp/anthropic-skills/skills/frontend-design  .claude/skills/
cp -r /tmp/anthropic-skills/skills/mcp-builder      .claude/skills/
cp -r /tmp/anthropic-skills/skills/webapp-testing    .claude/skills/
cp -r /tmp/anthropic-skills/skills/skill-creator     .claude/skills/
cp -r /tmp/anthropic-skills/skills/brand-guidelines  .claude/skills/

# 4. Create your 6 custom skill directories
mkdir -p .claude/skills/angular-component
mkdir -p .claude/skills/express-route
mkdir -p .claude/skills/rag-pipeline
mkdir -p .claude/skills/ngrx-store
mkdir -p .claude/skills/api-testing
mkdir -p .claude/skills/ci-cd

# 5. Create each custom SKILL.md (copy from this document)
```

### Option 3: Let Claude Code Do It

```
In Claude Code, type:

"Read the skills guide document I'm providing and set up all 12 skills
in .claude/skills/. Clone the official anthropic skills repo for the
6 official ones, and create the 6 custom SKILL.md files with the
content from the guide."
```

---

## Source Links (Quick Reference)

### Official Anthropic Skills Repo
- **Main repo:** https://github.com/anthropics/skills
- **Skills folder:** https://github.com/anthropics/skills/tree/main/skills
- **Template:** https://github.com/anthropics/skills/tree/main/template
- **Spec:** https://github.com/anthropics/skills/blob/main/spec/agent-skills-spec.md
- **Marketplace config:** https://github.com/anthropics/skills/blob/main/.claude-plugin/marketplace.json

### Individual Skill SKILL.md Links (Copy-Paste Sources)
| Skill | Direct Link to SKILL.md |
|---|---|
| claude-api | https://github.com/anthropics/skills/blob/main/skills/claude-api/SKILL.md |
| frontend-design | https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md |
| mcp-builder | https://github.com/anthropics/skills/blob/main/skills/mcp-builder/SKILL.md |
| webapp-testing | https://github.com/anthropics/skills/blob/main/skills/webapp-testing/SKILL.md |
| skill-creator | https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md |
| brand-guidelines | https://github.com/anthropics/skills/blob/main/skills/brand-guidelines/SKILL.md |
| theme-factory | https://github.com/anthropics/skills/blob/main/skills/theme-factory/SKILL.md |
| docx | https://github.com/anthropics/skills/blob/main/skills/docx/SKILL.md |
| pdf | https://github.com/anthropics/skills/blob/main/skills/pdf/SKILL.md |
| pptx | https://github.com/anthropics/skills/blob/main/skills/pptx/SKILL.md |
| xlsx | https://github.com/anthropics/skills/blob/main/skills/xlsx/SKILL.md |
| algorithmic-art | https://github.com/anthropics/skills/blob/main/skills/algorithmic-art/SKILL.md |
| canvas-design | https://github.com/anthropics/skills/blob/main/skills/canvas-design/SKILL.md |
| doc-coauthoring | https://github.com/anthropics/skills/blob/main/skills/doc-coauthoring/SKILL.md |
| internal-comms | https://github.com/anthropics/skills/blob/main/skills/internal-comms/SKILL.md |
| slack-gif-creator | https://github.com/anthropics/skills/blob/main/skills/slack-gif-creator/SKILL.md |
| web-artifacts-builder | https://github.com/anthropics/skills/blob/main/skills/web-artifacts-builder/SKILL.md |

### Documentation Links
| Resource | URL |
|---|---|
| Official Skills Docs | https://code.claude.com/docs/en/skills |
| Skills Best Practices | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices |
| Skills API Overview | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview |
| Skills Blog Post | https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills |
| Complete Building Guide (PDF) | https://resources.anthropic.com/hubfs/The-Complete-Guide-to-Building-Skill-for-Claude.pdf |
| Anthropic Academy: Intro to Skills | https://anthropic.skilljar.com/introduction-to-agent-skills |
| Community: Awesome Claude Skills | https://github.com/travisvn/awesome-claude-skills |
| Deep Dive: Skills Internals | https://mikhail.io/2025/10/claude-code-skills/ |

---

*Copy this document alongside your main project brief into a new Claude Code session. The skills will be created as part of Phase 1 setup.*
