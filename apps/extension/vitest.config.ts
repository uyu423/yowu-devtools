import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@yowu-devtools/shared': resolve(__dirname, '../../packages/shared/src'),
    },
  },
  test: {
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/test/**'],
      reporter: ['text-summary', 'json-summary'],
      // Minimum required by AGENTS.md; the deploy workflow enforces it
      thresholds: { lines: 90, statements: 90, functions: 90, branches: 90 },
    },
  },
});
