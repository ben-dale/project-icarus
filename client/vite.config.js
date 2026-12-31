import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  css: {
    preprocessorOptions: {
      scss: {
        // Bootstrap 5 does not compile with Sass 2, and Vite 8 only accepts
        // Sass 1. Keep Sass at 1.x until both support it.
        quietDeps: true,
        silenceDeprecations: ['import']
      }
    }
  },
  build: {
    outDir: '../server/public',
    emptyOutDir: true
  },
  server: {
    port: 8080,
    proxy: {
      '/socket.io': { target: 'http://localhost:3000', ws: true }
    }
  },
  test: {
    environment: 'jsdom'
  }
})
