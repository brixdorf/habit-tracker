import { defineConfig } from 'vite-plus';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  root: 'client',
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  test: {
    root: '.',
    include: ['server/test/*.test.js'],
  },
  fmt: {
    singleQuote: true,
    printWidth: 110,
    trailingComma: 'es5',
    ignorePatterns: ['*.md', 'pnpm-lock.yaml'],
  },
});
