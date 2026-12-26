import { useCallback, useEffect, useState, type ReactNode } from 'react'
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

/** Stays at the bottom of the home page and the planner: undo, the page's main button once it has scrolled away, and the text size. */
export function BottomBar({ scale, set, t, undo, onUndone, children }: { scale: number; set: SetSettings; t: T; undo: { run: () => void } | null; onUndone: () => void; children?: ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-3 z-30 flex flex-wrap items-end justify-end gap-2 [&>*]:pointer-events-auto">
      {undo && <div className="flex basis-full justify-start pointer-events-none!"><Button id="undo" autoFocus variant="secondary" className="pointer-events-auto shadow-lg" onClick={() => { undo.run(); onUndone() }}><Undo2Icon aria-hidden="true" className="rtl:-scale-x-100" />{t('undo')}</Button></div>}
      {children}
      <div className="ms-auto rounded-lg border border-white/45 bg-slide px-1 shadow-lg [&_.scale]:text-white"><ScaleButtons scale={scale} set={set} t={t} /></div>
    </div>
  )
}
