/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { buildEngine } from './tools/engine.mjs';

// `npm run build` produces one self-contained dist/index.html that runs anywhere.
export default defineConfig(async ({ command }) => ({
  plugins: [viteSingleFile()],
  build: { chunkSizeWarningLimit: 4000 },
  // Which rules this build plays by, for the server that checks its runs (src/game/runLog.ts).
  define: command === 'build' ? { 'import.meta.env.VITE_ENGINE': JSON.stringify((await buildEngine()).id) } : {},
  // Some balance tests run dozens of full fight simulations; CI runners are ~3x slower than local.
  test: { testTimeout: 20000 },
}));
