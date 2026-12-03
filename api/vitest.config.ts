import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/*.spec.ts'],
    env: {
      DATABASE_URL: 'postgresql://test:test@localhost:5434/test',
      JWT_ACCESS_SECRET: 'test-secret-that-is-at-least-32-characters-long',
    },
  },
});
