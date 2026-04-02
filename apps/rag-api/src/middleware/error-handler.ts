import type { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  logger.error('Unhandled error', { err, path: req.path, method: req.method });
  res.status(500).json({ success: false, error: 'Internal server error' });
}
