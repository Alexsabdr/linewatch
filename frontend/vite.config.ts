import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

// The demo build is published on GitHub Pages under /linewatch/ and runs without a backend.
const isDemo = process.env.VITE_DEMO === 'true';

export default defineConfig({
  base: isDemo ? '/linewatch/' : '/',
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8080',
      '/ws': { target: 'ws://localhost:8080', ws: true },
    },
  },
  build: {
    // ECharts is a separate, cacheable chunk loaded once; its size is expected.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // ECharts is the heaviest dependency: a separate chunk is cached independently of app code.
        manualChunks: (id) =>
          id.includes('node_modules/echarts') || id.includes('node_modules/zrender') ? 'echarts' : undefined,
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
