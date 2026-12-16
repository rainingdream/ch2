import { defineConfig } from 'vite';
import { resolve } from 'path';

// Codespaces 포트 포워딩에서 바로 열리도록 외부 접속 허용
export default defineConfig({
  base: './',
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        lab: resolve(__dirname, 'lab.html'),
      },
    },
  },
});
