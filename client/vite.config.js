import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  css: {
    preprocessorOptions: {
      scss: {
        // Bootstrap 4 uses Sass features that newer versions drop. Keep Sass
        // at 1.x until Bootstrap is replaced.
        quietDeps: true,
        silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'slash-div', 'abs-percent']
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
