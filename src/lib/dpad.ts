import { useEffect } from 'react'
import { OPEN } from '@/lib/back'

/* The arrows of a TV remote, a D-pad or a game controller move from button to button, and OK presses. */
type Dir = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown'
const DIRS: Record<Dir, [x: number, y: number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const STOPS = 'button:not(:disabled), a[href], input, select, [role=slider]'
/** Where the arrows start on a page: its main button, or the solat that comes next. */
const FIRST = '#start, [data-solat][aria-current], #begin'

const root = document.documentElement
const on = () => root.hasAttribute('data-pad')
const solat = () => document.querySelector<HTMLElement>('#stage')
const scope = () => [...document.querySelectorAll<HTMLElement>(OPEN)].at(-1) ?? solat() ?? document.querySelector<HTMLElement>('main') ?? document.body
const focused = () => { const e = document.activeElement as HTMLElement | null; return e?.matches(STOPS) && scope().contains(e) ? e : null }

/** What can be reached now, leaving out what is on another page. */
function stops() {
  return [...scope().querySelectorAll<HTMLElement>(STOPS)].filter((e) => {
    const r = e.getBoundingClientRect(), page = e.closest('[data-flow]')?.parentElement?.getBoundingClientRect()
    if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden' || e.closest('[aria-hidden=true], [inert]')) return false
    return !page || (r.right > page.left + 1 && r.left < page.right - 1 && r.bottom > page.top + 1 && r.top < page.bottom - 1)
  })
}

let last: DOMRect | null = null // where the focus was, in case its button goes away
function focus(e?: HTMLElement | null) {
  if (!e) return
  e.focus({ preventScroll: true }); last = e.getBoundingClientRect()
}
/** Where a button is. A switch counts as its whole line. */
const box = (e: HTMLElement) => ((e.matches('[role=switch]') && e.closest('label')) || e).getBoundingClientRect()
const mid = (r: DOMRect) => [r.left + r.width / 2, r.top + r.height / 2]
function near(to: DOMRect) {
  const [x, y] = mid(to), far = (e: HTMLElement) => { const [a, b] = mid(box(e)); return Math.hypot(a - x, b - y) }
  return stops().sort((a, b) => far(a) - far(b))[0]
}
const first = () => { const all = stops(); return all.find((e) => e.matches(FIRST)) ?? all.find((e) => e.matches('[aria-pressed=true]')) ?? all.find((e) => e.closest('main') && !e.closest('header')) ?? all[0] }

/** The closest stop that way. Something straight ahead wins over something nearer but off to the side. */
function ahead(from: HTMLElement, [dx, dy]: [number, number]) {
  const a = box(from), [ax, ay] = mid(a)
  let best: HTMLElement | null = null, low = Infinity
  if (dy) { // from a row of buttons to the next row, to the nearest in it
    const row = from.closest('[data-row]'), edge = row?.getBoundingClientRect(), gap = (r: DOMRect) => (dy > 0 ? r.top - edge!.bottom : edge!.top - r.bottom)
    const off = (e: HTMLElement) => { const r = box(e); return Math.max(0, r.left - ax, ax - r.right) }
    const inside = row ? stops().filter((e) => { const r = box(e); return row.contains(e) && (dy > 0 ? r.top >= a.bottom - 1 : r.bottom <= a.top + 1) }) : []
    if (inside.length) return inside.sort((x, y) => off(x) - off(y))[0] // a second line in the same row
    const next = row ? stops().filter((e) => !row.contains(e) && gap(box(e)) > -2).sort((x, y) => gap(box(x)) - gap(box(y))) : []
    if (next[0]?.closest('[data-row]')) {
      const near = next[0].closest('[data-row]')!.getBoundingClientRect()
      return next.filter((e) => { const r = e.closest('[data-row]')?.getBoundingClientRect(); return r && r.top < near.bottom && r.bottom > near.top }).sort((x, y) => off(x) - off(y))[0]
    }
  }
  for (const e of stops()) {
    if (e === from) continue
    const b = box(e), [bx, by] = mid(b), past = dx ? (bx - ax) * dx : (by - ay) * dy
    if (past < 2) continue
    const within = b.left >= a.left - 1 && b.right <= a.right + 1 && b.top >= a.top - 1 && b.bottom <= a.bottom + 1
    if (within && dy) continue // the X on a card is reached sideways
    const gap = Math.max(0, dx > 0 ? b.left - a.right : dx < 0 ? a.left - b.right : dy > 0 ? b.top - a.bottom : a.top - b.bottom)
    const aside = Math.max(0, dx ? Math.max(b.top - a.bottom, a.top - b.bottom) : Math.max(b.left - a.right, a.left - b.right))
    if (dx && aside > 0) continue // left and right stay in the row
    const under = !dx && ((b.left >= a.left - 1 && b.right <= a.right + 1) || (a.left >= b.left - 1 && a.right <= b.right + 1)) // one is as wide as the other, or wider
    const score = within ? -1 : gap + aside * 2 + Math.abs(dx ? by - ay : bx - ax) * (under ? .05 : .3)
    if (score < low) { low = score; best = e }
  }
  return best
}

/** At the side of a page, left and right turn to the next page of the same part. */
function turn(dx: number, from: DOMRect) {
  const next = dx > 0 === (root.dir !== 'rtl'), button = [...scope().querySelectorAll<HTMLButtonElement>(`[data-turn=${next ? 'next' : 'back'}][data-more]:not(:disabled)`)].at(-1)
  if (!button) return
  button.click()
  setTimeout(() => focus(near(new DOMRect(dx > 0 ? 0 : innerWidth, from.top, 0, from.height))), 80)
}

let editing: Element | null = null // a list or a number that Up and Down change, after OK
function edit(e: HTMLElement | null) {
  editing?.removeAttribute('data-editing'); editing = e; e?.setAttribute('data-editing', '')
  if (e instanceof HTMLSelectElement) try { e.showPicker() } catch { /* Up and Down still change it */ }
}

/** Gives false when the arrow keeps its usual meaning. */
function move(key: Dir): boolean {
  const stage = solat(), menu = !!document.querySelector(`#tools${OPEN}`), was = focused()
  if (editing && editing === was) return false
  let [x, y] = DIRS[key]
  if (stage) {
    // Left and right turn the pages of the solat. Up and down go to its buttons, and past the last of them back to the reading.
    if (!menu && !(on() && was)) {
      if (x) return false
      root.setAttribute('data-pad', ''); focus(stage.querySelector<HTMLElement>('#nav .go, #menu')); return true
    }
    const rot = stage.dataset.rot
    if (rot === '90') [x, y] = [-y, x]; else if (rot === '270') [x, y] = [y, -x]
  }
  root.setAttribute('data-pad', '')
  if (!was) { focus(last && document.activeElement === document.body ? near(last) : (y > 0 && !stage && stops().find((e) => e.closest('[data-rakaat]'))) || first()); return true } // down goes into the plan
  if (x && was.matches('[role=slider]')) return false
  if (x && was.matches('input') && (was as HTMLInputElement).value) {
    const i = was as HTMLInputElement, at = i.selectionStart
    if (at !== null && at !== ((x > 0) === (getComputedStyle(i).direction !== 'rtl') ? i.value.length : 0)) return false // still inside the text
  }
  const to = ahead(was, [x, y])
  if (to) focus(to)
  else if (stage && !menu) was.blur()
  else if (x && !stage) turn(x, was.getBoundingClientRect())
  return true
}

/** OK on a list or a number. */
function press() {
  const e = focused()
  if (!e) return false
  if (editing === e) { edit(null); return true }
  if (e.matches('select, input[type=number]')) { edit(e); return true }
  return false
}
/** The button that opened each pop-up, to go back to when it closes. */
const doors: { e: HTMLElement; r: DOMRect }[] = [], depth = () => document.querySelectorAll(OPEN).length
const settle = (was = depth()) => [90, 220].forEach((ms) => setTimeout(() => {
  if (!on() || solat()) return
  const now = depth(), door = now < was && doors[now]
  if (door) focus(door.e.isConnected ? door.e : near(door.r))
  else if (document.activeElement === document.body && last) focus(near(last)) // the pressed button is gone
}, ms))

/** A game controller sends the same keys. */
function useController() {
  useEffect(() => {
    let raf = 0, held = '', at = 0
    const send = (key: string) => {
      const to = document.activeElement ?? document.body
      if (to.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })) && key === 'Enter') (to as HTMLElement).click()
    }
    const read = () => {
      raf = requestAnimationFrame(read)
      const p = navigator.getGamepads().find((g) => g?.connected)
      if (!p || document.hidden) return
      const b = (i: number) => p.buttons[i]?.pressed, [x = 0, y = 0] = p.axes
      const key = b(12) || y < -.6 ? 'ArrowUp' : b(13) || y > .6 ? 'ArrowDown' : b(14) || x < -.6 ? 'ArrowLeft' : b(15) || x > .6 ? 'ArrowRight' : b(0) ? 'Enter' : b(1) ? 'Back' : ''
      const t = performance.now()
      if (key === held && !(key.startsWith('Arrow') && t > at)) return
      const again = key === held; held = key; at = t + (again ? 160 : 450)
      if (key === 'Back') back(); else if (key && !(again && solat())) send(key) // held down, it never runs through a solat
    }
    const begin = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(read) }
    const stop = () => { if (!navigator.getGamepads().some((g) => g?.connected)) cancelAnimationFrame(raf) }
    if (navigator.getGamepads?.().some((g) => g?.connected)) begin()
    addEventListener('gamepadconnected', begin); addEventListener('gamepaddisconnected', stop)
    return () => { cancelAnimationFrame(raf); removeEventListener('gamepadconnected', begin); removeEventListener('gamepaddisconnected', stop) }
  }, [])
}
/** One step back, but never out of the app. */
const back = () => { if (history.state?.d || history.state?.dialog) { if (depth()) settle(); history.back() } }

