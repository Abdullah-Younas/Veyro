import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: false,
    lib: {
      entry: resolve(process.cwd(), 'src/content/index.js'),
      name: 'VeyroContent',
      formats: ['iife'],
      fileName: () => 'veyro-content.js'
    },
    rollupOptions: {
      output: { inlineDynamicImports: true }
    }
  }
});
