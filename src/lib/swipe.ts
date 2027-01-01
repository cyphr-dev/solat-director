import { useEffect, useRef } from 'react'
import { turnOf, upright } from '@/lib/upright'

/** Calls `turn` with 1 for a swipe to the left and -1 for one to the right, as the reader sees it. Only one clear sideways movement of one finger counts, so that nothing turns by accident during solat. */
export function useSwipe(el: HTMLElement | null, on: boolean, turn: (d: 1 | -1) => void) {
  const now = useRef(turn); now.current = turn
  useEffect(() => {
    if (!el || !on) return
    let from: { x: number; y: number; t: number } | null = null
    const down = (e: TouchEvent) => {
      const { clientX: x, clientY: y } = e.touches[0]
      const edge = x < 28 || x > innerWidth - 28 // the phone's own swipe back begins there
      from = e.touches.length > 1 || edge || (visualViewport?.scale ?? 1) > 1.02 || (e.target as Element).closest('button, a, input, [role=slider]') ? null : { x, y, t: e.timeStamp }
    }
    const up = (e: TouchEvent) => {
      const a = from, p = e.changedTouches[0]; from = null
      if (!a || e.touches.length || e.timeStamp - a.t > 900) return
      const rot = turnOf(el.querySelector('[data-rot]')), [s, t] = [[a.x, a.y], [p.clientX, p.clientY]].map(([x, y]) => upright(new DOMRect(x, y, 0, 0), rot)), dx = t.x - s.x, dy = t.y - s.y
      if (Math.abs(dx) >= 50 && Math.abs(dx) >= 1.7 * Math.abs(dy)) now.current(dx < 0 ? 1 : -1)
    }
    const stop = () => { from = null }
    const o = { passive: true }
    el.addEventListener('touchstart', down, o); el.addEventListener('touchend', up, o); el.addEventListener('touchcancel', stop, o)
    return () => { el.removeEventListener('touchstart', down); el.removeEventListener('touchend', up); el.removeEventListener('touchcancel', stop) }
  }, [el, on])
}
