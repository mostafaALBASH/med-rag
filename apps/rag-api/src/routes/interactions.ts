/**
 * @swagger
 * tags:
 *   name: Interactions
 *   description: Drug interaction checking endpoints
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { checkInteractionSchema } from '../models/interaction.schema.js';
import { resolveMultiple } from '../services/synonyms/synonyms.service.js';
import { retrieve } from '../services/retrieval/retrieval.service.js';
import {
  generateInteractionCheck,
  streamInteractionCheck,
} from '../services/generation/generation.service.js';
import { logger } from '../utils/logger.js';
import { API_ROUTES } from '@med-rag/shared/api-interfaces';

export const interactionsRouter = Router();

// Rate limit: 10 requests per minute per IP (prevents Claude API abuse)
const interactionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { success: false, error: 'Too many requests. Please wait before checking again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * @swagger
 * /api/interactions/check:
 *   post:
 *     summary: Check drug interactions (non-streaming)
 *     tags: [Interactions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               drugs:
 *                 type: array
 *                 items:
 *                   type: string
 *                 minItems: 2
 *                 example: ["warfarin", "aspirin"]
 *     responses:
 *       200:
 *         description: Interaction check result
 *       400:
 *         description: Invalid request
 *       429:
 *         description: Rate limit exceeded
 */
interactionsRouter.post(
  '/check',
  interactionLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    const parsed = checkInteractionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.flatten() });
      return;
    }

    try {
      const { drugs } = parsed.data;
      logger.info('Checking interaction', { drugs });

      // 1. Resolve brand names → generic names via RxNorm
      const resolvedDrugs = await resolveMultiple(drugs);
      logger.info('Resolved drugs', { original: drugs, resolved: resolvedDrugs });

      // 2. Vector search + re-ranking
      const query = `drug interaction between ${resolvedDrugs.join(' and ')}`;
      const { chunks, confidence } = await retrieve(query, resolvedDrugs);

      // 3. Generate response with Claude
      const result = await generateInteractionCheck(resolvedDrugs, chunks, confidence);

      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/interactions/stream:
 *   post:
 *     summary: Check drug interactions (SSE streaming)
 *     tags: [Interactions]
 *     description: Returns a Server-Sent Events stream of tokens as they are generated
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CheckInteractionRequest'
 *     responses:
 *       200:
 *         description: SSE stream of interaction analysis tokens
 */
interactionsRouter.post(
  '/stream',
  interactionLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    const parsed = checkInteractionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.flatten() });
      return;
    }

    try {
      const { drugs } = parsed.data;
      const resolvedDrugs = await resolveMultiple(drugs);
      const query = `drug interaction between ${resolvedDrugs.join(' and ')}`;
      const { chunks, confidence } = await retrieve(query, resolvedDrugs);

      // Stream Claude tokens via SSE
      await streamInteractionCheck(resolvedDrugs, chunks, confidence, res);
    } catch (err) {
      next(err);
    }
  }
);
