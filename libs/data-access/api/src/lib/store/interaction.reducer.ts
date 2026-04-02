import { createFeature, createReducer, on } from '@ngrx/store';
import type { CheckInteractionResponse } from '@med-rag/shared/api-interfaces';
import { InteractionActions } from './interaction.actions';

export interface InteractionState {
  drugs: string[];
  result: CheckInteractionResponse | null;
  loading: boolean;
  streaming: boolean;
  streamBuffer: string;
  error: string | null;
}

const initialState: InteractionState = {
  drugs: [],
  result: null,
  loading: false,
  streaming: false,
  streamBuffer: '',
  error: null,
};

// INTERVIEW: createFeature() auto-generates typed selectors for every top-level state property.
// selectDrugs, selectResult, selectLoading, etc. are created automatically from the state shape.
// This eliminates hand-written selector boilerplate and keeps selectors in sync with the state type.
export const interactionFeature = createFeature({
  name: 'interaction',
  reducer: createReducer(
    initialState,
    on(InteractionActions.addDrug, (state, { name }) => ({
      ...state,
      drugs: [...state.drugs, name],
    })),
    on(InteractionActions.removeDrug, (state, { index }) => ({
      ...state,
      drugs: state.drugs.filter((_, i) => i !== index),
    })),
    on(InteractionActions.clearDrugs, (state) => ({ ...state, drugs: [] })),
    on(InteractionActions.check, (state) => ({
      ...state,
      loading: true,
      streaming: true,
      streamBuffer: '',
      error: null,
    })),
    on(InteractionActions.checkSuccess, (state, { result }) => ({
      ...state,
      result,
      loading: false,
      streaming: false,
    })),
    on(InteractionActions.checkFailure, (state, { error }) => ({
      ...state,
      error,
      loading: false,
      streaming: false,
    })),
    on(InteractionActions.clearResult, (state) => ({
      ...state,
      result: null,
      error: null,
      streamBuffer: '',
    })),
    on(InteractionActions.reset, () => initialState),
  ),
});

export const {
  selectDrugs,
  selectResult,
  selectLoading,
  selectStreaming,
  selectStreamBuffer,
  selectError,
} = interactionFeature;
