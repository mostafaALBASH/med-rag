// INTERVIEW: shared/models owns domain types — pure business concepts with no HTTP coupling.
// These types describe WHAT the domain IS, independent of how data travels over the wire.
// DTOs (in @med-rag/shared/api-interfaces) describe request/response shapes and may import
// from here, but domain types never depend on transport concerns.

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
