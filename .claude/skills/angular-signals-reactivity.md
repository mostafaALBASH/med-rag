# Angular Signals & Reactivity

## Trigger
Activate when: using Angular signals, computed values, effects, signal-based inputs, zoneless Angular, converting RxJS observables to signals, signal stores, or discussing change detection strategy.

## Core Patterns

### 1. Signals API
```typescript
import { signal, computed, effect } from '@angular/core';

@Component({ changeDetection: ChangeDetectionStrategy.OnPush })
export class DrugInputComponent {
  // Writable signal
  readonly drugs = signal<string[]>([]);
  readonly query = signal('');

  // Computed — automatically re-derives when dependencies change
  readonly drugCount = computed(() => this.drugs().length);
  readonly isValid = computed(() => this.drugs().length >= 2);

  // Effect — runs side effects when signals change
  private queryEffect = effect(() => {
    console.log('Query changed:', this.query()); // tracked automatically
  });

  addDrug(name: string) {
    this.drugs.update(d => [...d, name]);
  }
}
```

### 2. Signal-Based Inputs (Angular 17.1+)
```typescript
import { input, output, model } from '@angular/core';

@Component({ selector: 'app-confidence-badge' })
export class ConfidenceBadgeComponent {
  // Required signal input
  level = input.required<'high' | 'medium' | 'low'>();

  // Optional with default
  label = input('Confidence');

  // Two-way binding model signal
  value = model('');

  // Output
  clicked = output<void>();

  protected badgeClass = computed(() => ({
    'badge-high': this.level() === 'high',
    'badge-medium': this.level() === 'medium',
    'badge-low': this.level() === 'low',
  }));
}
```

### 3. toSignal — Convert Observable to Signal
```typescript
import { toSignal } from '@angular/core/rxjs-interop';

@Component({ ... })
export class ResultPanelComponent {
  private store = inject(Store);

  // Observable → Signal (no manual subscription/unsubscription)
  result = toSignal(this.store.select(selectInteractionResult), { initialValue: null });
  isLoading = toSignal(this.store.select(selectLoading), { initialValue: false });

  // Template: {{ result()?.interactions?.length }}
}
```

### 4. toObservable — Convert Signal to Observable
```typescript
import { toObservable } from '@angular/core/rxjs-interop';

@Injectable({ providedIn: 'root' })
export class SearchService {
  readonly query = signal('');

  // Signal → Observable (useful for debounce, switchMap)
  readonly results$ = toObservable(this.query).pipe(
    debounceTime(300),
    distinctUntilChanged(),
    filter(q => q.length >= 2),
    switchMap(q => this.api.autocomplete(q))
  );
}
```

### 5. Zoneless Angular
```typescript
// app.config.ts — opt into experimental zoneless
import { provideExperimentalZonelessChangeDetection } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideExperimentalZonelessChangeDetection(), // replaces provideZoneChangeDetection
    // ...
  ]
};
```
```json
// angular.json — remove zone.js polyfill
{ "polyfills": [] }
```

### 6. Custom Signal Store (lightweight alternative to NgRx)
```typescript
// libs/data-access/api/src/lib/interaction.store.ts
import { signalStore, withState, withMethods, withComputed } from '@ngrx/signals';

type InteractionState = {
  drugs: string[];
  result: InteractionResult | null;
  loading: boolean;
  error: string | null;
};

export const InteractionStore = signalStore(
  { providedIn: 'root' },
  withState<InteractionState>({ drugs: [], result: null, loading: false, error: null }),
  withComputed(({ result }) => ({
    hasResult: computed(() => result() !== null),
    confidence: computed(() => result()?.confidence ?? null),
  })),
  withMethods((store, api = inject(InteractionApiService)) => ({
    async checkInteraction(drugs: string[]) {
      patchState(store, { loading: true, error: null });
      try {
        const result = await firstValueFrom(api.check(drugs));
        patchState(store, { result, loading: false });
      } catch (e) {
        patchState(store, { error: 'Failed to check interaction', loading: false });
      }
    }
  }))
);
```

### 7. Change Detection with Signals — OnPush is the default
```typescript
// With signals + OnPush, Angular only checks this component when:
// 1. A signal it reads changes
// 2. An Input changes
// 3. An async pipe emits
// 4. Manually triggered via ChangeDetectorRef.markForCheck()

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>{{ drugCount() }} drugs selected</div>
    @if (isLoading()) { <mat-spinner /> }
  `
})
```

## Pitfalls

1. **Reading signals in constructors** — only reads inside computed/effect/template are tracked. Reading in a constructor is fine but not reactive.
2. **Effects creating infinite loops** — if an effect writes to a signal it also reads, it will loop. Use `untracked()` to read without tracking.
3. **`effect()` in non-injection context** — effects must be created in injection context (constructor or field initializer). Never create them in lifecycle hooks unless using `runInInjectionContext`.
4. **`toSignal()` without `initialValue`** — returns `undefined` initially. Always provide `{ initialValue: null }` to keep TypeScript happy with strict null checks.
5. **Zoneless + third-party libs** — some libs (chart.js wrappers, etc.) trigger change detection via Zone.js monkey-patching. In zoneless mode, these won't trigger updates. Wrap in `effect()` or manual `markForCheck()`.
6. **Mutating signal values directly** — signals are immutable. Use `.set()` to replace or `.update(fn)` to derive new value. Never mutate the contained object in place.

## Interview Gold

**Q: What is the difference between signals and RxJS?**
A: Push vs pull reactivity. RxJS is push-based — you subscribe to a stream of values and react to emissions. Signals are pull-based — you declare a signal and Angular's change detection pulls its current value when rendering. Signals are synchronous, simpler for local component state, and require no subscription management. RxJS is still superior for async operations (HTTP, debounce, complex transformations). `toSignal` and `toObservable` bridge the two worlds.

**Q: How do signals improve performance compared to Zone.js?**
A: Zone.js triggers change detection for ANY async operation (setTimeout, HTTP, DOM events) in the entire component tree. With signals, Angular knows exactly which components depend on which signals (tracked automatically during template rendering). Only components whose signals changed are re-rendered. Combined with OnPush, this is dramatically more efficient.

**Q: When would you use NgRx vs Signal Store vs local signals?**
A: (1) **Local signals** — ephemeral UI state: form values, toggle state, loading spinners scoped to one component. (2) **Signal Store** (`@ngrx/signals`) — feature-level shared state accessed by multiple related components, simpler to set up than full NgRx. (3) **NgRx (full)** — app-wide state that must be debugged with Redux DevTools, complex side effects via Effects, or teams that need strict unidirectional data flow guarantees.

**Q: What is `computed()` and how is it different from a getter?**
A: `computed()` memoizes its result and only recomputes when its signal dependencies change. A regular getter re-runs on every change detection cycle. `computed()` is lazy (never runs until read) and tracked (Angular knows which templates depend on it). This makes it far more efficient for derived values in high-frequency scenarios.

## References

- https://angular.dev/guide/signals
- https://angular.dev/guide/signals/inputs
- https://angular.dev/guide/change-detection
- https://ngrx.io/guide/signals
