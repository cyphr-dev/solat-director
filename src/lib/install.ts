import { useEffect, useState } from 'react'

interface InstallPrompt extends Event { prompt: () => Promise<unknown> }
let waiting: InstallPrompt | null = null
const tell = new Set<() => void>()
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); waiting = e as InstallPrompt; tell.forEach((f) => f()) })
addEventListener('appinstalled', () => { waiting = null; tell.forEach((f) => f()) })

/** Gives a function that opens the browser's install window, or null when the browser doesn't offer one or the app is already installed. */
export function useInstall() {
  const [p, setP] = useState(waiting)
  useEffect(() => { const f = () => setP(waiting); f(); tell.add(f); return () => { tell.delete(f) } }, [])
  return p && (() => { p.prompt(); waiting = null; tell.forEach((f) => f()) })
}
