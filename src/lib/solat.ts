import readings from '@/data/readings.json'
import moreReadings from '@/data/readings-more.json'
import surahList from '@/data/surahs.json'
import languageList from '@/data/languages.json'
import niatList from '@/data/niat.json'
import type { Key, T } from '@/lib/i18n'

export interface Surah { n: number; ar: string; name: string; count: number; words: number }
export interface Pick { s: number; a: number; b: number }
interface Reading { ar: string[]; tr: string[]; mean: Record<string, string[]>; src: string }

/** The Arabic niat, and the solat with steps or readings of their own, wait for an ustaz to check them. Until then they show with `npm run dev` only. Once checked, put `true` here. */
export const CHECKED: boolean = import.meta.env.DEV

export const READINGS = { ...readings, ...(CHECKED ? moreReadings : {}) } as Record<string, Reading>
export const SURAHS = surahList as Surah[]
export const LANGUAGES = languageList as { code: string; name: string; by: string; url: string }[]
const START = SURAHS.reduce<number[]>((at, s, i) => { at[s.n] = i ? at[s.n - 1] + SURAHS[i - 1].count : 0; return at }, [])
export const surahOf = (n: number) => SURAHS[n - 1]

type Daily = 'subuh' | 'zohor' | 'asar' | 'maghrib' | 'isyak'
export type SolatId = Daily | 'jumaat' | 'sunat' | 'qasar' | 'witir' | 'terawih' | 'dhuha' | 'tahajjud' | 'hajat' | 'istikharah' | 'taubat' | 'masjid' | 'fitri' | 'adha' | `e_${'moon' | 'sun'}` | `j_${'man' | 'woman' | 'many'}`
  | `q_${'zohor' | 'asar' | 'isyak'}` | `b_${Daily}` | `a_${'zohor' | 'maghrib' | 'isyak'}`
