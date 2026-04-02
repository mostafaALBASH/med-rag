// INTERVIEW: shared/api-interfaces is the HTTP contract layer — it owns request/response DTOs
// and the single source of truth for API route paths (API_ROUTES const assertion).
// Domain types live in @med-rag/shared/models; we re-export them here so consumers that only
// deal with the HTTP layer can import everything from one place without coupling to models directly.
// Both Angular (web) and Express (rag-api) import from this lib — type-safe end-to-end.

import type {
  ConfidenceLevel,
  SeverityLevel,
  SectionType,
  Citation,
  DrugInteraction,
} from '@med-rag/shared/models';

// Re-export domain types for backward compatibility and consumer convenience
export type { ConfidenceLevel, SeverityLevel, SectionType, Citation, DrugInteraction };

export interface CheckInteractionRequest {
  drugs: string[]; // 2+ drug names (generic or brand)
}

export interface CheckInteractionResponse {
  interactions: DrugInteraction[];
  citations: Citation[];
  confidence: ConfidenceLevel;
  summary: string;
  generated_text: string;
}

// INTERVIEW: API_ROUTES as a const assertion = single source of truth for URL paths.
// If the backend changes a route, the frontend TypeScript compiler catches the mismatch.
// TypeScript's "as const" makes every string literal a narrowed type, not just `string`.
export const API_ROUTES = {
  interactions: {
    check: '/api/interactions/check',
    stream: '/api/interactions/stream',
  },
  health: '/api/health',
  drugs: {
    autocomplete: '/api/drugs/autocomplete',
  },
} as const;

export type ApiRoutes = typeof API_ROUTES;

// Generic API response wrapper — all endpoints use this shape
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
