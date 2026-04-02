/** @type {import('jest').Config} */
module.exports = {
  displayName: 'web',
  testEnvironment: 'jsdom',
  preset: '../../jest.preset.js',
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  coverageDirectory: '../../coverage/apps/web',
  transform: {
    '^.+\\.(ts|mjs|js|html)$': [
      'jest-preset-angular',
      {
        tsconfig: '<rootDir>/tsconfig.spec.json',
        stringifyContentPathRegex: '\\.(html|svg)$',
      },
    ],
  },
  transformIgnorePatterns: ['node_modules/(?!.*\\.mjs$)'],
  snapshotSerializers: [
    'jest-preset-angular/build/serializers/no-ng-attributes',
    'jest-preset-angular/build/serializers/ng-snapshot',
    'jest-preset-angular/build/serializers/html-comment',
  ],
  moduleNameMapper: {
    '^@med-rag/shared/api-interfaces$': '<rootDir>/../../libs/shared/api-interfaces/src/index.ts',
    '^@med-rag/shared/config$': '<rootDir>/../../libs/shared/config/src/index.ts',
    '^@med-rag/shared/utils$': '<rootDir>/../../libs/shared/utils/src/index.ts',
    '^@med-rag/shared/models$': '<rootDir>/../../libs/shared/models/src/index.ts',
    '^@med-rag/shared/ui$': '<rootDir>/../../libs/shared/ui/src/index.ts',
    '^@med-rag/data-access/api$': '<rootDir>/../../libs/data-access/api/src/index.ts',
    '^@med-rag/feat/chat$': '<rootDir>/../../libs/feat/chat/src/index.ts',
  },
};
