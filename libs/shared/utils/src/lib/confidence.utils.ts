import type { ConfidenceLevel } from '@med-rag/shared-api-interfaces';

export function scoreToConfidence(score: number): ConfidenceLevel {
  if (score > 0.8) return 'high';
  if (score > 0.5) return 'medium';
  if (score > 0.2) return 'low';
  return 'not_found';
}

export function confidenceColor(level: ConfidenceLevel): string {
  const map: Record<ConfidenceLevel, string> = {
    high: '#22c55e',    // green-500
    medium: '#f59e0b',  // amber-500
    low: '#ef4444',     // red-500
    not_found: '#6b7280', // gray-500
  };
  return map[level];
}
