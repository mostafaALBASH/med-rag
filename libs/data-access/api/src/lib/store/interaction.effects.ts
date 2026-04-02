// INTERVIEW: This effect demonstrates three SSR best practices in one place:
//   1. isPlatformServer/Browser — same codebase, different behavior per platform
//   2. TransferState — server fetches data once, serializes into HTML; browser reads
//      it on hydration to avoid a duplicate API call (prevents double-fetch flicker)
//   3. InteractionApiService — HTTP logic extracted to a service, effect only orchestrates
//
// On the browser, streaming via fetch() is handled directly in the component for
// performance (dispatching one NgRx action per token would thrash change detection).
// The effect is a no-op on the browser UNLESS TransferState has a server-fetched result.
import { Injectable, inject, PLATFORM_ID, makeStateKey, TransferState } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { isPlatformServer, isPlatformBrowser } from '@angular/common';
import { switchMap, map, catchError, tap } from 'rxjs/operators';
import { of } from 'rxjs';
import { InteractionActions } from './interaction.actions';
import { InteractionApiService } from '../interaction.service';
import type { CheckInteractionResponse, ApiResponse } from '@med-rag/shared/api-interfaces';

// INTERVIEW: makeStateKey<T>() creates a typed key for TransferState serialization.
// TypeScript enforces that the value stored and read match the generic type T.
// This prevents type mismatches between server serialization and browser deserialization.
const INTERACTION_STATE_KEY = makeStateKey<CheckInteractionResponse | null>('interaction-result');

@Injectable()
export class InteractionEffects {
  private readonly actions$ = inject(Actions);
  private readonly interactionApi = inject(InteractionApiService);
  private readonly transferState = inject(TransferState);
  private readonly platformId = inject(PLATFORM_ID);

  checkInteraction$ = createEffect(() =>
    this.actions$.pipe(
      ofType(InteractionActions.check),
      switchMap(({ drugs }) => {
        // INTERVIEW: Browser path — check TransferState first.
        // If the SSR server already fetched the result, it will be serialized into the HTML.
        // We consume it here, preventing a duplicate API call on hydration.
        if (isPlatformBrowser(this.platformId)) {
          const serverResult = this.transferState.get(INTERACTION_STATE_KEY, null);
          if (serverResult) {
            this.transferState.remove(INTERACTION_STATE_KEY);
            return of(InteractionActions.checkSuccess({ result: serverResult }));
          }
          // No server result — browser uses the streaming fetch() path in the component
          return of({ type: '[Interaction] SSR Skip' } as const);
        }

        // INTERVIEW: Server path — use the synchronous /check endpoint (no SSE on server).
        // After fetching, store the result in TransferState so the browser can reuse it.
        return this.interactionApi.check({ drugs }).pipe(
          tap((res: ApiResponse<CheckInteractionResponse>) => {
            if (res.success && res.data) {
              this.transferState.set(INTERACTION_STATE_KEY, res.data);
            }
          }),
          map((res: ApiResponse<CheckInteractionResponse>) => {
            if (res.success && res.data) {
              return InteractionActions.checkSuccess({ result: res.data });
            }
            return InteractionActions.checkFailure({ error: res.error ?? 'Unknown error' });
          }),
          catchError((err: Error) =>
            of(InteractionActions.checkFailure({ error: err.message }))
          )
        );
      })
    )
  );
}
