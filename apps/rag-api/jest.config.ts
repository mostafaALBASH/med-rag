export default {
  displayName: 'rag-api',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: '<rootDir>/tsconfig.json',
      useESM: true,
    }],
  },
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^@med-rag/shared-api-interfaces$': '<rootDir>/../../libs/shared/api-interfaces/src/index.ts',
    '^@med-rag/shared-config$': '<rootDir>/../../libs/shared/config/src/index.ts',
    '^@med-rag/shared-utils$': '<rootDir>/../../libs/shared/utils/src/index.ts',
  },
  coverageDirectory: '../../coverage/apps/rag-api',
  coverageThreshold: { global: { branches: 70, functions: 70, lines: 70, statements: 70 } },
};
