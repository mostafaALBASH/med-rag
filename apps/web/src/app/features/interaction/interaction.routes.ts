import { Routes } from '@angular/router';

export const INTERACTION_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./interaction-page.component').then((m) => m.InteractionPageComponent),
    data: {
      title: 'Check Drug Interactions | MedRAG',
      description: 'Enter two or more drugs to check for interactions using FDA drug label data.',
    },
  },
];
