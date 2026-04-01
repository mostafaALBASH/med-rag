---
name: angular-component
description: Create Angular 19 components following project conventions. Use this skill whenever creating new Angular components, pages, dialogs, or UI elements. Also use when the user mentions Angular Material, standalone components, signals, or NgRx integration. Trigger even for modifications to existing components.
---

# Angular 19 Component Creation

## Rules
1. Always use **standalone components** (Angular 19 default — no NgModules)
2. Use **OnPush** change detection strategy
3. Import Angular Material modules directly in the component's `imports` array
4. Use **Angular signals** for local component state
5. Use **NgRx** for shared state — dispatch actions from components, select from store
6. Never subscribe to Observables in components — use the `async` pipe or `toSignal()`
7. Use **Tailwind CSS** utilities for layout, **Angular Material** for interactive elements
8. Every component must have a corresponding `.spec.ts` test file

## File Structure
```
feature-name/
├── feature-name.component.ts       # Component class + template (inline or separate)
├── feature-name.component.scss     # Scoped styles (Tailwind + custom)
├── feature-name.component.html     # Template (if not inline)
├── feature-name.component.spec.ts  # Unit tests
└── feature-name.model.ts           # Interfaces/types for this feature
```

## Template
```typescript
import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Store } from '@ngrx/store';
// Import Angular Material modules as needed

@Component({
  selector: 'app-feature-name',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<!-- template here -->`
})
export class FeatureNameComponent {
  private readonly store = inject(Store);
  // Use signals for local state
  readonly isLoading = signal(false);
}
```

## Testing Template
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideMockStore } from '@ngrx/store/testing';

describe('FeatureNameComponent', () => {
  let fixture: ComponentFixture<FeatureNameComponent>;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FeatureNameComponent],
      providers: [provideMockStore({ initialState: {} })]
    }).compileComponents();
    fixture = TestBed.createComponent(FeatureNameComponent);
  });
  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
```
