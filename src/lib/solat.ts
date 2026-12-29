import readings from '@/data/readings.json'
import surahList from '@/data/surahs.json'
import languageList from '@/data/languages.json'
import type { T } from '@/lib/i18n'

export interface Surah { n: number; ar: string; name: string; count: number; words: number }
export interface Pick { s: number; a: number; b: number }
interface Reading { ar: string[]; tr: string[]; mean: Record<string, string[]>; src: string }

export const READINGS = readings as Record<string, Reading>
export const SURAHS = surahList as Surah[]
export const LANGUAGES = languageList as { code: string; name: string; by: string; url: string }[]
const START = SURAHS.reduce<number[]>((at, s, i) => { at[s.n] = i ? at[s.n - 1] + SURAHS[i - 1].count : 0; return at }, [])
export const surahOf = (n: number) => SURAHS[n - 1]

export type SolatId = 'subuh' | 'zohor' | 'asar' | 'maghrib' | 'isyak' | 'sunat' | 'qasar' | 'witir'
export const SOLAT: { id: SolatId; r: number; ar?: string; start: number[][] }[] = [
  { id: 'subuh', r: 2, ar: 'الفجر', start: [[93], [94]] },
  { id: 'zohor', r: 4, ar: 'الظهر', start: [[107], [108], [], []] },
  { id: 'asar', r: 4, ar: 'العصر', start: [[103], [105], [], []] },
  { id: 'maghrib', r: 3, ar: 'المغرب', start: [[109], [112], []] },
  { id: 'isyak', r: 4, ar: 'العشاء', start: [[95], [97], [], []] },
  { id: 'sunat', r: 2, start: [[109], [112]] },
  { id: 'qasar', r: 2, start: [[108], [112]] },
  { id: 'witir', r: 1, start: [[112, 113, 114]] },
]
export const SHOWS = ['iftitah', 'fatihah', 'surah', 'ruku', 'sujud', 'tahiyat', 'doa', 'qunut'] as const
export type Show = Record<(typeof SHOWS)[number], boolean>

/** A solat ready to begin: one of the usual ones, or one the user made and named. */
export interface Plan {
  /** '' for the usual solat; set for a saved one */
  id: string; name: string
  /** null when the user made the solat from scratch */
  solat: SolatId | null
  r: number; rows: Pick[][]; show: Show; after: After[]
  /** sits for tahiyat awal after rakaat 2 */
  awal: boolean
}
export const MAX_RAKAAT = 4
export const planName = (p: Plan, t: T) => p.name || t(p.solat!)

/** Readings after salam, in this order, for those who choose them. */
export const AFTERS = ['istighfar', 'antas', 'kursi', 'tasbih', 'tahlil', 'quls', 'ainni', 'ayat'] as const
export type After = (typeof AFTERS)[number]
const QULS: Pick[] = [112, 113, 114].map((s) => ({ s, a: 1, b: SURAHS[s - 1].count })), AYAT: Pick[] = [{ s: 3, a: 8, b: 8 }, { s: 14, a: 40, b: 41 }]
export const afterName = (k: After, t: T) => (k === 'quls' ? QULS.map(pickLabel).join(', ') : k === 'ayat' ? AYAT.map(pickLabel).join(', ') : t(`a_${k}`))

export const whole = (s: number): Pick => ({ s, a: 1, b: surahOf(s).count })
export const pickLabel = (p: Pick) => surahOf(p.s).name + (p.a === 1 && p.b === surahOf(p.s).count ? '' : p.a === p.b ? ` ${p.a}` : ` ${p.a}–${p.b}`)

/** Seconds it takes to recite, at a pace in words a minute. Part of a surah counts by its share of the ayat. */
export const seconds = (p: Pick, pace: number) => { const s = surahOf(p.s); return (s.words * (p.b - p.a + 1) / s.count / pace) * 60 }

/** Short surahs for every rakaat that has one: the ones a usual solat starts with, or for a solat of one's own, one in each rakaat. */
export const shortRows = (p: Plan): Pick[][] => (p.solat ? SOLAT.find((x) => x.id === p.solat)!.start : [[109], [112], [113], [114]].slice(0, p.r)).map((row) => row.map(whole))
/** Other short surahs in the same places, in the order of the Quran and never the ones there now. */
export function randomRows(p: Plan): Pick[][] {
  const now = new Set(p.rows.slice(0, p.r).flat().map((x) => x.s)), rows = shortRows(p), left = Array.from({ length: 22 }, (_, i) => 93 + i).filter((n) => !now.has(n))
  const picks = rows.flat().map(() => left.splice(Math.floor(Math.random() * left.length), 1)[0]).sort((a, b) => a - b)
  return rows.map((row) => row.map(() => whole(picks.shift()!)))
}

/** One piece of a reading: an ayah, or a line of a doa. */
export interface Unit { ar: string; tr: string; mean: string; n?: number; minor?: boolean; cut?: boolean }
export type Pose = 'takbir' | 'stand' | 'ruku' | 'rise' | 'sujud' | 'sit'
/** Body height the camera looks for. */
export type Height = 'up' | 'mid' | 'down'
export interface Step {
  r: number; pose: Pose; name: string; sub: string; cls: Height
  /** null shows only the position's name */
  units: Unit[] | null
  doa?: boolean; say?: string; move?: boolean; times?: number
  /** the first page: the solat's name and its niat */
  start?: string; sujud?: 1 | 2; last?: boolean; salam?: 1 | -1; after?: boolean; done?: boolean
  /** language the meaning is written in */
  lang: string
}

