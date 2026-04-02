import type { ConfidenceLevel } from '@med-rag/shared/api-interfaces';

export function scoreToConfidence(score: number): ConfidenceLevel {
  if (score > 0.8) return 'high';
  if (score > 0.5) return 'medium';
  if (score > 0.2) return 'low';
  return 'not_found';
}

