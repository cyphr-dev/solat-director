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
  // The words of the intention belong to the page. They take part in the measuring, so the space around the page never changes size.
  let h = `${step.say ? `<p class="say">${esc(step.say)}</p>` : ''}<div class="ar${step.doa ? ' d' : ''}" lang="ar" style="font-size:${size}px">${ar}</div>`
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

export function paginate(step: Step, box: HTMLElement, probe: HTMLElement, o: TextOptions): Laid {
  if (!step.units) return { step, pages: [null], size: 0 }
  const w = box.clientWidth, h = box.clientHeight
  probe.style.width = w + 'px'
  const base = Math.max(18, .074 * o.scale * Math.sqrt(w * h))
  const fits = (us: Unit[], size: number) => { probe.innerHTML = pageHtml(us, size, step, o); return probe.scrollHeight <= h && probe.scrollWidth <= w + 1 }

  const pages: Unit[][] = [], todo = [...step.units]
  let page: Unit[] = []
  while (todo.length) {
    const u = todo[0]
    if (fits([...page, u], base)) { page.push(u); todo.shift(); continue }
    if (page.some((x) => !x.minor)) { pages.push(page); page = []; continue }
    const W = words(u.ar)
    let lo = 1, hi = W.length - 1
    if (hi < 1) { page.push(u); todo.shift(); continue }
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (fits([...page, cutUnit(u, m)[0]], base)) lo = m; else hi = m - 1 }
    for (let i = lo; i > lo / 2; i--) if (PAUSE.test(W[i - 1])) { lo = i; break } // prefer to turn the page at a pause mark
    const [a, b] = cutUnit(u, lo)
    pages.push([...page, a]); page = []; todo[0] = b
  }
  if (page.length) pages.push(page)
  // Grow short readings to fill the screen, all pages of one reading alike. Shrink only a word too long for its line.
  let size = base
  if (pages.every((p) => fits(p, base))) {
    let hi = base * 2.2
    while (hi - size > 1.5) { const m = (size + hi) / 2; if (pages.every((p) => fits(p, m))) size = m; else hi = m }
  } else while (size > 14 && !pages.every((p) => fits(p, size))) size *= .93
  probe.innerHTML = ''
  return { step, pages, size }
}
