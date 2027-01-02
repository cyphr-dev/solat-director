import { CalculationParameters, Coordinates, Madhab, PrayerTimes } from 'adhan'
import data from '@/data/zones.json'

/** JAKIM's solat zones. `days` holds the official minutes of one year, written by tools/zones.mjs; `lat` and `add` bring the calculation near them for any other year. */
interface Zone { state: string; areas: string; lat: number; add: number[]; days: string[] }
const ZONES = data.zones as Record<string, Zone>
export const ZONE_YEAR = data.year
/** "SGR03 · Petaling", or the state for a zone that names many areas. */
export const zoneName = (code: string) => { const z = ZONES[code]; return `${code} · ${/,/.test(z.areas) ? z.state : z.areas}` }

const tables = new Map<string, number[][]>()
/** The official table, a row of minutes after midnight for each time of day. */
function table(code: string) {
  let t = tables.get(code)
  if (!t) tables.set(code, t = ZONES[code].days.map((s) => { let m = parseInt(s, 10); return [m, ...Array.from(s.replace(/^\d+/, ''), (c) => (m += c.charCodeAt(0) - 109))] }))
  return t
}
/** Subuh, Syuruk, Zohor, Asar, Maghrib and Isyak of a day in a zone: the official times in the year of the table, the nearest calculation in any other. */
export function zoneTimes(code: string, y: number, m: number, d: number, hanafi: boolean): Date[] {
  const start = Date.UTC(y, m - 1, d), day = new Date(start), z = ZONES[code]
  const at = (minutes: number) => new Date(start + (minutes - 480) * 60000) // Malaysia is 8 hours ahead all year
  const own = (i: number) => {
    const p = new CalculationParameters('Other', 18, 18)
    p.rounding = 'none'; p.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi
    const t = new PrayerTimes(new Coordinates(z.lat, 110), new Date(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()), p)
    return at(Math.round((+[t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha][i] - start) / 60000 + 480 + z.add[i]))
  }
  const n = (start - Date.UTC(ZONE_YEAR, 0, 1)) / 864e5, official = day.getUTCFullYear() === ZONE_YEAR
  return z.days.map((_, i) => (official && !(hanafi && i === 3) ? at(table(code)[i][n]) : own(i)))
}

/** The outlines, as thousandths of a degree: longitude, latitude, longitude and so on. */
export type ZoneMap = Record<string, number[][]>
export const loadZoneMap = async () => (await import('@/data/zone-map.json')).default as ZoneMap
/** False where a neighbour's clock says the place is theirs, since the sea between can be narrower than the allowance below. */
export const maybeMalaysia = (lat: number, lng: number, tz: string) => lat > .7 && lat < 7.6 && lng > 99.4 && lng < 119.5 && !/Singapore|Brunei|Jakarta|Pontianak|Makassar|Bangkok|Manila/.test(tz)
/** The zone around a place, or the nearest within 2 km, for a shore or a bridge. Empty outside Malaysia. */
export function zoneAt(map: ZoneMap, lat: number, lng: number): string {
  const x = lng * 1000, y = lat * 1000
  let best = '', near = 2 / .111
  for (const code in map) {
    let inside = false
    for (const r of map[code]) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const ax = r[j], ay = r[j + 1], bx = r[i], by = r[i + 1], dx = bx - ax, dy = by - ay
      if (ay > y !== by > y && x < (dx * (y - ay)) / dy + ax) inside = !inside
      const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), far = Math.hypot(x - ax - k * dx, y - ay - k * dy)
      if (far < near) { near = far; best = code }
    }
    if (inside) return code
  }
  return best
}
