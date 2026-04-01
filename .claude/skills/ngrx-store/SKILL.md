---
name: ngrx-store
description: Create and modify NgRx store slices, actions, reducers, effects, and selectors for the Angular frontend. Use when the user mentions state management, store, actions, effects, reducers, selectors, or NgRx.
---

# NgRx Store Conventions

## File Structure Per Feature
```
store/
├── interaction/
│   ├── interaction.actions.ts
│   ├── interaction.reducer.ts
│   ├── interaction.effects.ts
│   ├── interaction.selectors.ts
│   └── interaction.model.ts
```

## Rules
1. Use **createActionGroup** for related actions
2. Use **createFeature** for reducer + selectors in one place
3. Effects use **inject(Actions)** + inject(Service) pattern
4. All HTTP calls happen in Effects, NEVER in components
5. Use **entity adapter** for collections (e.g., list of drug results)
6. Selectors are memoized — compose them for derived state

## Action Template
```typescript
import { createActionGroup, props, emptyProps } from '@ngrx/store';

export const InteractionActions = createActionGroup({
  source: 'Interaction',
  events: {
    'Check Interactions': props<{ medications: string[] }>(),
    'Check Interactions Success': props<{ result: InteractionResult }>(),
    'Check Interactions Failure': props<{ error: string }>(),
    'Clear Results': emptyProps(),
    'Load Demo Case': props<{ caseId: number }>(),
  }
});
```

## Reducer Template
```typescript
import { createFeature, createReducer, on } from '@ngrx/store';
import { InteractionActions } from './interaction.actions';
import { InteractionState } from './interaction.model';

const initialState: InteractionState = {
  result: null,
  loading: false,
  error: null,
};

export const interactionFeature = createFeature({
  name: 'interaction',
  reducer: createReducer(
    initialState,
    on(InteractionActions.checkInteractions, state => ({ ...state, loading: true, error: null })),
    on(InteractionActions.checkInteractionsSuccess, (state, { result }) => ({ ...state, result, loading: false })),
    on(InteractionActions.checkInteractionsFailure, (state, { error }) => ({ ...state, error, loading: false })),
    on(InteractionActions.clearResults, () => initialState),
  ),
});

export const { selectResult, selectLoading, selectError } = interactionFeature;
```

## Effect Template
```typescript
import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, switchMap } from 'rxjs/operators';
import { of } from 'rxjs';
import { InteractionActions } from './interaction.actions';
import { InteractionService } from '../services/interaction.service';

export const checkInteractions$ = createEffect(
  (actions$ = inject(Actions), service = inject(InteractionService)) =>
    actions$.pipe(
      ofType(InteractionActions.checkInteractions),
      switchMap(({ medications }) =>
        service.check(medications).pipe(
          map(result => InteractionActions.checkInteractionsSuccess({ result })),
          catchError(error => of(InteractionActions.checkInteractionsFailure({ error: error.message })))
        )
      )
    ),
  { functional: true }
);
```
