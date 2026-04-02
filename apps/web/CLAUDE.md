# Angular Frontend Conventions

## Component Rules
- Standalone components only (no NgModules)
- OnPush change detection strategy
- Angular signals for local state
- Import Angular Material directly in component imports array
- Use async pipe or toSignal() — NEVER subscribe in components

## Styling
- Tailwind CSS for layout utilities
- Angular Material for interactive elements (buttons, chips, cards, badges)
- No inline styles — use component .scss files

## State Management
- NgRx for ALL shared state
- HTTP calls happen in Effects, NEVER in components
- Use createActionGroup and createFeature patterns
