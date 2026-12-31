import { CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from 'adhan'
import type { SolatId } from '@/lib/solat'

export interface Place { name: string; lat: number; lng: number; tz: string }
export type City = [city: string, province: string, country: string, lat: number, lng: number, tz: string, iso: string]
export const loadCities = async () => (await import('@/data/cities.json')).default as City[]

/** Fixed angles, plus the minutes an authority adds for safety. */
function angles(fajr: number, isha: number, add: Partial<CalculationParameters['methodAdjustments']>) {
  const p = new CalculationParameters('Other', fajr, isha)
  Object.assign(p.methodAdjustments, add)
  return p
}
export const METHODS: { id: string; name: string; params: () => CalculationParameters }[] = [
  // 18° for Subuh since November 2019. The added minutes bring Kuala Lumpur, December 2026, to within a minute of the published table, never earlier.
  { id: 'jakim', name: 'Malaysia (JAKIM)', params: () => angles(18, 18, { fajr: 3, dhuhr: 3, asr: 1, maghrib: 2, isha: 2 }) },
  { id: 'kemenag', name: 'Indonesia (Kemenag)', params: () => angles(20, 18, { fajr: 2, sunrise: -2, dhuhr: 2, asr: 2, maghrib: 2, isha: 2 }) },
  { id: 'singapore', name: 'Singapore (MUIS)', params: CalculationMethod.Singapore },
  { id: 'mwl', name: 'Muslim World League', params: CalculationMethod.MuslimWorldLeague },
  { id: 'makkah', name: 'Umm al-Qura, Makkah', params: CalculationMethod.UmmAlQura },
  { id: 'egypt', name: 'Egyptian General Authority of Survey', params: CalculationMethod.Egyptian },
  { id: 'karachi', name: 'University of Islamic Sciences, Karachi', params: CalculationMethod.Karachi },
  { id: 'turkey', name: 'Türkiye (Diyanet)', params: CalculationMethod.Turkey },
  { id: 'dubai', name: 'Dubai', params: CalculationMethod.Dubai },
  { id: 'qatar', name: 'Qatar', params: CalculationMethod.Qatar },
  { id: 'kuwait', name: 'Kuwait', params: CalculationMethod.Kuwait },
  { id: 'tehran', name: 'University of Tehran', params: CalculationMethod.Tehran },
  { id: 'isna', name: 'North America (ISNA)', params: CalculationMethod.NorthAmerica },
  { id: 'moon', name: 'Moonsighting Committee', params: CalculationMethod.MoonsightingCommittee },
]
const BY_ZONE: [RegExp, string][] = [
  [/Kuala_Lumpur|Kuching|Brunei/, 'jakim'], [/Jakarta|Pontianak|Makassar|Jayapura/, 'kemenag'], [/Singapore/, 'singapore'],
  [/Riyadh|Aden/, 'makkah'], [/Cairo|Khartoum|Tripoli|Damascus|Beirut|Amman/, 'egypt'], [/Karachi|Kolkata|Calcutta|Dhaka|Kabul|Colombo|Kathmandu/, 'karachi'],
  [/Istanbul/, 'turkey'], [/Dubai/, 'dubai'], [/Qatar/, 'qatar'], [/Kuwait/, 'kuwait'], [/Tehran/, 'tehran'], [/^America\/|^US\/|^Canada\//, 'isna'],
]
export const autoMethod = (tz: string) => BY_ZONE.find(([r]) => r.test(tz))?.[1] ?? 'mwl'

export const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
/** A first guess from the clock's time zone, so times show without asking for a location. */
export async function guessPlace(): Promise<Place | null> {
  const tz = deviceZone(), named = tz.split('/').pop()!.replace(/_/g, ' '), here = (await loadCities()).filter((c) => c[5] === tz)
  const c = here.find((c) => c[0] === named) ?? here[0]
  return c ? { name: c[0], lat: c[3], lng: c[4], tz } : null
}

export type TimeId = Extract<SolatId, 'subuh' | 'zohor' | 'asar' | 'maghrib' | 'isyak'> | 'syuruk'
export interface Time { id: TimeId; at: Date }
function dayTimes(place: Place, method: string, hanafi: boolean, now: Date, plus: number): Time[] {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: place.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-').map(Number)
  const at = new Coordinates(place.lat, place.lng)
  const p = (METHODS.find((x) => x.id === (method || autoMethod(place.tz))) ?? METHODS[3]).params()
  p.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi
  p.highLatitudeRule = HighLatitudeRule.recommended(at)
  const t = new PrayerTimes(at, new Date(y, m - 1, d + plus), p)
  return [{ id: 'subuh', at: t.fajr }, { id: 'syuruk', at: t.sunrise }, { id: 'zohor', at: t.dhuhr }, { id: 'asar', at: t.asr }, { id: 'maghrib', at: t.maghrib }, { id: 'isyak', at: t.isha }]
}
function turnAt(today: Time[], now: Date, day: (plus: number) => Time[]): Turn {
  const next = today.find((x) => x.at > now)
  if (!next) return { id: 'isyak', on: true, till: day(1)[0].at } // Isyak lasts until Subuh
  if (next.id === 'zohor') return { id: 'zohor', on: false, till: next.at }
  if (next.id !== 'subuh') return { id: next.id === 'syuruk' ? 'subuh' : (today[today.indexOf(next) - 1].id as Turn['id']), on: true, till: next.at }
  const last = day(-1), i = last.findIndex((x) => x.at > now) // far north in summer, yesterday's Maghrib or Isyak can begin after midnight
  return i > 0 ? { id: last[i - 1].id as Turn['id'], on: true, till: last[i].at } : { id: 'isyak', on: true, till: next.at }
}

/** The solat whose time it is (`on`) and when that time ends. Between Syuruk and Zohor there is none: then it is Zohor, and `till` is when it begins. */
export interface Turn { id: Exclude<TimeId, 'syuruk'>; on: boolean; till: Date }
/** Today's times where the place is, and whose turn it is. Null near the poles, when the sun gives none. */
export function solatTimes(place: Place, method: string, hanafi: boolean, now: Date) {
  const today = dayTimes(place, method, hanafi, now, 0)
  if (today.some((x) => isNaN(+x.at))) return null
  return { today, turn: turnAt(today, now, (plus) => dayTimes(place, method, hanafi, now, plus)) }
}