export function useDpad(view: string) {
  useController()
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.isComposing) return
      const done = () => { e.preventDefault(); e.stopImmediatePropagation() }
      if (e.keyCode === 10009 || e.keyCode === 461) { done(); back() } // Back on Samsung and LG remotes
      else if (e.key in DIRS) { if (move(e.key as Dir)) done() }
      else if (e.key === 'Enter') { const e1 = focused(); if (e1) doors[depth()] = { e: e1, r: box(e1) }; if (!e.repeat && press()) done(); settle() }
      else if (e.key === 'Escape' && editing) { done(); edit(null) }
      else if (e.key === 'Escape') settle()
      else if (e.key === 'Tab') root.removeAttribute('data-pad')
    }
    const point = (e: PointerEvent) => {
      root.removeAttribute('data-pad'); edit(null)
      editing = (e.target as Element).closest?.('select, input[type=number]') ?? null // with a mouse, these work as they always do
    }
    const left = (e: FocusEvent) => { if (editing === e.target) { editing?.removeAttribute('data-editing'); editing = null } }
    addEventListener('keydown', key, true); addEventListener('pointerdown', point, true); addEventListener('focusout', left)
    return () => { removeEventListener('keydown', key, true); removeEventListener('pointerdown', point, true); removeEventListener('focusout', left) }
  }, [])
  // A page opened with the arrows starts at its main button.
  useEffect(() => { last = null; if (view === 'pray') return; let tries = 0; const id = setInterval(() => { if (!on() || focused() || ++tries > 20) clearInterval(id); else focus(first()) }, 100); return () => clearInterval(id) }, [view])
}
