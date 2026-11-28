/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        // Long-term cacheable vendor chunks (app code changes don't invalidate them).
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          // Vite normalises module ids to forward slashes (also on Windows).
          if (/\/node_modules\/(react|react-dom|scheduler|react-router)\//.test(id)) return 'react'
          if (/\/node_modules\/(i18next|react-i18next|i18next-browser-languagedetector)\//.test(id))
            return 'i18n'
          if (id.includes('@tanstack')) return 'query'
          if (id.includes('@supabase')) return 'supabase'
          if (/\/node_modules\/(zod|react-hook-form|@hookform)\//.test(id)) return 'forms'
          if (/\/node_modules\/(recharts|d3-|victory-vendor)/.test(id)) return 'charts'
          return undefined
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
})
