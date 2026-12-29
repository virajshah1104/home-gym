import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as {
  version: string
}

/** The commit being built, so you can tell which build your phone has. */
function commit() {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim()
  } catch {
    return 'local'
  }
}

export default defineConfig({
  // Relative asset paths work at any URL, including a GitHub Pages sub-path
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(`${version} (${commit()})`),
    __BUILD_YEAR__: String(new Date().getFullYear()),
  },
  build: {
    rolldownOptions: {
      output: {
        // Libraries change rarely, so updates don't re-download them
        codeSplitting: { groups: [{ name: 'vendor', test: /node_modules/ }] },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Never reload on its own: that could interrupt a workout
      registerType: 'prompt',
      includeManifestIcons: false,
      manifest: {
        name: 'Home Gym',
        short_name: 'Home Gym',
        description: 'Offline-first workout companion',
        theme_color: '#0A0A0A',
        background_color: '#0A0A0A',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
