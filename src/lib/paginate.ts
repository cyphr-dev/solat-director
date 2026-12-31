import type { Step, Unit } from '@/lib/solat'
import { isRtl } from '@/lib/i18n'

// Fills the screen with a reading, and continues on another page when the text would get too small.
export interface TextOptions { translit: boolean; meaning: boolean; scale: number }
export interface Laid { step: Step; pages: (Unit[] | null)[]; size: number }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const digits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d])
// Only a plain space parts words: the Quran text uses other spaces inside words.
export const words = (s: string) => s.split(' ').filter(Boolean)
const PAUSE = /[\u06d6-\u06db]$/

export function pageHtml(units: Unit[], size: number, step: Step, o: TextOptions) {
  const ar = units.map((u) => u.minor ? `<span class="bas">${esc(u.ar)}</span>` : esc(u.ar) + (u.n && !u.cut ? `\u00a0<span class="no">\u06dd${digits(u.n)}</span>` : '')).join(' ')
  const line = (k: 'tr' | 'mean') => {
    let last = ''
    return units.map((u) => {
      if (!u[k] || (u[k] === last && u.n)) return '' // some translations give one text for several ayat
      last = u[k]
      return (u.n ? `<sup>${u.n}</sup>` : '') + esc(u[k]) + (u.cut ? ' …' : '')
    }).filter(Boolean).join(' ')
  }
  let h = `<div class="ar${step.doa ? ' d' : ''}" lang="ar" style="font-size:${size}px">${ar}</div>`
  if (o.translit) h += `<div class="trl" lang="ar-Latn" dir="ltr" style="font-size:${Math.max(15, size * .4)}px">${line('tr')}</div>`
  if (o.meaning) h += `<div class="mean" lang="${step.lang}" dir="${isRtl(step.lang) ? 'rtl' : 'ltr'}" style="font-size:${Math.max(15, size * .36)}px">${line('mean')}</div>`
  return h
}

/** Cuts one long ayah after `take` Arabic words. The other lines follow word for word when their word counts match, else in proportion. */
function cutUnit(u: Unit, take: number): [Unit, Unit] {
  const W = words(u.ar)
  const part = (s: string) => {
    const w = words(s), one = w.length < 3 && s.length > 12 ? [...s] : w // Chinese, Japanese, Thai: no spaces
    const k = one.length === W.length ? take : Math.round((one.length * take) / W.length)
    const glue = one === w ? ' ' : ''
    return [one.slice(0, k).join(glue), one.slice(k).join(glue)]
  }
  const [t1, t2] = part(u.tr), [m1, m2] = part(u.mean)
  return [{ ...u, ar: W.slice(0, take).join(' '), tr: t1, mean: m1, cut: true }, { ...u, ar: W.slice(take).join(' '), tr: t2, mean: m2 }]
}

const count = (us: Unit[]) => us.reduce((n, u) => n + words(u.ar).length, 0)
const lone = (us: Unit[]) => count(us) < 4
const LONG = 8 // words in an ayah that may be cut to give a lone word company
const join = (a: Unit, b: Unit): Unit => { const by = (x: string, y: string) => x + (/\s/.test(x + y) ? ' ' : '') + y; return { ...b, ar: `${a.ar} ${b.ar}`, tr: by(a.tr, b.tr), mean: by(a.mean, b.mean) } }

/** Gives every page with only a word or two the end of the page before it, or the beginning of the page after it, where that fits. */
function share(pages: Unit[][], fits: (us: Unit[]) => boolean, room: (page: Unit[], u: Unit) => number) {
  for (let i = pages.length - 1; i >= 0; i--) {
    if (!lone(pages[i])) continue
    const swap = (at: number, a: Unit[], b: Unit[]) => !lone(a) && !lone(b) && fits(a) && fits(b) && !!pages.splice(at, 2, a, b)
    const before = pages[i - 1], after = pages[i + 1], u = before?.at(-1), v = after?.[0]
    if (u) {
      const rest = before.slice(0, -1), page = pages[i], n = words(u.ar).length
      if (!u.cut && swap(i - 1, rest, [u, ...page])) continue
      if (n >= LONG) {
        const W = words(u.ar), at = Array.from({ length: n - 7 }, (_, k) => k + 4).sort((a, b) => +PAUSE.test(W[b - 1]) - +PAUSE.test(W[a - 1]) || Math.abs(a - n / 2) - Math.abs(b - n / 2)) // at a pause mark, else near the middle
        if (at.some((k) => { const [a, b] = cutUnit(u, k); return swap(i - 1, [...rest, a], u.cut ? [join(b, page[0]), ...page.slice(1)] : [b, ...page]) })) continue
      }
    }
    if (v && words(v.ar).length >= LONG && !pages[i].at(-1)!.cut) { const [a, b] = cutUnit(v, room(pages[i], v)); swap(i, [...pages[i], a], [b, ...after.slice(1)]) }
  }
}

export function paginate(step: Step, box: HTMLElement, probe: HTMLElement, o: TextOptions): Laid {
  if (!step.units || step.start) return { step, pages: [null], size: 0 }
  const w = box.clientWidth, h = box.clientHeight
  probe.style.width = w + 'px'
  const base = Math.max(18, .074 * o.scale * Math.sqrt(w * h))
  const fits = (us: Unit[], size: number) => { probe.innerHTML = pageHtml(us, size, step, o); return probe.scrollHeight <= h && probe.scrollWidth <= w + 1 }

  // as many words of a long ayah as fit after `page`, turning the page at a pause mark when one is near
  const room = (page: Unit[], u: Unit, size: number) => {
    const W = words(u.ar)
    let lo = 1, hi = W.length - 1
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (fits([...page, cutUnit(u, m)[0]], size)) lo = m; else hi = m - 1 }
    for (let i = lo; i > lo / 2; i--) if (PAUSE.test(W[i - 1])) return i
    return lo
  }
  const fill = (size: number) => {
    const pages: Unit[][] = [], todo = [...step.units!]
    let page: Unit[] = []
    while (todo.length) {
      const u = todo[0]
      if (fits([...page, u], size)) { page.push(u); todo.shift(); continue }
      if (page.some((x) => !x.minor)) { pages.push(page); page = []; continue }
      if (words(u.ar).length < 2) { page.push(u); todo.shift(); continue }
      const [a, b] = cutUnit(u, room(page, u, size))
      pages.push([...page, a]); page = []; todo[0] = b
    }
    if (page.length) pages.push(page)
    return pages
  }
  let start = base, pages = fill(base)
  if (pages.length > 1 && pages.some(lone)) {
    // a word or two alone on a page: slightly smaller text may save the page, else the page beside it shares its words
    for (const k of [.96, .92, .88]) { const p = fill(base * k); if (p.length < pages.length && !p.some(lone)) { pages = p; start = base * k; break } }
    if (start === base) share(pages, (us) => fits(us, base), (page, u) => room(page, u, base))
  }
  // Grow short readings to fill the screen, all pages of one reading alike. Shrink only a word too long for its line.
  let size = start
  if (pages.every((p) => fits(p, start))) {
    let hi = base * 2.2
    while (hi - size > 1.5) { const m = (size + hi) / 2; if (pages.every((p) => fits(p, m))) size = m; else hi = m }
  } else while (size > 14 && !pages.every((p) => fits(p, size))) size *= .93
  probe.innerHTML = ''
  return { step, pages, size }
}
