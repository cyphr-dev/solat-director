// Writes src/data/cities.json, the places that the search knows, largest first, and src/data/guess.json, one place for each time zone. Run `node tools/places.mjs`, then `python3 tools/zone_map.py`.
// Towns are from GeoNames (CC BY 4.0), through @worldkit/cities-data. In Malaysia, Singapore and Brunei every town counts; elsewhere those of 15,000 people or more.
// Places that city-timezones has and GeoNames lacks nearby stay in, so nothing that could be found before is lost.
import { readFile, writeFile } from 'node:fs/promises'
import { cityDataCountries, loadCities } from '@worldkit/cities-data'
import { states } from '@worldkit/states'
import cityTimezones from 'city-timezones'

const ALL = ['MY', 'SG', 'BN'], LEAST = 15000
const names = new Intl.DisplayNames('en', { type: 'region' })
const STATE = { Penang: 'Pulau Pinang', Malacca: 'Melaka' }, COUNTRY = { PS: 'Palestine' }, ISO = { Kosovo: 'XK', Somaliland: 'SO' }
const places = [], near = new Map(), cell = (lat, lng) => `${Math.floor(lat * 5)},${Math.floor(lng * 5)}`
const add = (x) => { places.push(x); const k = cell(x.lat, x.lng); near.has(k) ? near.get(k).push(x) : near.set(k, [x]) }
const around = (lat, lng) => [-.2, 0, .2].flatMap((a) => [-.2, 0, .2].flatMap((b) => near.get(cell(lat + a, lng + b)) ?? [])).filter((x) => Math.hypot(x.lat - lat, (x.lng - lng) * Math.cos(lat * Math.PI / 180)) < .1)
for (const iso of Object.keys(cityDataCountries())) {
  const state = new Map(states(iso).map((s) => [s.code, s.name]))
  for (const c of await loadCities(iso)) if (ALL.includes(iso) || c.population >= LEAST) add({ name: c.name, state: STATE[state.get(c.state)] ?? state.get(c.state) ?? '', iso, lat: c.lat, lng: c.lng, tz: c.timezone, people: c.population })
}
const from = places.length
for (const c of cityTimezones.cityMapping) if (c.timezone && !around(c.lat, c.lng).length) add({ name: c.city, state: c.province ?? '', iso: ISO[c.country] ?? c.iso2, lat: c.lat, lng: c.lng, tz: c.timezone, people: c.pop })
// The areas that JAKIM names for its zones, where GeoNames has no town by that name.
for (const [name, state, lat, lng] of JSON.parse(await readFile('tools/areas.json', 'utf8'))) add({ name, state, iso: 'MY', lat, lng, tz: lng > 109 ? 'Asia/Kuching' : 'Asia/Kuala_Lumpur', people: 0 })
places.sort((a, b) => b.people - a.people)
// Each place is name, state, country, latitude, longitude and time zone. The repeated ones are numbers into lists.
const list = () => { const at = new Map(); return { at, of: (k) => { if (!at.has(k)) at.set(k, at.size); return at.get(k) } } }
const S = list(), C = list(), T = list(), round = (x) => Math.round(x * 1000) / 1000
const rows = places.map((p) => [p.name, S.of(p.state), C.of(p.iso), round(p.lat), round(p.lng), T.of(p.tz)])
await writeFile('src/data/cities.json', `{"states":${JSON.stringify([...S.at.keys()])},\n"countries":${JSON.stringify([...C.at.keys()].map((iso) => COUNTRY[iso] ?? names.of(iso)))},\n"zones":${JSON.stringify([...T.at.keys()])},\n"places":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`)
// One place for each time zone, for the first guess: the city the zone is named after, or the largest.
const guess = {}
for (const p of places) { const named = p.tz.split('/').pop().replace(/_/g, ' '); if (!guess[p.tz] || (p.name === named && guess[p.tz][0] !== named)) guess[p.tz] = [p.name, round(p.lat), round(p.lng)] }
await writeFile('src/data/guess.json', JSON.stringify(guess).replace(/],"/g, '],\n"') + '\n')
console.log(`${places.length} places in ${C.at.size} countries: ${from} from GeoNames, the rest from city-timezones and JAKIM's list.`)
