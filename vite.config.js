import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './', // Use relative paths for Electron compatibility
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'json-summary'],
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/test/**', 'src/**/*.test.{js,jsx}'],
      // Fixed floors: the CI fails only below them (no autoUpdate). Global floor = coverage measured
      // when the tests were set up. Add a line per refactored file (80 % of lines) and per mission
      // folder (100 %), e.g. 'src/utils/gameUtils.js': { lines: 80 }, 'src/features/i18n/**': { lines: 100 }.
      thresholds: {
        lines: 3,
        statements: 3,
        functions: 3,
        branches: 0,
        'src/utils/soundManager.js': { lines: 80 },
        'src/utils/mobDisplayUtils.js': { lines: 80 },
        'src/utils/achievementUtils.js': { lines: 80 },
        'src/utils/gameUtils.js': { lines: 80 },
      },
    },
  },
});
