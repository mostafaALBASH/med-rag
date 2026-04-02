// INTERVIEW: shared/api-interfaces is the single source of truth for HTTP contracts.
// Both Angular (web) and Express (rag-api) import from this lib — type-safe end-to-end.
// No duplication, no drift. Classic NX monorepo benefit.

export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'not_found';

export type SeverityLevel = 'major' | 'moderate' | 'minor' | 'none';

export type SectionType =
  | 'drug_interactions'
  | 'warnings'
  | 'contraindications'
  | 'precautions'
  | 'adverse_reactions'
  | 'boxed_warning';

export interface Citation {
  index: number;
  drug_name: string;
  brand_names: string;
  section_type: SectionType;
  source_url: string;
  last_updated: string;
  relevance_score: number;
}

export interface DrugInteraction {
  drugs: string[];
  severity: SeverityLevel;
  description: string;
  mechanism: string;
  clinical_significance: string;
  management: string;
  citations: number[]; // indices into the top-level citations array
}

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
