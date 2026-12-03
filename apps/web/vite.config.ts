import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// One config for dev server, production build and Vitest.
export default defineConfig({
  plugins: [react()],
  resolve: {
    // "@/..." is declared once, in tsconfig.base.json ("paths"); Vite 8 reads it natively.
    tsconfigPaths: true,
  },
  server: {
    port: 9002,
    strictPort: true,
  },
  preview: {
    port: 9003,
    strictPort: true,
  },
  test: {
    // Domain/storage tests run in node (they install an in-memory localStorage); component
    // tests opt into jsdom with a `// @vitest-environment jsdom` pragma.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/tests/setup.ts'],
    restoreMocks: true,
    unstubGlobals: true,
  },
});
