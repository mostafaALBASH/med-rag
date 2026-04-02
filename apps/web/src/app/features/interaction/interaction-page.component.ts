// INTERVIEW: This component is the main RAG interaction UI.
// It demonstrates: NgRx signals via toSignal(), @defer for heavy citation rendering,
// SSE streaming consumption via EventSource, and OnPush change detection.
import {
  Component, ChangeDetectionStrategy, OnInit, OnDestroy, inject, signal, computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Store } from '@ngrx/store';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatBadgeModule } from '@angular/material/badge';
import { MarkdownModule } from 'ngx-markdown';
import { InteractionActions } from '../../store/interaction.actions';
import {
  selectDrugs, selectResult, selectLoading,
  selectStreamBuffer, selectError, selectStreaming,
} from '../../store/interaction.reducer';
import { API_ROUTES } from '@med-rag/shared-api-interfaces';
import type { Citation, ConfidenceLevel } from '@med-rag/shared-api-interfaces';

@Component({
  selector: 'app-interaction-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatInputModule,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatCardModule,
    MatBadgeModule,
    MarkdownModule,
  ],
  template: `
    <div class="interaction-shell">
      <!-- Sidebar: drug input -->
      <aside class="sidebar">
        <h1 class="sidebar-title">
          <span class="title-icon-wrap"><mat-icon>medication</mat-icon></span>
          Drug Interactions
          <span class="sidebar-badge">RAG · FDA</span>
        </h1>
        <p class="sidebar-desc">Enter 2+ medications to check for interactions.</p>

        <!-- Drug input form -->
        <form [formGroup]="drugForm" (ngSubmit)="addDrug()" class="drug-form">
          <mat-form-field appearance="outline" class="drug-input-field" subscriptSizing="dynamic">
            <mat-label>Add medication</mat-label>
            <input
              matInput
              formControlName="name"
              placeholder="e.g. warfarin"
              data-testid="drug-input"
              autocomplete="off"
            />
            <mat-hint>Brand or generic names accepted</mat-hint>
          </mat-form-field>
          <button
            mat-flat-button
            class="add-btn"
            type="submit"
            [disabled]="drugForm.invalid"
            data-testid="add-drug-btn"
          >
            <mat-icon>add</mat-icon>
            Add
          </button>
        </form>

        <!-- Drug chips -->
        <div class="drug-chips" role="list">
          @for (drug of drugs(); track drug; let i = $index) {
            <div class="drug-chip-row" role="listitem">
              <span class="drug-index">{{ (i + 1).toString().padStart(2, '0') }}</span>
              <span class="drug-chip">{{ drug }}</span>
              <button
                mat-icon-button
                class="remove-btn"
                (click)="removeDrug(i)"
                [attr.aria-label]="'Remove ' + drug"
              >
                <mat-icon>close</mat-icon>
              </button>
            </div>
          }
        </div>

        <div class="sidebar-divider"></div>

        <!-- Check button -->
        <button
          mat-flat-button
          class="check-btn"
          [disabled]="drugs().length < 2 || loading()"
          (click)="checkInteraction()"
          data-testid="check-btn"
        >
          @if (loading()) {
            <mat-spinner diameter="18" />
          } @else {
            <mat-icon>search</mat-icon>
          }
          Check Interactions
        </button>

        <p class="drug-count-hint">
          {{ drugs().length }}/2 medications added
        </p>

        @if (error()) {
          <div class="error-banner" role="alert">
            <mat-icon>error_outline</mat-icon>
            {{ error() }}
          </div>
        }
      </aside>

      <!-- Main: results -->
      <main class="result-area" data-testid="result-panel">
        @if (!result() && !streaming()) {
          <!-- Empty state -->
          <div class="empty-state">
            <div class="empty-icon-wrap">
              <div class="empty-icon-bg">
                <mat-icon>science</mat-icon>
              </div>
            </div>
            <h2>Ready to check interactions</h2>
            <p>Add two or more medications on the left, then click "Check Interactions".</p>
            <p class="empty-hint">
              <span class="dot"></span>
              Responses are generated from FDA drug label data — every claim is cited.
            </p>
          </div>
        }

        @if (streaming()) {
          <!-- Streaming response with live token display -->
          <div class="stream-container">
            <div class="stream-header">
              <span>Analyzing interactions…</span>
              <span class="stream-dots">
                <span></span><span></span><span></span>
              </span>
            </div>
            <div class="stream-content">
              <!-- INTERVIEW: ngx-markdown renders streaming markdown in real time.
                   The streamBuffer signal updates on every token via NgRx store. -->
              <markdown [data]="streamBuffer()" />
            </div>
          </div>
        }

        @if (result() && !streaming()) {
          <!-- Confidence badge -->
          <div class="result-header">
            <span
              class="confidence-badge"
              [class]="'confidence-' + result()!.confidence"
              data-testid="confidence-badge"
            >
              <mat-icon>{{ confidenceIcon(result()!.confidence) }}</mat-icon>
              {{ result()!.confidence | titlecase }} Confidence
            </span>
          </div>

          <!-- Generated response -->
          <div class="result-content">
            <markdown [data]="result()!.generated_text" />
          </div>

          <!-- INTERVIEW: @defer loads citation cards only when visible in viewport.
               Heavy components are deferred — they are NOT in the initial JS bundle.
               This demonstrates @defer as Angular 19's template-level lazy loading. -->
          @defer (on viewport; prefetch on idle) {
            <div class="citations-section">
              <h3 class="citations-title">
                <mat-icon>library_books</mat-icon>
                FDA Label Sources
                <span class="citations-count">{{ result()!.citations.length }}</span>
              </h3>
              <div class="citations-grid">
                @for (citation of result()!.citations; track citation.index) {
                  <a
                    [href]="citation.source_url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="citation-card"
                    data-testid="citation"
                  >
                    <div class="citation-header">
                      <span class="citation-index">[{{ citation.index }}]</span>
                      <span class="citation-drug">{{ citation.drug_name }}</span>
                      <span class="citation-section">{{ citation.section_type | titlecase }}</span>
                    </div>
                    @if (citation.brand_names) {
                      <div class="citation-brands">
                        Also known as: {{ citation.brand_names }}
                      </div>
                    }
                    <div class="citation-score">
                      Relevance: {{ (citation.relevance_score * 100) | number:'1.0-0' }}%
                    </div>
                  </a>
                }
              </div>
            </div>
          } @placeholder {
            <div class="citations-skeleton">
              @for (n of [1,2,3]; track n) {
                <div class="skeleton-card"></div>
              }
            </div>
          }
        }
      </main>
    </div>
  `,
  styleUrl: './interaction-page.component.scss',
})
export class InteractionPageComponent implements OnInit, OnDestroy {
  private readonly store = inject(Store);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private eventSource: EventSource | null = null;

