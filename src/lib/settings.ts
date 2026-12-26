import { useCallback, useState } from 'react'
import type { Place } from '@/lib/times'
import { LANGUAGES, SHOWS, SOLAT, whole, type After, type Pick, type Show, type SolatId } from '@/lib/solat'

export interface Settings {
  solat: SolatId; plans: Partial<Record<SolatId, Pick[][]>>; show: Show
  after: After[]; lang: string; meaning: boolean; translit: boolean
  look: 'light' | 'dark' | 'pure'; scale: number; rot: 0 | 90 | 270
  contrast: boolean; bigButtons: boolean; dwell: boolean
  recent: { solat: SolatId; plan: Pick[][]; at: number }[]
  place: Place | null; method: string; hanafi: boolean
  camera: boolean; timed: boolean; pace: number
}
const KEY = 'solat-director'
export const showAll = (v: boolean) => Object.fromEntries(SHOWS.map((k) => [k, v || k === 'surah'])) as Show
const firstLang = () => {
  for (const l of navigator.languages ?? []) {
    if (/^zh/i.test(l)) return /hant|tw|hk|mo/i.test(l) ? 'zh-Hant' : 'zh-Hans'
    const base = l.split('-')[0]; if (LANGUAGES.some((x) => x.code === base)) return base
  }
  return 'en'
}
function read(): Settings {
  const s: Settings = { solat: 'subuh', plans: {}, show: showAll(true), after: [], lang: firstLang(), meaning: true, translit: true, look: 'dark', scale: 1, rot: 0, contrast: false, bigButtons: false, dwell: false, recent: [], place: null, method: '', hanafi: false, camera: false, timed: true, pace: 45 }
  try { const o = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (o) return { ...s, ...o, show: { ...s.show, ...o.show } } } catch { /* private window: start fresh */ }
  return s
}
export const planOf = (s: Settings): Pick[][] => s.plans[s.solat] ?? SOLAT.find((x) => x.id === s.solat)!.start.map((r) => r.map(whole))
/** Keeps the solat just begun at the top of the recent list, each arrangement once. */
export const remember = (s: Settings): Partial<Settings> => {
  const plan = planOf(s), same = JSON.stringify([s.solat, plan])
  return { recent: [{ solat: s.solat, plan, at: Date.now() }, ...s.recent.filter((x) => JSON.stringify([x.solat, x.plan]) !== same)].slice(0, 12) }
}
export const SCALE = { min: .6, max: 2, step: .1 }

export function useSettings() {
  const [s, setS] = useState(read)
  const set = useCallback((change: Partial<Settings> | ((s: Settings) => Partial<Settings>)) => setS((old) => {
    const next = { ...old, ...(typeof change === 'function' ? change(old) : change) }
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* nothing to keep it in */ }
    return next
  }), [])
  return [s, set] as const
}
export type SetSettings = ReturnType<typeof useSettings>[1]
