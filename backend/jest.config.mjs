/** @type {import('jest').Config} */
export default {
  // Each test file starts its own in-memory Postgres, so too many at once can run out of memory.
  maxWorkers: '50%',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.test.ts'],
  // Source files import each other with a ".js" ending (required by Node ESM). Map it back to ".ts".
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  transform: {
    '^.+\\.ts$': [
      '@swc/jest',
      { jsc: { parser: { syntax: 'typescript' }, target: 'es2022' }, module: { type: 'commonjs' } },
    ],
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.test.ts',
    // Composition root: only wires real services from environment variables.
    '!src/index.ts',
    // Only opens a network port.
    '!src/start-local-server.ts',
    // Opens the real database connection pool.
    '!src/database/create-database-connection.ts',
    // Declarative table definitions, exercised by the migration tool.
    '!src/database/schema.ts',
    // Command line scripts run by the owner.
    '!src/scripts/**',
  ],
  coverageThreshold: {
    global: { statements: 80, branches: 80, functions: 80, lines: 80 },
    // A glob applies to every matching file on its own: each file needs at least 80%.
    './src/**/*.ts': { statements: 80, branches: 80, functions: 80, lines: 80 },
  },
};
