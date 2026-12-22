import { defineConfig } from 'vitest/config';

const seed = process.env.SEED;

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    sequence: seed ? { shuffle: true, seed: Number(seed) } : {},
    outputFile: { junit: process.env.JUNIT_FILE || 'reports/junit.xml' },
  },
});
