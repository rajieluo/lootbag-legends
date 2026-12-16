/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` produces one self-contained dist/index.html that runs anywhere.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { chunkSizeWarningLimit: 4000 },
  // Some balance tests run dozens of full fight simulations; CI runners are ~3x slower than local.
  test: { testTimeout: 20000 },
});
