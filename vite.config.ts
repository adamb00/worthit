import { resolve } from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { crx } from '@crxjs/vite-plugin';
import tailwind from '@tailwindcss/vite';
import manifest from './manifest.json';

export default defineConfig({
  plugins: [tailwind(), react(), crx({ manifest })],
  build: {
    sourcemap: true,
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        options: resolve(__dirname, 'options.html'),
        debug: resolve(__dirname, 'debug.html'),
      },
    },
  },
});
