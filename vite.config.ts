// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.

import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './', // relative paths so the build works from app://
  resolve: {
    alias: [
      // taglib-wasm doesn't export its .wasm file, so alias it for
      // the 'taglib-web.wasm?url' import in src/tags.ts
      {
        find: /^taglib-web\.wasm/,
        replacement: fileURLToPath(
          new URL('./node_modules/taglib-wasm/dist/taglib-web.wasm', import.meta.url),
        ),
      },
    ],
  },
  // Pre-bundling breaks taglib-wasm's loader
  optimizeDeps: { exclude: ['taglib-wasm'] },
})
