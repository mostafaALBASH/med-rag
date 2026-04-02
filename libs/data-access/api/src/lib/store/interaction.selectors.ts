// INTERVIEW: createFeature() auto-generates selectors for each top-level state property.
// Re-exporting them here provides a stable, named public API for the store slice.
// Consumers import from @med-rag/data-access/api — never from internal store paths.
// This gives us freedom to restructure internals without breaking the public API.
export {
  selectDrugs,
  selectResult,
  selectLoading,
  selectStreaming,
  selectStreamBuffer,
  selectError,
} from './interaction.reducer';
