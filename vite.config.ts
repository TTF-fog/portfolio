import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const base = '/portfolio/'

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: [
        fileURLToPath(new URL('./index.html', import.meta.url)),
        fileURLToPath(new URL('./projects/index.html', import.meta.url)),
      ],
    },
  },
  test: {
    env: { BASE_URL: base },
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
