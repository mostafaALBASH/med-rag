# Angular Testing

## Trigger
Activate when: writing unit tests, component tests, SSR-specific tests, service tests, NgRx effect tests, integration tests, or configuring test infrastructure in NX.

## Core Patterns

### 1. Jest Configuration in NX (workspace root)
```typescript
// jest.config.ts (workspace root)
export default {
  projects: ['<rootDir>/apps/web', '<rootDir>/apps/rag-api', '<rootDir>/libs/**'],
};
```

```typescript
// apps/web/jest.config.ts
import { getJestProjectsAsync } from '@nx/jest';
export default {
  displayName: 'web',
  preset: '../../jest.preset.js',
  setupFilesAfterFramework: ['<rootDir>/src/test-setup.ts'],
  transform: {
    '^.+\\.(ts|mts|js|html)$': ['jest-preset-angular', { tsconfig: '<rootDir>/tsconfig.spec.json' }]
  },
  coverageThreshold: { global: { branches: 80, functions: 80, lines: 80, statements: 80 } }
};
```

### 2. Component Unit Test with TestBed
```typescript
// drug-input.component.spec.ts
describe('DrugInputComponent', () => {
  let component: DrugInputComponent;
  let fixture: ComponentFixture<DrugInputComponent>;
  let store: MockStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DrugInputComponent, ReactiveFormsModule, NoopAnimationsModule],
      providers: [
        provideMockStore({
          initialState: { interaction: { drugs: [], loading: false } }
        })
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DrugInputComponent);
    component = fixture.componentInstance;
    store = TestBed.inject<MockStore>(MockStore);
    fixture.detectChanges();
  });

  it('should dispatch AddDrug action when form is submitted with valid input', () => {
    const dispatchSpy = jest.spyOn(store, 'dispatch');
    component.drugForm.setValue({ name: 'warfarin' });
    component.addDrug();
    expect(dispatchSpy).toHaveBeenCalledWith(InteractionActions.addDrug({ name: 'warfarin' }));
  });

  it('should disable submit button when drug name is empty', () => {
    component.drugForm.setValue({ name: '' });
    fixture.detectChanges();
    const btn = fixture.debugElement.query(By.css('[data-testid="add-drug-btn"]'));
    expect(btn.nativeElement.disabled).toBe(true);
  });
});
```

### 3. NgRx Effect Tests
```typescript
// interaction.effects.spec.ts
describe('InteractionEffects', () => {
  let effects: InteractionEffects;
  let actions$: Observable<Action>;
  let apiService: jest.Mocked<InteractionApiService>;

  beforeEach(() => {
    actions$ = new Observable();
    const mockApi = { check: jest.fn() };

    TestBed.configureTestingModule({
      providers: [
        InteractionEffects,
        provideMockActions(() => actions$),
        { provide: InteractionApiService, useValue: mockApi }
      ]
    });

    effects = TestBed.inject(InteractionEffects);
    apiService = TestBed.inject(InteractionApiService) as jest.Mocked<InteractionApiService>;
  });

  it('should dispatch checkSuccess when API call succeeds', () => {
    const drugs = ['warfarin', 'aspirin'];
    const result: InteractionResult = { interactions: [...], citations: [...], confidence: 'high' };
    apiService.check.mockReturnValue(of(result));

    actions$ = hot('-a', { a: InteractionActions.check({ drugs }) });
    const expected = cold('-b', { b: InteractionActions.checkSuccess({ result }) });

    expect(effects.checkInteraction$).toBeObservable(expected);
  });

  it('should dispatch checkFailure when API call fails', () => {
    apiService.check.mockReturnValue(throwError(() => new Error('Network error')));

    actions$ = hot('-a', { a: InteractionActions.check({ drugs: ['warfarin'] }) });
    const expected = cold('-b', { b: InteractionActions.checkFailure({ error: 'Network error' }) });

    expect(effects.checkInteraction$).toBeObservable(expected);
  });
});
```

### 4. SSR-Specific Tests — Platform Guards
```typescript
// theme.service.spec.ts — test browser-only code path
describe('ThemeService', () => {
  it('should read from localStorage when running in browser', () => {
    TestBed.configureTestingModule({
      providers: [
        ThemeService,
        { provide: PLATFORM_ID, useValue: 'browser' }
      ]
    });
    localStorage.setItem('theme', 'dark');
    const service = TestBed.inject(ThemeService);
    expect(service.currentTheme()).toBe('dark');
  });

  it('should use default theme when running on server', () => {
    TestBed.configureTestingModule({
      providers: [
        ThemeService,
        { provide: PLATFORM_ID, useValue: 'server' }
      ]
    });
    const service = TestBed.inject(ThemeService);
    expect(service.currentTheme()).toBe('light'); // server default
  });
});
```

