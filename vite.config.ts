import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

/** Lists the files the service worker saves for offline use, with a version that changes when any of them does. */
const offline = (): Plugin => ({
  name: 'offline',
  apply: 'build',
  closeBundle() {
    const files = (readdirSync('dist', { recursive: true }) as string[]).filter((f) => /^(assets\/.*\.(js|css|woff2)|q\/.*\.json|photos\/.*\.(jpg|webp)|[^/]+\.(png|svg|webmanifest))$/.test(f)).sort()
    const version = createHash('sha256')
    for (const f of ['index.html', ...files]) version.update(f).update(readFileSync('dist/' + f))
    const sw = readFileSync('public/sw.js', 'utf8').replace('__VERSION__', version.digest('hex').slice(0, 12)).replace("'__FILES__'", JSON.stringify(['./', ...files].join('\n')))
    writeFileSync('dist/sw.js', sw)
  },
})

// base './' lets the built folder run from any address, including a subfolder.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), offline()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { chunkSizeWarningLimit: 900 },
})
