// INTERVIEW: Shared UI lib — pure presentational component, zero business logic.
// scope:shared cannot import from scope:feat or scope:data-access (enforced by ESLint boundaries).
// This component takes ConfidenceLevel as an @Input and renders a styled badge.
// OnPush: the input is a primitive string union — Angular can skip checks when it hasn't changed.
import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import type { ConfidenceLevel } from '@med-rag/shared/models';

@Component({
  selector: 'med-confidence-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TitleCasePipe, MatIconModule],
  template: `
    <span
      class="confidence-badge"
      [class]="'confidence-' + level"
      [attr.data-testid]="'confidence-badge'"
    >
      <mat-icon>{{ icon }}</mat-icon>
      {{ level | titlecase }} Confidence
    </span>
  `,
  styles: [`
    .confidence-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 0.85rem;
      font-weight: 500;
    }
    .confidence-high     { background: rgba(34, 197, 94, 0.15); color: #16a34a; }
    .confidence-medium   { background: rgba(234, 179, 8, 0.15);  color: #b45309; }
    .confidence-low      { background: rgba(239, 68, 68, 0.15);  color: #dc2626; }
    .confidence-not_found { background: rgba(107, 114, 128, 0.15); color: #6b7280; }
  `],
})
export class ConfidenceBadgeComponent {
  @Input({ required: true }) level!: ConfidenceLevel;

  get icon(): string {
    const icons: Record<ConfidenceLevel, string> = {
      high: 'verified',
      medium: 'info',
      low: 'warning',
      not_found: 'help_outline',
    };
    return icons[this.level];
  }
}
