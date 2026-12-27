import { useCallback, useEffect, useState } from 'react'

/** What was just removed, and how to put it back. It stays for 20 seconds. */
export function useUndo() {
  const [undo, setUndo] = useState<{ run: () => void } | null>(null)
  useEffect(() => { if (!undo) return; const id = setTimeout(() => setUndo(null), 20000); return () => clearTimeout(id) }, [undo])
  return [undo, useCallback((run: (() => void) | null) => setUndo(run && { run: () => { run(); setUndo(null) } }), [])] as const
}
