// INTERVIEW: @nx/enforce-module-boundaries enforces the dependency graph at lint time.
// This prevents architecture drift — a scope:shared lib can NEVER accidentally import
// from a scope:feat lib. Violations are caught during `nx lint` before code review.

import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: ['**/dist/**', '**/node_modules/**', '**/coverage/**'],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/environments/.*$'],
          depConstraints: [
            // Apps can import from shared, feat, and data-access
            {
              sourceTag: 'scope:app',
              onlyDependOnLibsWithTags: ['scope:shared', 'scope:feat', 'scope:data-access'],
            },
            // Feature libs can import from shared and data-access
            {
              sourceTag: 'scope:feat',
              onlyDependOnLibsWithTags: ['scope:shared', 'scope:data-access'],
            },
            // Data-access can only import from shared
            {
              sourceTag: 'scope:data-access',
              onlyDependOnLibsWithTags: ['scope:shared'],
            },
            // Shared can only import from other shared libs
            {
              sourceTag: 'scope:shared',
              onlyDependOnLibsWithTags: ['scope:shared'],
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {},
  },
  {
    files: ['**/*.js', '**/*.jsx'],
    rules: {},
  },
];