### 5. Testing TransferState Behavior
```typescript
describe('InteractionEffects with TransferState', () => {
  it('should use TransferState cache on browser instead of calling API', () => {
    const cachedResult = { interactions: [], citations: [], confidence: 'high' };

    TestBed.configureTestingModule({
      providers: [
        InteractionEffects,
        provideMockActions(() => actions$),
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: TransferState,
          useValue: {
            get: jest.fn().mockReturnValue(cachedResult),
            remove: jest.fn()
          }
        },
        { provide: InteractionApiService, useValue: { check: jest.fn() } }
      ]
    });

    const api = TestBed.inject(InteractionApiService) as jest.Mocked<InteractionApiService>;
    actions$ = hot('-a', { a: InteractionActions.check({ drugs: ['warfarin'] }) });

    effects.checkInteraction$.subscribe(action => {
      expect(action).toEqual(InteractionActions.checkSuccess({ result: cachedResult }));
      expect(api.check).not.toHaveBeenCalled(); // cached — no HTTP call
    });
  });
});
```

### 6. Express Route Integration Test (Supertest)
```typescript
// interactions.routes.spec.ts
import request from 'supertest';
import app from '../../app';

jest.mock('../../services/retrieval/retrieval.service');
jest.mock('../../services/generation/generation.service');

describe('POST /api/interactions/check', () => {
  it('should return interaction result when drugs are provided', async () => {
    const mockRetrieve = jest.mocked(RetrievalService.prototype.retrieve);
    mockRetrieve.mockResolvedValue([/* mock chunks */]);

    const res = await request(app)
      .post('/api/interactions/check')
      .send({ drugs: ['warfarin', 'aspirin'] })
      .expect(200);

    expect(res.body).toMatchObject({
      success: true,
      data: { interactions: expect.any(Array), confidence: expect.any(String) }
    });
  });

  it('should return 400 when drugs array is empty', async () => {
    const res = await request(app)
      .post('/api/interactions/check')
      .send({ drugs: [] })
      .expect(400);

    expect(res.body).toMatchObject({ success: false, error: expect.any(String) });
  });

  it('should return 500 when retrieval service throws', async () => {
    const mockRetrieve = jest.mocked(RetrievalService.prototype.retrieve);
    mockRetrieve.mockRejectedValue(new Error('ChromaDB unavailable'));

    const res = await request(app)
      .post('/api/interactions/check')
      .send({ drugs: ['warfarin'] })
      .expect(500);

    expect(res.body.success).toBe(false);
  });
});
```

### 7. Cypress E2E Test
```typescript
// apps/web/cypress/e2e/interaction-check.cy.ts
describe('Drug Interaction Check', () => {
  beforeEach(() => {
    cy.intercept('POST', '/api/interactions/check', { fixture: 'interaction-result.json' }).as('checkInteraction');
    cy.visit('/');
  });

  it('should display interaction results after submitting two drugs', () => {
    cy.get('[data-testid="drug-input"]').type('warfarin');
    cy.get('[data-testid="add-drug-btn"]').click();
    cy.get('[data-testid="drug-input"]').type('aspirin');
    cy.get('[data-testid="add-drug-btn"]').click();
    cy.get('[data-testid="check-btn"]').click();

    cy.wait('@checkInteraction');
    cy.get('[data-testid="result-panel"]').should('be.visible');
    cy.get('[data-testid="confidence-badge"]').should('contain', 'high');
    cy.get('[data-testid="citation"]').should('have.length.gte', 1);
  });
});
```

### 8. NX Affected Testing
```bash
# Only test changed projects and dependents
nx affected:test --base=main

# Run with coverage
nx affected:test --base=main --coverage

# Specific project
nx test web
nx test rag-api
nx test shared-api-interfaces
```

## Pitfalls

1. **Not mocking external APIs** — tests that hit real openFDA/RxNorm/ChromaDB are slow and flaky. Always use `jest.mock()` for external services.
2. **Missing `NoopAnimationsModule`** — Angular Material animations throw in test environments. Import `NoopAnimationsModule` (or `provideNoopAnimations()`) in TestBed.
3. **Not testing error paths** — happy path tests are insufficient. Always add tests for network errors, invalid input, and edge cases.
4. **TransferState not cleared in tests** — if testing SSR behavior, clear TransferState between tests to avoid cross-test contamination.
5. **`hot` vs `cold` observables** — use `hot` for actions (already running stream), `cold` for HTTP calls (triggered per subscription). Getting these backwards causes incorrect timing in marble tests.

## References

- https://angular.dev/guide/testing
- https://nx.dev/recipes/testing
- https://jestjs.io/docs
- https://playwright.dev/docs
- NgRx testing: https://ngrx.io/guide/store/testing
