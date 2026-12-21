import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        landing: resolve(fileURLToPath(new URL('.', import.meta.url)), 'index.html'),
        game: resolve(fileURLToPath(new URL('.', import.meta.url)), 'game.html'),
        play: resolve(fileURLToPath(new URL('.', import.meta.url)), 'play.html')
      }
    }
  },
  server: {
    port: 3000,
    host: true
  }
});

