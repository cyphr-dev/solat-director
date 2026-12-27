import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Undo2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScaleButtons } from '@/components/ScaleButtons'
import type { SetSettings } from '@/lib/settings'
import type { T } from '@/lib/i18n'

/** What was just removed, and how to put it back. It stays for 20 seconds. */
export function useUndo() {
  const [undo, setUndo] = useState<{ run: () => void } | null>(null)
  useEffect(() => { if (!undo) return; const id = setTimeout(() => setUndo(null), 20000); return () => clearTimeout(id) }, [undo])
  return [undo, useCallback((run: (() => void) | null) => setUndo(run && { run }), [])] as const
}

/** Tells when an element at the top of the page is out of sight, or not shown at all on a small screen. */
export function useGone<E extends HTMLElement>() {
  const ref = useRef<E>(null), [gone, setGone] = useState(false)
  useEffect(() => { const o = new IntersectionObserver(([e]) => setGone(!e.isIntersecting)); o.observe(ref.current!); return () => o.disconnect() }, [])
  return [ref, gone] as const
}

/** Stays at the bottom of the home page and the planner: undo, then the page's main button and the text size once those at the top are out of sight. */
export function BottomBar({ scale, set, t, undo, onUndone, scaleGone, children }: { scale: number; set: SetSettings; t: T; undo: { run: () => void } | null; onUndone: () => void; scaleGone: boolean; children?: ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 grid gap-2 sm:inset-x-3 sm:bottom-3">
      {undo && <div className="max-sm:ps-3"><Button id="undo" autoFocus variant="secondary" className="pointer-events-auto shadow-lg" onClick={() => { undo.run(); onUndone() }}><Undo2Icon aria-hidden="true" className="rtl:-scale-x-100" />{t('undo')}</Button></div>}
      {(scaleGone || children) && <div className="pointer-events-auto flex flex-wrap-reverse items-center justify-center gap-2 border-line bg-background px-3 py-1.5 max-sm:border-t sm:justify-self-end sm:rounded-xl sm:border sm:px-1.5 sm:shadow-lg">
        {scaleGone && <ScaleButtons scale={scale} set={set} t={t} />}
        {children}
      </div>}
    </div>
  )
}
