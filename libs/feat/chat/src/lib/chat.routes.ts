// INTERVIEW: The feature lib exports its own CHAT_ROUTES constant.
// The consuming app (apps/web) uses loadChildren() pointing to this export.
// This is the standard Nx pattern: feature libs are self-contained routing units.
// Any future shell app can lazy-load this feature without pulling in apps/web internals.
import { Routes } from '@angular/router';

export const CHAT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./interaction-page/interaction-page.component').then(
        (m) => m.InteractionPageComponent
      ),
    data: {
      title: 'Check Drug Interactions | MedRAG',
      description: 'Enter two or more drugs to check for interactions using FDA drug label data.',
    },
  },
];
