import { CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from 'adhan'
import { loadZoneMap, maybeMalaysia, ZONE_YEAR, zoneAt, zoneTimes, type ZoneMap } from '@/lib/malaysia'
import type { SolatId } from '@/lib/solat'

/** `zone` is JAKIM's zone, empty outside Malaysia, as it stood in the year `zoned`. Zones can change with the year, so an older one is looked up again. */
export interface Place { name: string; lat: number; lng: number; tz: string; zone?: string; zoned?: number }
export const needsZone = (p: Place) => p.zoned !== ZONE_YEAR && (!!p.zone || maybeMalaysia(p.lat, p.lng, p.tz))
export const withZone = async (p: Place): Promise<Place> => ({ ...p, zone: placeZone(await loadZoneMap(), p), zoned: ZONE_YEAR })
export const placeZone = (map: ZoneMap, p: Place) => (maybeMalaysia(p.lat, p.lng, p.tz) ? zoneAt(map, p.lat, p.lng) : '')

const plain = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export interface City extends Place { state: string; country: string; key: string; all: string }
let cities: Promise<City[]> | undefined
/** Every place the search knows, largest first. It is a large file, so only the search asks for it. */
export const loadCities = () => (cities ??= import('@/data/cities.json').then(({ default: d }) => (d.places as [string, number, number, number, number, number][]).map(([name, s, c, lat, lng, z]) => {
  const state = d.states[s], country = d.countries[c], key = plain(name)
  return { name, state, country, lat, lng, tz: d.zones[z], key, all: `${key} ${plain(`${state} ${country}`)}` }
})).catch((e) => { cities = undefined; throw e }))
/** Places by that name first, then names that begin with it, then any that have it in the name, state or country. */
export function findCities(list: City[], words: string): City[] {
  const q = plain(words.trim()), same: City[] = [], begins: City[] = [], has: City[] = []
  for (const c of list) { if (c.key === q) same.push(c); else if (c.key.startsWith(q)) begins.push(c); else if (c.all.includes(q)) has.push(c) }
  return [...same, ...begins, ...has].slice(0, 30)
}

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
  { id: 'gulf', name: 'Gulf Region', params: () => { const p = angles(19.5, 0, {}); p.ishaInterval = 90; return p } },
  // The added minutes bring Casablanca, 27 October 2026, to the times of the Ministry of Habous as Le Matin printed them, within a minute.
  { id: 'morocco', name: 'Morocco (Habous)', params: () => angles(19, 17, { sunrise: -3, dhuhr: 5, maghrib: 5 }) },
  { id: 'algeria', name: 'Algeria', params: () => angles(18, 17, {}) },
  { id: 'jordan', name: 'Jordan (Awqaf)', params: () => angles(18, 18, { maghrib: 5 }) },
  { id: 'tehran', name: 'University of Tehran', params: CalculationMethod.Tehran },
  { id: 'france', name: 'France (Musulmans de France)', params: () => angles(12, 12, {}) },
  { id: 'portugal', name: 'Portugal (Comunidade Islâmica de Lisboa)', params: () => { const p = angles(18, 0, { maghrib: 3, isha: 3 }); p.ishaInterval = 77; return p } },
  { id: 'russia', name: 'Russia (Spiritual Administration of Muslims)', params: () => angles(16, 15, {}) },
  { id: 'isna', name: 'North America (ISNA)', params: CalculationMethod.NorthAmerica },
  { id: 'moon', name: 'Moonsighting Committee', params: CalculationMethod.MoonsightingCommittee },
]
const BY_ZONE: [RegExp, string][] = [
  [/Kuala_Lumpur|Kuching|Brunei/, 'jakim'], [/Jakarta|Pontianak|Makassar|Jayapura/, 'kemenag'], [/Singapore/, 'singapore'],
  [/Riyadh|Aden/, 'makkah'], [/Cairo|Khartoum|Tripoli|Damascus|Beirut|Amman/, 'egypt'], [/Karachi|Kolkata|Calcutta|Dhaka|Kabul|Colombo|Kathmandu/, 'karachi'],
  [/Istanbul/, 'turkey'], [/Dubai/, 'dubai'], [/Qatar/, 'qatar'], [/Kuwait/, 'kuwait'], [/Casablanca|El_Aaiun/, 'morocco'], [/Algiers/, 'algeria'], [/Tehran/, 'tehran'], [/^America\/|^US\/|^Canada\//, 'isna'],
]
export const autoMethod = (tz: string) => BY_ZONE.find(([r]) => r.test(tz))?.[1] ?? 'mwl'

export const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
/** A first guess from the clock's time zone, so times show without asking for a location. */
export async function guessPlace(): Promise<Place | null> {
  const tz = deviceZone(), c = ((await import('@/data/guess.json')).default as unknown as Record<string, [string, number, number]>)[tz]
  return c ? { name: c[0], lat: c[1], lng: c[2], tz } : null
}

export type TimeId = Extract<SolatId, 'subuh' | 'zohor' | 'asar' | 'maghrib' | 'isyak'> | 'syuruk'
export interface Time { id: TimeId; at: Date }
const IDS: TimeId[] = ['subuh', 'syuruk', 'zohor', 'asar', 'maghrib', 'isyak']
function dayTimes(place: Place, method: string, hanafi: boolean, now: Date, plus: number): Time[] {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: place.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-').map(Number)
  if (place.zone && (method || autoMethod(place.tz)) === 'jakim') {
    const day = new Date(Date.UTC(y, m - 1, d + plus))
    return zoneTimes(place.zone, day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), hanafi).map((at, i) => ({ id: IDS[i], at }))
  }
  const at = new Coordinates(place.lat, place.lng)
  const p = (METHODS.find((x) => x.id === (method || autoMethod(place.tz))) ?? METHODS[3]).params()
  p.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi
  p.highLatitudeRule = HighLatitudeRule.recommended(at)
  const t = new PrayerTimes(at, new Date(y, m - 1, d + plus), p)
  return [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map((at, i) => ({ id: IDS[i], at }))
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
/** Whether the times of a day come from the official table of the place's zone. */
export const official = (place: Place, method: string, now: Date) => !!place.zone && (method || autoMethod(place.tz)) === 'jakim' && new Date(+now + 8 * 36e5).getUTCFullYear() === ZONE_YEAR
/** Today's times where the place is, and whose turn it is. Null near the poles, when the sun gives none. */
export function solatTimes(place: Place, method: string, hanafi: boolean, now: Date) {
  const today = dayTimes(place, method, hanafi, now, 0)
  if (today.some((x) => isNaN(+x.at))) return null
  return { today, turn: turnAt(today, now, (plus) => dayTimes(place, method, hanafi, now, plus)) }
}