/** `ar` is written in the doorway of the daily ones. `sky` is the time of day a solat belongs to. */
interface Solat { id: SolatId; r: number; ar?: string; start: number[][]; sky?: Daily }
const two = (id: SolatId, sky?: Daily): Solat => ({ id, r: 2, start: [[109], [112]], sky })
/** Any solat shortened on a journey. Once the others are checked, each has its own, and this is kept for those who planned it before. */
const QASAR: Solat = { id: 'qasar', r: 2, start: [[108], [112]] }
export const SOLAT: Solat[] = [
  { id: 'subuh', r: 2, ar: 'الفجر', start: [[93], [94]] },
  { id: 'zohor', r: 4, ar: 'الظهر', start: [[107], [108], [], []] },
  { id: 'asar', r: 4, ar: 'العصر', start: [[103], [105], [], []] },
  { id: 'maghrib', r: 3, ar: 'المغرب', start: [[109], [112], []] },
  { id: 'isyak', r: 4, ar: 'العشاء', start: [[95], [97], [], []] },
  ...(CHECKED ? [{ id: 'jumaat', r: 2, start: [[87], [88]], sky: 'zohor' } as Solat, two('sunat')] : [two('sunat'), QASAR]),
  { id: 'witir', r: 1, start: [[112, 113, 114]] },
]
export const OTHERS: Solat[] = !CHECKED ? [] : [
  two('terawih'), { id: 'fitri', r: 2, start: [[87], [88]] }, { id: 'adha', r: 2, start: [[87], [88]] },
  ...(['dhuha', 'tahajjud', 'hajat', 'istikharah', 'taubat', 'masjid'] as const).map((id) => two(id)),
  // stands twice in each rakaat, so it begins with a surah for each time
  ...(['e_moon', 'e_sun'] as const).map((id): Solat => ({ id, r: 2, start: [[91, 93], [95, 97]] })),
  // r counts the takbir: there is no rakaat, rukuk or sujud
  ...(['j_man', 'j_woman', 'j_many'] as const).map((id): Solat => ({ id, r: 4, start: [] })),
  two('b_subuh', 'subuh'), two('b_zohor', 'zohor'), two('a_zohor', 'zohor'), two('b_asar', 'asar'), two('b_maghrib', 'maghrib'), two('a_maghrib', 'maghrib'), two('b_isyak', 'isyak'), two('a_isyak', 'isyak'),
  two('q_zohor', 'zohor'), two('q_asar', 'asar'), two('q_isyak', 'isyak'),
]
const ALL = [...SOLAT, ...OTHERS, QASAR]
export const solatOf = (id: SolatId) => ALL.find((x) => x.id === id)!
export const isJenazah = (id: SolatId | null) => !!id?.startsWith('j_')
export const solatSize = (id: SolatId | null, r: number, t: T) => `${r} ${t(isJenazah(id) ? 'takbirs' : 'rakaat')}`
export const solatName = (id: SolatId, t: T): string => {
  const [k, of] = id.split('_') as [string, Daily | undefined]
  return !of || !'qba'.includes(k) ? t(id as Key) : k === 'q' ? `${t('qasar')} ${t(of)}` : t(k === 'b' ? 'beforeS' : 'afterS', { s: t(of) })
}
/** The niat of a solat prayed alone (Jumaat: behind an imam), as published. A solat without a published wording has none. */
export const NIAT = (CHECKED ? niatList : {}) as Record<string, { ar: string; tr: string; say: string; src: string }>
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
  /** several solat one after another, such as Terawih; `r` and `rows` are not used then */
  series?: Series
  /** the readings after salam come after every solat of a series, not only the last */
  afterEach?: boolean
}
export const WITIR = ['', '1', '2+1', '3'] as const
/** `n` solat of `r` rakaat, and Witir after them for those who want it. Rows beyond the present numbers are kept, so lowering a number loses no surahs. */
export interface Series { n: number; r: number; witir: (typeof WITIR)[number]; sets: Pick[][][]; end: Pick[][] }
export const MAX_SETS = 20
/** One solat, from takbir to salam. */
export interface Part { solat: SolatId | null; name: string; r: number; rows: Pick[][] }
const rowsOf = (from: Pick[][] | undefined, r: number, at = 0) => Array.from({ length: r }, (_, i) => from?.[at + i] ?? [])
const endOf = (x: Series) => (x.witir ? x.witir.split('+').map(Number) : [])
/** The solat of a plan in order. Only a series has more than one. */
export function partsOf(p: Plan): Part[] {
  const x = p.series
  if (!x) return [{ solat: p.solat, name: p.name, r: p.r, rows: rowsOf(p.rows, p.r) }]
  let at = 0
  return [
    ...Array.from({ length: x.n }, (_, i): Part => ({ solat: null, name: p.name, r: x.r, rows: rowsOf(x.sets[i], x.r) })),
    ...endOf(x).map((r): Part => { at += r; return { solat: 'witir', name: '', r, rows: rowsOf(x.end, r, at - r) } }),
  ]
}
/** Puts surahs into every solat of a series. */
export function withRows(x: Series, all: Pick[][][]): Series {
  const sets = [...x.sets]
  for (let i = 0; i < x.n; i++) sets[i] = [...all[i], ...(x.sets[i] ?? []).slice(x.r)]
  const end = all.slice(x.n).flat()
  return { ...x, sets: Array.from(sets, (s) => s ?? []), end: [...end, ...x.end.slice(end.length)] }
}
/** Deals one list of surahs out to the rakaat of a series, in order. */
const deal = (p: Plan, list: number[]) => { let i = 0; return partsOf(p).map((x) => x.rows.map(() => [whole(list[i++])])) }
/** The last surahs of the Quran, in its order: at least from Ad-Dhuha, and for a long series as far back as the start of juz 30. */
const lastSurahs = (n: number) => { const k = Math.min(37, Math.max(22, n)); return Array.from({ length: k }, (_, i) => 115 - k + i) }
const rakaatOf = (p: Plan) => partsOf(p).reduce((a, x) => a + x.r, 0)
/** The last surahs of the Quran in its order, one in each rakaat, ending with An-Nas. A long series goes round them again. */
export const shortSeries = (p: Plan) => { const n = rakaatOf(p), last = lastSurahs(n), k = last.length; return deal(p, Array.from({ length: n }, (_, i) => last[(((i - n) % k) + k) % k])) }
export function randomSeries(p: Plan) {
  const n = rakaatOf(p), list: number[] = []
  while (list.length < n) {
    const left = lastSurahs(n), some: number[] = []
    while (left.length && list.length + some.length < n) some.push(left.splice(Math.floor(Math.random() * left.length), 1)[0])
    list.push(...some.sort((a, b) => a - b))
  }
  return deal(p, list)
}
export const planPicks = (p: Plan) => partsOf(p).flatMap((x) => x.rows.flat())
export const planNote = (p: Plan, t: T) => (p.series ? `${p.series.n} × ${p.series.r} ${t('rakaat')}${p.series.witir && ` + ${t('witir')} ${p.series.witir}`}` : solatSize(p.solat, p.r, t))
export const MAX_RAKAAT = 4
export const planName = (p: Plan, t: T) => p.name || solatName(p.solat!, t)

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
export const shortRows = (p: Plan): Pick[][] => (p.solat ? solatOf(p.solat).start : [[109], [112], [113], [114]].slice(0, p.r)).map((row) => row.map(whole))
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
  start?: string; niat?: { ar: string; tr: string }; sujud?: 1 | 2; last?: boolean; salam?: 1 | -1; after?: boolean; done?: boolean
  /** what `r` and `n` count, when it is not rakaat */
  takbir?: boolean
  /** language the meaning is written in */
  lang: string
  /** rakaat in this solat, which solat it is, and how many there are in a row */
  n: number; set: number; sets: number
}