const files: Record<string, Promise<unknown>> = {}
function load<X>(path: string): Promise<X> {
  files[path] ??= fetch(new URL(path, document.baseURI)).then((r) => { if (!r.ok) throw new Error(path); return r.json() }).catch((e) => { delete files[path]; throw e })
  return files[path] as Promise<X>
}

export async function buildSteps(o: { plan: Plan; lang: string; meaning: boolean; t: T }): Promise<Step[]> {
  const { t, plan } = o, { show: W, r: N } = plan
  const doaLang = READINGS.takbir.mean[o.lang] ? o.lang : 'en'
  const means = o.meaning ? await load<string[]>(`t/${o.lang}.json`) : null

  const doa = (k: string, minor = false): Unit[] => READINGS[k].ar.map((ar, i) => ({ ar, tr: READINGS[k].tr[i], mean: READINGS[k].mean[doaLang][i], minor }))
  const ayat = async (p: Pick): Promise<Unit[]> => {
    const rows = await load<{ n: number; ar: string; tr: string }[]>(`q/${p.s}.json`)
    return rows.slice(p.a - 1, p.b).map((v) => ({ ...v, mean: means?.[START[p.s] + v.n - 1] ?? '' }))
  }
  const steps: Step[] = []
  const add = (r: number, pose: Pose, name: string, sub: string, cls: Height, units: Unit[] | null, x: Partial<Step> = {}) =>
    steps.push({ r, pose, name, sub, cls, units, lang: x.doa ? doaLang : o.lang, ...x })

  const [bas] = await ayat({ s: 1, a: 1, b: 1 })
  add(1, 'takbir', t('p_takbir'), t('s_hands'), 'up', doa('takbir'), { doa: true, start: planName(plan, t), say: t('niat', { s: plan.solat ? t(plan.solat) : plan.name, n: N }) })
  if (W.iftitah) add(1, 'stand', t('p_iftitah'), t('s_standing'), 'up', doa('iftitah'), { doa: true })
  for (let r = 1; r <= N; r++) {
    const picks = W.surah ? plan.rows[r - 1] : []
    if (W.fatihah || !picks.length) add(r, 'stand', surahOf(1).name, t('s_standing'), 'up', W.fatihah ? [...doa('taawwudh', true), ...(await ayat(whole(1))), ...doa('amin', true)] : null)
    for (const p of picks) {
      const v = await ayat(p)
      if (p.a === 1 && p.s !== 1 && p.s !== 9) v.unshift({ ...bas, n: undefined, minor: true })
      add(r, 'stand', pickLabel(p), t('s_standing'), 'up', v)
    }
    add(r, 'ruku', t('p_ruku'), t('s_bowing'), 'mid', W.ruku ? doa('ruku') : null, { doa: true, move: true, times: 3 })
    add(r, 'rise', t('p_itidal'), t('s_rising'), 'up', W.ruku ? doa('itidal') : null, { doa: true })
    if ((plan.solat ?? 'subuh') === 'subuh' && r === N && W.qunut) add(r, 'takbir', t('p_qunut'), t('s_standing'), 'up', doa('qunut'), { doa: true })
    add(r, 'sujud', t('p_sujud'), t('s_first'), 'down', W.sujud ? doa('sujud') : null, { doa: true, move: true, times: 3, sujud: 1 })
    add(r, 'sit', t('p_duduk'), t('s_between'), 'mid', W.sujud ? doa('duduk') : null, { doa: true, move: true })
    add(r, 'sujud', t('p_sujud'), t('s_second'), 'down', W.sujud ? doa('sujud') : null, { doa: true, move: true, times: 3, sujud: 2 })
    if (r === N) {
      add(r, 'sit', t('p_akhir'), t('s_sitting'), 'mid', W.tahiyat ? [...doa('tahiyat'), ...doa('selawat'), ...(W.doa ? doa('doa') : [])] : null, { doa: true, move: true, last: true })
      add(r, 'sit', t('p_salam'), t('s_right'), 'mid', W.tahiyat ? doa('salam') : null, { doa: true, salam: 1 })
      add(r, 'sit', t('p_salam'), t('s_left'), 'mid', W.tahiyat ? doa('salam') : null, { doa: true, salam: -1 })
      const more = (name: string, units: Unit[], x: Partial<Step> = {}) => add(r, 'sit', name, t('after'), 'mid', units, { after: true, ...x })
      for (const k of AFTERS.filter((k) => plan.after.includes(k))) {
        const name = afterName(k, t)
        if (k === 'kursi') more(name, await ayat({ s: 2, a: 255, b: 255 }))
        else if (k === 'quls') for (const p of QULS) more(pickLabel(p), [{ ...bas, n: undefined, minor: true }, ...(await ayat(p))])
        else if (k === 'ayat') for (const p of AYAT) more(pickLabel(p), await ayat(p))
        else if (k === 'tasbih') for (const d of ['tasbih', 'tahmid', 'takbir33']) more(READINGS[d].tr[0], doa(d), { doa: true, times: 33 })
        else more(name, doa(k), { doa: true, times: k === 'istighfar' ? 3 : undefined })
      }
      add(r, 'sit', t('done'), 'Alhamdulillah', 'mid', null, { done: true })
    } else if (r === 2 && plan.awal) add(r, 'sit', t('p_awal'), t('s_sitting'), 'mid', W.tahiyat ? [...doa('tahiyat'), ...doa('selawatAwal')] : null, { doa: true, move: true })
  }
  return steps
}
