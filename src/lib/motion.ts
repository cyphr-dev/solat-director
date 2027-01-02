import { useLayoutEffect, useRef, type RefObject } from 'react'
import { flushSync } from 'react-dom'

const still = matchMedia('(prefers-reduced-motion: reduce)')
const side = () => (document.documentElement.dir === 'rtl' ? -1 : 1)

/** From one screen of the app to another: the old one fades out as the new one fades in, and it comes from the side it lies on. `d` is 1 for further in, -1 for back, 0 for a fade alone. */
export function crossTo(d: number, change: () => void) {
  if (!document.startViewTransition || still.matches || document.hidden) { change(); return }
  const h = document.documentElement
  h.style.setProperty('--go', `${d * side() * 28}px`)
  const made = document.startViewTransition(() => flushSync(change))
  made.ready.catch(() => {}); made.finished.catch(() => {}) // left out when the display changes size on the way, as when it goes full screen
}

/** From one page of a list to the next: the new one comes in from the side it lies on. `at` is where it stands among the others. */
export function useComesIn(ref: RefObject<HTMLElement | null>, at: number) {
  const was = useRef(at)
  useLayoutEffect(() => {
    const d = Math.sign(at - was.current); was.current = at
    if (d && !still.matches) ref.current?.animate([{ opacity: 0, transform: `translateX(${d * side() * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2, .7, .3, 1)' })
  }, [ref, at])
}
