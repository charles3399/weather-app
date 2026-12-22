import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import netlify from '@netlify/vite-plugin'

const off = { enabled: false }
const unusedNetlifyFeatures = { blobs: off, database: off, edgeFunctions: off, images: off }

export default defineConfig(({ command, mode }) => {
  if (command === 'serve' && !process.env.VITEST) {
    // The Netlify plugin does not read .env files, so hand the key to the local
    // functions here. Without a VITE_ prefix it never reaches the browser.
    // loadEnv prefers variables that are already set, so clear ours first: otherwise
    // a key changed while the server is running would be ignored.
    const inherited = process.env.OPENWEATHER_API_KEY
    delete process.env.OPENWEATHER_API_KEY
    const key = loadEnv(mode, process.cwd(), 'OPENWEATHER_').OPENWEATHER_API_KEY || inherited
    if (key) process.env.OPENWEATHER_API_KEY = key
  }

  return {
    // The Netlify plugin runs netlify/functions during local development.
    plugins: [vue(), tailwindcss(), !process.env.VITEST && netlify(unusedNetlifyFeatures)],
    test: {
      environment: 'happy-dom',
      include: ['tests/**/*.test.js'],
      restoreMocks: true
    }
  }
})
