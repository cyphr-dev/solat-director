import { useCallback, useState, useSyncExternalStore } from 'react'
import type { T } from '@/lib/i18n'
import type { Place } from '@/lib/times'
import { LANGUAGES, MAX_RAKAAT, SHOWS, shortSeries, solatOf, whole, withRows, type After, type Pick, type Plan, type Series, type Show, type SolatId } from '@/lib/solat'

/** A solat begun before. A saved solat is kept by its id, so the list always shows it as it is now. */
export type Recent = { at: number; solat: SolatId; plan: Pick[][] } | { at: number; preset: string }
export type Look = 'auto' | 'light' | 'dark' | 'pure'
export interface Settings {
  solat: SolatId; plans: Partial<Record<SolatId, Pick[][]>>; show: Show
  /** the user's own saved solat, and which of them is open ('' for none) */
  presets: Plan[]; preset: string
  after: After[]; lang: string; meaning: boolean; translit: boolean
  /** auto: light or dark, as the device is set */
  look: Look; scale: number; rot: 0 | 90 | 270
  contrast: boolean; bigButtons: boolean; dwell: boolean
  recent: Recent[]
  place: Place | null; method: string; hanafi: boolean
  camera: boolean; timed: boolean; pace: number
  /** the pages of the home page hadith wait to be turned by hand */
  hold: boolean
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
  const s: Settings = { solat: 'subuh', plans: {}, show: showAll(true), presets: [], preset: '', after: [], lang: firstLang(), meaning: true, translit: true, look: 'auto', scale: 1, rot: 0, contrast: false, bigButtons: false, dwell: false, recent: [], place: null, method: '', hanafi: false, camera: false, timed: true, pace: 45, hold: false }
  try { const o = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (o) return { ...s, ...o, show: { ...s.show, ...o.show } } } catch { /* private window: start fresh */ }
  return s
}
const usual = (s: Settings, solat: SolatId, plan?: Pick[][]): Plan => {
  const { r, start } = solatOf(solat)
  return { id: '', name: '', solat, r, rows: plan ?? start.map((row) => row.map(whole)), show: s.show, after: s.after, awal: true }
}
/** The solat that is open in the planner. */
export const planOf = (s: Settings): Plan => s.presets.find((x) => x.id === s.preset) ?? usual(s, s.solat, s.plans[s.solat])
export const recentPlan = (s: Settings, x: Recent): Plan | undefined => ('preset' in x ? s.presets.find((p) => p.id === x.preset) : usual(s, x.solat, x.plan))
/** The surahs of the last time this solat was begun, when they differ from those there now. */
export const lastRows = (s: Settings): Pick[][] | undefined => {
  const now = planOf(s), x = s.recent.find((y) => 'solat' in y && y.solat === s.solat)
  return !now.id && x && 'plan' in x && JSON.stringify(x.plan) !== JSON.stringify(now.rows) ? x.plan : undefined
}
/** Changes the open solat: in the saved one, or in the settings that the usual ones share. */
export const changePlan = (s: Settings, x: Partial<Omit<Plan, 'id' | 'solat'>>): Partial<Settings> => {
  const p = planOf(s)
  if (p.id) return { presets: s.presets.map((y) => (y.id === p.id ? { ...y, ...x } : y)) }
  return { show: x.show ?? s.show, after: x.after ?? s.after, plans: x.rows ? { ...s.plans, [s.solat]: x.rows } : s.plans }
}
/** Saves a new solat and opens it. There is a row for every rakaat it could have, so lowering the number loses no surahs. */
export const savePreset = (s: Settings, from: Omit<Plan, 'id'>): Partial<Settings> => {
  const id = Date.now().toString(36)
  return { presets: [...s.presets, { ...from, id, rows: Array.from({ length: MAX_RAKAAT }, (_, i) => from.rows[i] ?? []) }], preset: id }
}
export const newPlan = (name: string, r: number): Omit<Plan, 'id'> => ({ name, solat: null, r, rows: [], show: { ...showAll(true), qunut: false }, after: [], awal: true })
/** A series begins with a short surah in every rakaat, because there are many to fill. */
export const newSeries = (name: string, x: Omit<Series, 'sets' | 'end'>): Omit<Plan, 'id'> => {
  const series = { ...x, sets: [], end: [] }, plan = { ...newPlan(name, x.r), id: '', series }
  return { ...plan, series: withRows(series, shortSeries(plan)) }
}
export const removePreset = (s: Settings, id: string): Partial<Settings> => ({
  presets: s.presets.filter((x) => x.id !== id), preset: s.preset === id ? '' : s.preset, recent: s.recent.filter((x) => !('preset' in x && x.preset === id)),
})
/** Keeps the solat just begun at the top of the recent list, each arrangement once. */
export const remember = (s: Settings): Partial<Settings> => {
  const p = planOf(s), at = Date.now(), now: Recent = p.id ? { at, preset: p.id } : { at, solat: s.solat, plan: p.rows }
  const what = (x: Recent) => JSON.stringify('preset' in x ? x.preset : [x.solat, x.plan])
  return { recent: [now, ...s.recent.filter((x) => what(x) !== what(now))].slice(0, 12) }
}
export const SCALE = { min: .6, max: 2, step: .1 }

const LOOKS: Look[] = ['auto', 'light', 'dark', 'pure']
export const looks = (t: T) => LOOKS.map((x): [Look, string] => [x, lookName(x, t)])
export const lookName = (x: Look, t: T) => t(x === 'auto' ? 'autoLook' : x)
export const nextLook = (x: Look) => LOOKS[(LOOKS.indexOf(x) + 1) % LOOKS.length]
const darkDevice = matchMedia('(prefers-color-scheme: dark)')
/** The colours to show now. Auto changes with the device, also while the app is open. */
export function useLook(look: Look) {
  const dark = useSyncExternalStore((f) => { darkDevice.addEventListener('change', f); return () => darkDevice.removeEventListener('change', f) }, () => darkDevice.matches)
  return look === 'auto' ? (dark ? 'dark' : 'light') : look
}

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
