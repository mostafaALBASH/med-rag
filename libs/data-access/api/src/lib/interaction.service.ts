// INTERVIEW: HTTP calls belong in a dedicated service, not directly in an NgRx effect.
// The effect orchestrates the async flow (dispatch success/failure actions).
// The service owns the transport concern (which endpoint, which HTTP verb, request shape).
// Separation makes the service independently testable with HttpClientTestingModule.
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import type {
  CheckInteractionRequest,
  CheckInteractionResponse,
  ApiResponse,
} from '@med-rag/shared/api-interfaces';
import { API_ROUTES } from '@med-rag/shared/api-interfaces';

@Injectable({ providedIn: 'root' })
export class InteractionApiService {
  private readonly http = inject(HttpClient);

  check(request: CheckInteractionRequest): Observable<ApiResponse<CheckInteractionResponse>> {
    return this.http.post<ApiResponse<CheckInteractionResponse>>(
      API_ROUTES.interactions.check,
      request
    );
  }
}