const files: Record<string, Promise<unknown>> = {}
function load<X>(path: string): Promise<X> {
  files[path] ??= fetch(new URL(path, document.baseURI)).then((r) => { if (!r.ok) throw new Error(path); return r.json() }).catch((e) => { delete files[path]; throw e })
  return files[path] as Promise<X>
}

export async function buildSteps(o: { plan: Plan; lang: string; meaning: boolean; t: T }): Promise<Step[]> {
  const { t, plan } = o, { show: W } = plan, parts = partsOf(plan)
  const doaLang = READINGS.takbir.mean[o.lang] ? o.lang : 'en'
  const means = o.meaning ? await load<string[]>(`t/${o.lang}.json`) : null

  const doa = (k: string, minor = false): Unit[] => READINGS[k].ar.map((ar, i) => ({ ar, tr: READINGS[k].tr[i], mean: READINGS[k].mean[doaLang][i], minor }))
  const ayat = async (p: Pick): Promise<Unit[]> => {
    const rows = await load<{ n: number; ar: string; tr: string }[]>(`q/${p.s}.json`)
    return rows.slice(p.a - 1, p.b).map((v) => ({ ...v, mean: means?.[START[p.s] + v.n - 1] ?? '' }))
  }
  const steps: Step[] = []
  let N = 0, set = 0
  const add = (r: number, pose: Pose, name: string, sub: string, cls: Height, units: Unit[] | null, x: Partial<Step> = {}) =>
    steps.push({ r, pose, name, sub, cls, units, lang: x.doa ? doaLang : o.lang, n: N, set, sets: parts.length, ...x })

  const [bas] = await ayat({ s: 1, a: 1, b: 1 })
  for (const part of parts) {
    N = part.r; set++
    // a series that has kept the name Terawih is Terawih
    const id = part.solat ?? (plan.series && part.r === 2 && part.name === t('terawih') ? 'terawih' : null)
    const niat = id ? NIAT[id === 'witir' ? `witir${N}` : id] : undefined, of = id?.split('_') as [string, Key?] | undefined
    const final = set === parts.length
    const jenazah = isJenazah(id), eid = id === 'fitri' || id === 'adha', eclipse = !!id?.startsWith('e_')
    add(1, 'takbir', t('p_takbir'), t('s_hands'), 'up', doa('takbir'), { takbir: jenazah, doa: true, start: part.name || solatName(part.solat!, t), niat, say: t((niat?.say ?? 'niat') as Key, { s: niat && of && 'qba'.includes(of[0]) ? t(of[1]!) : part.solat ? solatName(part.solat, t) : part.name, n: N }) })
    if (jenazah) { // all of it standing: a reading after each takbir, then the salam
      const who = id!.slice(2), next = { takbir: true, doa: true, move: true }
      add(1, 'stand', surahOf(1).name, t('s_standing'), 'up', [...(await ayat(whole(1))), ...doa('amin', true)], { takbir: true })
      add(2, 'stand', t('p_selawat'), t('takbirN', { n: 2 }), 'up', doa('selawat'), next)
      add(3, 'stand', t('p_mayat'), t('takbirN', { n: 3 }), 'up', doa(`mayat_${who}`), next)
      add(4, 'stand', t('p_mayat'), t('takbirN', { n: 4 }), 'up', doa(`ajr_${who}`), { ...next, last: true })
      add(4, 'stand', t('p_salam'), t('s_right'), 'up', doa('salam'), { takbir: true, doa: true, salam: 1 })
      add(4, 'stand', t('p_salam'), t('s_left'), 'up', doa('salam'), { takbir: true, doa: true, salam: -1 })
      if (final) add(4, 'stand', t('done'), 'Alhamdulillah', 'up', null, { takbir: true, done: true })
      continue
    }
    if (W.iftitah) add(1, 'stand', t('p_iftitah'), t('s_standing'), 'up', doa('iftitah'), { doa: true })
    for (let r = 1; r <= N; r++) {
      // Aidilfitri and Aidiladha: 7 more takbir in the first rakaat and 5 in the second, with a tasbih between one and the next
      // the takbir for standing up comes first and is not one of the five
      if (eid && r === 2) add(r, 'stand', t('s_rising'), t('rakaatN', { n: r }), 'up', doa('takbir'), { doa: true, move: true })
      if (eid) for (let k = 1, all = r === 1 ? 7 : 5; k <= all; k++) add(r, 'takbir', t('takbirN', { n: `${k} / ${all}` }), t('s_hands'), 'up', doa(k < all ? 'antara' : 'takbir'), { doa: true, move: true })
      const every = W.surah ? part.rows[r - 1] : [], half = Math.ceil(every.length / 2)
      for (const part of eclipse ? [1, 2] : [1]) { // an eclipse has two times standing and two rukuk in each rakaat
      const picks = !eclipse ? every : part === 1 ? every.slice(0, half) : every.slice(half)
      if (W.fatihah || !picks.length) add(r, 'stand', surahOf(1).name, t('s_standing'), 'up', W.fatihah ? [...doa('taawwudh', true), ...(await ayat(whole(1))), ...doa('amin', true)] : null)
      for (const p of picks) {
        const v = await ayat(p)
        if (p.a === 1 && p.s !== 1 && p.s !== 9) v.unshift({ ...bas, n: undefined, minor: true })
        add(r, 'stand', pickLabel(p), t('s_standing'), 'up', v)
      }
      add(r, 'ruku', t('p_ruku'), t('s_bowing'), 'mid', W.ruku ? doa('ruku') : null, { doa: true, move: true, times: 3 })
      add(r, 'rise', t('p_itidal'), t('s_rising'), 'up', W.ruku ? doa('itidal') : null, { doa: true })
      }
      if ((plan.solat ?? 'subuh') === 'subuh' && final && r === N && W.qunut) add(r, 'takbir', t('p_qunut'), t('s_standing'), 'up', doa('qunut'), { doa: true })
      add(r, 'sujud', t('p_sujud'), t('s_first'), 'down', W.sujud ? doa('sujud') : null, { doa: true, move: true, times: 3, sujud: 1 })
      add(r, 'sit', t('p_duduk'), t('s_between'), 'mid', W.sujud ? doa('duduk') : null, { doa: true, move: true })
      add(r, 'sujud', t('p_sujud'), t('s_second'), 'down', W.sujud ? doa('sujud') : null, { doa: true, move: true, times: 3, sujud: 2 })
      if (r === N) {
        add(r, 'sit', t('p_akhir'), t('s_sitting'), 'mid', W.tahiyat ? [...doa('tahiyat'), ...doa('selawat'), ...(W.doa ? doa('doa') : [])] : null, { doa: true, move: true, last: true })
        add(r, 'sit', t('p_salam'), t('s_right'), 'mid', W.tahiyat ? doa('salam') : null, { doa: true, salam: 1 })
        add(r, 'sit', t('p_salam'), t('s_left'), 'mid', W.tahiyat ? doa('salam') : null, { doa: true, salam: -1 })
        const more = (name: string, units: Unit[], x: Partial<Step> = {}) => add(r, 'sit', name, t('after'), 'mid', units, { after: true, ...x })
        for (const k of AFTERS.filter((k) => (final || plan.afterEach) && plan.after.includes(k))) {
          const name = afterName(k, t)
          if (k === 'kursi') more(name, await ayat({ s: 2, a: 255, b: 255 }))
          else if (k === 'quls') for (const p of QULS) more(pickLabel(p), [{ ...bas, n: undefined, minor: true }, ...(await ayat(p))])
          else if (k === 'ayat') for (const p of AYAT) more(pickLabel(p), await ayat(p))
          else if (k === 'tasbih') for (const d of ['tasbih', 'tahmid', 'takbir33']) more(READINGS[d].tr[0], doa(d), { doa: true, times: 33 })
          else more(name, doa(k), { doa: true, times: k === 'istighfar' ? 3 : undefined })
        }
        if (final) add(r, 'sit', t('done'), 'Alhamdulillah', 'mid', null, { done: true })
      } else if (r === 2 && plan.awal) add(r, 'sit', t('p_awal'), t('s_sitting'), 'mid', W.tahiyat ? [...doa('tahiyat'), ...doa('selawatAwal')] : null, { doa: true, move: true })
    }
  }
  return steps
}
