import { useEffect, useRef } from 'react'

/** What is open over the page, leaving out what is on its way out. */
export const OPEN = '[role=dialog]:not([data-state=closed])'

/** While something is open over the page, the browser's Back button, or Back on a remote, closes it instead of leaving the page. */
export function useBackCloses(open: boolean, onClose: () => void) {
  const close = useRef(onClose); close.current = onClose
  useEffect(() => {
    if (!open) return
    let mine = false, level = 0 // one thing can open another
    const id = setTimeout(() => { level = (history.state?.dialog ?? 0) + 1; history.pushState({ ...history.state, dialog: level }, ''); mine = true })
    const back = () => { if (mine && (history.state?.dialog ?? 0) < level) { mine = false; close.current() } }
    addEventListener('popstate', back)
    // The step is still there to take, unless the app has already gone further back.
    return () => { clearTimeout(id); removeEventListener('popstate', back); if (mine && (history.state?.dialog ?? 0) >= level) history.back() }
  }, [open])
}
/** Runs once the thing that is closing has taken its step back in the browser's history. */
export function afterClose(run: () => void) {
  if (!history.state?.dialog) { run(); return }
  addEventListener('popstate', run, { once: true })
}