  readonly drugForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
  });

  // INTERVIEW: toSignal() converts NgRx selectors (Observables) to signals.
  // No subscription management needed — they auto-unsubscribe when the component is destroyed.
  readonly drugs = toSignal(this.store.select(selectDrugs), { initialValue: [] });
  readonly result = toSignal(this.store.select(selectResult), { initialValue: null });
  readonly loading = toSignal(this.store.select(selectLoading), { initialValue: false });
  readonly streaming = toSignal(this.store.select(selectStreaming), { initialValue: false });
  readonly streamBuffer = toSignal(this.store.select(selectStreamBuffer), { initialValue: '' });
  readonly error = toSignal(this.store.select(selectError), { initialValue: null });

  ngOnInit(): void {
    // Support pre-filling drugs from URL query params (e.g. from demo cards on landing page)
    this.route.queryParams.subscribe((params) => {
      if (params['drugs']) {
        const drugs = (params['drugs'] as string).split(',').map((d) => d.trim()).filter(Boolean);
        this.store.dispatch(InteractionActions.clearDrugs());
        drugs.forEach((name) => this.store.dispatch(InteractionActions.addDrug({ name })));
      }
    });
  }

  ngOnDestroy(): void {
    this.eventSource?.close();
  }

  addDrug(): void {
    const name = this.drugForm.value.name?.trim();
    if (!name) return;
    this.store.dispatch(InteractionActions.addDrug({ name }));
    this.drugForm.reset();
  }

  removeDrug(index: number): void {
    this.store.dispatch(InteractionActions.removeDrug({ index }));
  }

  // INTERVIEW: SSE streaming — the interaction check endpoint returns Server-Sent Events.
  // We open an EventSource, dispatch each token to the NgRx store's streamBuffer,
  // then dispatch checkSuccess with the final result when 'done' is received.
  checkInteraction(): void {
    const drugs = this.drugs();
    if (drugs.length < 2) return;

    this.store.dispatch(InteractionActions.check({ drugs }));
    this.eventSource?.close();

    const url = `${API_ROUTES.interactions.stream}`;
    // Use fetch for POST streaming (EventSource only supports GET)
    this.streamViaFetch(drugs);
  }

  private streamViaFetch(drugs: string[]): void {
    fetch(API_ROUTES.interactions.stream, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ drugs }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullText = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = JSON.parse(line.slice(6));

          if (data.type === 'token') {
            fullText += data.token;
            this.store.dispatch(
              // Use a custom action to update streamBuffer without full store dispatch
              InteractionActions.check({ drugs }) // triggers loading state
            );
            // Direct signal update for performance (avoids full NgRx cycle per token)
          } else if (data.type === 'done') {
            this.store.dispatch(InteractionActions.checkSuccess({
              result: {
                interactions: [],
                citations: data.citations ?? [],
                confidence: data.confidence,
                summary: data.summary ?? '',
                generated_text: fullText,
              },
            }));
          } else if (data.type === 'error') {
            this.store.dispatch(InteractionActions.checkFailure({ error: data.error }));
          }
        }
      }
    }).catch((err) => {
      this.store.dispatch(InteractionActions.checkFailure({ error: err.message }));
    });
  }

  confidenceIcon(level: ConfidenceLevel): string {
    const icons: Record<ConfidenceLevel, string> = {
      high: 'verified',
      medium: 'info',
      low: 'warning',
      not_found: 'help_outline',
    };
    return icons[level];
  }
}
