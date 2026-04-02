// NOTE: Effects are defined here but streaming is handled directly in the component
// via fetch() for real-time token-by-token updates. This effect handles the
// non-streaming fallback for SSR (server can't use EventSource).
// INTERVIEW: This demonstrates the hybrid approach: Effects for non-streaming HTTP,
// direct fetch() with readable streams for the streaming SSE case.
import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { HttpClient } from '@angular/common/http';
import { isPlatformServer } from '@angular/common';
import { switchMap, map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { InteractionActions } from './interaction.actions';
import type { CheckInteractionResponse, ApiResponse } from '@med-rag/shared-api-interfaces';
import { API_ROUTES } from '@med-rag/shared-api-interfaces';

@Injectable()
export class InteractionEffects {
  private readonly actions$ = inject(Actions);
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);

  // INTERVIEW: On the SSR server, we use the non-streaming /check endpoint.
  // On the browser, streaming is handled directly in the component.
  // isPlatformServer() allows us to pick the right strategy per environment.
  checkInteractionSsr$ = createEffect(() =>
    this.actions$.pipe(
      ofType(InteractionActions.check),
      switchMap(({ drugs }) => {
        if (!isPlatformServer(this.platformId)) {
          // Browser: streaming handled in component — effect is a no-op
          return of({ type: '[Interaction] SSR Skip' });
        }

        // Server: use synchronous REST endpoint for SSR rendering
        return this.http
          .post<ApiResponse<CheckInteractionResponse>>(
            API_ROUTES.interactions.check,
            { drugs }
          )
          .pipe(
            map((res) => {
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
