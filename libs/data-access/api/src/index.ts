// Public API of @med-rag/data-access/api
// INTERVIEW: The public API surface is the only contract consumers depend on.
// Internal implementation files (reducer, effects, service) can be refactored freely
// as long as this index.ts exports remain stable.
export * from './lib/interaction.service';
export * from './lib/store/interaction.actions';
export * from './lib/store/interaction.reducer';
export * from './lib/store/interaction.selectors';
export * from './lib/store/interaction.effects';
