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
