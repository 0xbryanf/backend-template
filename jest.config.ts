import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  moduleNameMapper: {
    '^lib/(.*)$': '<rootDir>/src/lib/$1',
    '^utils/(.*)$': '<rootDir>/src/utils/$1',
    '^helpers/(.*)$': '<rootDir>/src/lib/helpers/$1',
    '^schema/(.*)$': '<rootDir>/src/schema/$1',
    '^functions/(.*)$': '<rootDir>/src/functions/$1',
    '^controllers/(.*)$': '<rootDir>/src/controllers/$1',
    '^services/(.*)$': '<rootDir>/src/services/$1',
    '^models/(.*)$': '<rootDir>/src/models/$1',
    '^types/(.*)$': '<rootDir>/src/types/$1',
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/migrations/**',
    '!src/index.ts',
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
};

export default config;
