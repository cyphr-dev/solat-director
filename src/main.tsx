import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import '@fontsource/amiri/400.css'
import '@fontsource/amiri/700.css'
import '@fontsource/amiri-quran/400.css'
import '@fontsource-variable/geist/wght.css'
import '@fontsource-variable/playfair-display/wght.css'
import '@fontsource-variable/noto-sans/wght.css'
import '@fontsource-variable/noto-sans/wght-italic.css'
import '@/index.css'

{ const q = new URLSearchParams(location.search); if (q.get('g')) document.documentElement.dataset.geo = q.get('g')!; if (q.has('flat')) document.documentElement.dataset.flat = '' }
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
// Offline use, when the app is on your own web address. Some hosts refuse this, and the app works without it.
if (import.meta.env.PROD) navigator.serviceWorker?.register('./sw.js').catch(() => {})
