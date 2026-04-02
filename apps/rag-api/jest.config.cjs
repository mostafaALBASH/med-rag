/** @type {import('jest').Config} */
module.exports = {
  displayName: 'rag-api',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: '<rootDir>/tsconfig.spec.json',
      useESM: true,
    }],
  },
  extensionsToTreatAsEsm: ['.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!(p-queue|eventemitter3)/)',
  ],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^@med-rag/shared/api-interfaces$': '<rootDir>/../../libs/shared/api-interfaces/src/index.ts',
    '^@med-rag/shared/config$': '<rootDir>/../../libs/shared/config/src/index.ts',
    '^@med-rag/shared/utils$': '<rootDir>/../../libs/shared/utils/src/index.ts',
    '^@med-rag/shared/models$': '<rootDir>/../../libs/shared/models/src/index.ts',
    '^p-queue$': '<rootDir>/__mocks__/p-queue.cjs',
  },
  coverageDirectory: '../../coverage/apps/rag-api',
  coverageThreshold: { global: { branches: 60, functions: 60, lines: 70, statements: 70 } },
};
