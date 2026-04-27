import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Force Vite to use the pre-built browser ESM bundle for tesseract.js
      // instead of the CJS entry which may not resolve browser fields correctly.
      'tesseract.js': resolve(__dirname, 'node_modules/tesseract.js/dist/tesseract.esm.min.js'),
    },
  },
});
