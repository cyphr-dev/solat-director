import { useEffect } from 'react'

const HOLD = 1200
/** Presses a button once the pointer has rested on it. For eye trackers and head pointers that can move the pointer but not click. */
export function useDwell(on: boolean) {
  useEffect(() => {
    if (!on) return
    let el: HTMLElement | null = null, t0 = 0, raf = 0
    const clear = () => { cancelAnimationFrame(raf); el?.classList.remove('dwelling'); el?.style.removeProperty('--dwell') }
    const tick = () => {
      if (!el?.isConnected) { clear(); el = null; return }
      const f = (performance.now() - t0) / HOLD
      el.style.setProperty('--dwell', Math.min(100, f * 100) + '%')
      if (f < 1) { raf = requestAnimationFrame(tick); return }
      const press = el; clear(); press.click() // once: look away and back to press again
    }
    const move = (e: PointerEvent) => {
      const hit = (e.target as Element | null)?.closest?.<HTMLElement>('button, summary, label, [role=option]') ?? null
      if (hit === el) return
      clear(); el = hit
      if (el && !(el as HTMLButtonElement).disabled) { t0 = performance.now(); el.classList.add('dwelling'); tick() }
    }
    document.addEventListener('pointerover', move)
    return () => { document.removeEventListener('pointerover', move); clear() }
  }, [on])
}
