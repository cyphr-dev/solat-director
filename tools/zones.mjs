// Writes src/data/zones.json: the official solat times of every JAKIM zone in Malaysia, for one year.
// Once a year, when e-Solat has the next year: change YEAR and COMMIT, run `node tools/zones.mjs`, then `python3 tools/zone_map.py`, and read what they print.
// Each zone also gets a latitude and six offsets that bring this app's own calculation as near as it goes to the table. They are used outside that year.
import { writeFile } from 'node:fs/promises'
import { CalculationParameters, Coordinates, PrayerTimes } from 'adhan'

const YEAR = 2027
const COMMIT = '082096941257a233ec95f9314881a2deb4634a08' // github.com/mptwaktusolat/api-waktusolat-x, which copies e-solat.gov.my
const RAW = `https://raw.githubusercontent.com/mptwaktusolat/api-waktusolat-x/${COMMIT}/resources/`
const get = async (path) => { const r = await fetch(RAW + path); if (!r.ok) throw new Error(`${r.status} ${path}`); return r.text() }

const csv = await get(`csv/Dump-output-${YEAR}.csv`), areas = JSON.parse(await get('json/locations.json'))
const [head, ...rows] = csv.trim().split(/\r?\n/).map((l) => l.split(','))
const COLS = ['fajar', 'syuruk', 'zohor', 'asar', 'maghrib', 'isyak'].map((k) => head.indexOf(k)), KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
const DAY = 864e5, START = Date.UTC(YEAR, 0, 1), DAYS = (Date.UTC(YEAR + 1, 0, 1) - START) / DAY
const table = {}
for (const r of rows) {
  const at = COLS.map((i) => +r[i] * 1000 + 8 * 36e5), day = Math.floor((at[2] - START) / DAY), minutes = at.map((x) => (x - START - day * DAY) / 60000)
  if (minutes.some((m, i) => !Number.isInteger(m) || m < 0 || m > 1439 || (i && m <= minutes[i - 1]))) throw new Error(`Odd times: ${r}`)
  ;(table[r[0]] ??= [])[day] = minutes
}
const own = (lat, day) => {
  const p = new CalculationParameters('Other', 18, 18); p.rounding = 'none'
  const d = new Date(START + day * DAY), t = new PrayerTimes(new Coordinates(lat, 110), new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), p)
  return KEYS.map((k) => (+t[k] - +d) / 60000 + 480)
}
const LATS = Array.from({ length: 71 }, (_, i) => Math.round(5 + i) / 10), all = Array.from({ length: DAYS }, (_, d) => d)
const model = LATS.map((lat) => all.map((d) => own(lat, d)))
const zones = {}
let off = {}
for (const { jakimCode: code, negeri, daerah } of areas) {
  const t = table[code]
  if (t?.length !== DAYS || all.some((d) => !t[d])) throw new Error(`${code} is not complete`)
  const gaps = (m, i) => all.map((d) => t[d][i] - m[d][i])
  const spread = (m) => KEYS.reduce((s, _, i) => { const g = gaps(m, i).sort((a, b) => a - b); return s + g[DAYS - 8] - g[7] }, 0)
  const best = LATS.map((_, i) => i).reduce((a, b) => (spread(model[b]) < spread(model[a]) ? b : a)), m = model[best]
  const add = KEYS.map((_, i) => {
    const g = gaps(m, i), mid = g.reduce((a, b) => a + b) / DAYS; let pick = [-1, 0]
    for (let x = mid - 2; x <= mid + 2; x += .05) { const same = all.filter((d) => Math.round(m[d][i] + x) === t[d][i]).length; if (same > pick[0]) pick = [same, x] }
    return Math.round(pick[1] * 100) / 100
  })
  for (const d of all) KEYS.forEach((_, i) => { const e = Math.round(m[d][i] + add[i]) - t[d][i]; off[e] = (off[e] ?? 0) + 1 })
  // The first day in minutes after midnight, then a letter for each day: m is the same as the day before, n a minute later, l a minute earlier.
  const days = KEYS.map((_, i) => t[0][i] + all.slice(1).map((d) => { const step = t[d][i] - t[d - 1][i]; if (Math.abs(step) > 12) throw new Error(`${code} jumps`); if (Math.abs(step) > 2) console.warn(`${code} ${KEYS[i]} moves ${step} minutes on day ${d + 1}`); return String.fromCharCode(109 + step) }).join(''))
  zones[code] = { state: negeri, areas: daerah.replace(/\s+,/g, ',').replace('Genting Higlands', 'Genting Highlands').replace(/^SELURUH NEGERI (.*)$/, (_, s) => s[0] + s.slice(1).toLowerCase()), lat: LATS[best], add, days }
}
for (const code in table) if (!zones[code]) throw new Error(`${code} has times but no name`)
await writeFile('src/data/zones.json', JSON.stringify({ year: YEAR, zones }).replace(/"([A-Z]{3}\d\d)":/g, '\n"$1":') + '\n')
console.log(`${Object.keys(zones).length} zones for ${YEAR}. The app's own calculation against the table, in minutes: ${JSON.stringify(off)}`)
