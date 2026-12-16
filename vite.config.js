import { defineConfig } from 'vite';

// Codespaces 포트 포워딩에서 바로 열리도록 외부 접속 허용
export default defineConfig({
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
});
