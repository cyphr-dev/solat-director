// Writes src/data/hadith.json: the home page hadith, with every translation HadeethEnc.com has published in one of the app's languages.
// Its terms: nothing changed, added or left out; the source named; the version number given. So each hadith is shown whole, narrator included.
// Run `node tools/hadith.mjs` again to bring in newer versions.
import { readFile, writeFile } from 'node:fs/promises'

const SITE = 'https://hadeethenc.com'
/** HadeethEnc's number for each hadith, and where it stands in the book. Every language has its own round of those published in it; Malay has the fewest. */
const PICKS = [[5382, 'Sahih Muslim 482'], [3591, 'Sahih Muslim 233'], [4198, 'Sahih al-Bukhari 574'], [65000, 'Sahih Muslim 16'], [3441, 'Sahih al-Bukhari 645'], [3567, 'Jami‘ at-Tirmidhi 3383'], [6263, 'Sahih Muslim 245'], [3588, 'Sunan an-Nasa’i 5'], [3031, 'Sahih al-Bukhari 723'], [4717, 'Sahih al-Bukhari 13'], [5479, 'Sunan Abi Dawud 521'], [3581, 'Sahih al-Bukhari 6488'], [5436, 'Sahih al-Bukhari 662'], [5913, 'Sahih al-Bukhari 5027'], [3553, 'Sahih al-Bukhari 2996'], [5509, 'Jami‘ at-Tirmidhi 3370'], [65104, 'Sunan Abi Dawud 874'], [3017, 'Sunan Abi Dawud 5124'], [5346, 'Sahih al-Bukhari 6021'], [65255, 'Jami‘ at-Tirmidhi 2317'], [5866, 'Sahih al-Bukhari 69'], [3716, 'Sahih al-Bukhari 2076'], [8402, 'Sahih Muslim 373'], [4191, 'Jami‘ at-Tirmidhi 2647'], [4939, 'Sahih Muslim 2592'], [3569, 'Sahih Muslim 756'], [3013, 'Sahih al-Bukhari 611']]
/** The longest translation used, in characters. A longer one would be small print even on a wide screen, and none may be shortened. The home page picks from those that fit the screen. */
const LONGEST = 330
/** The app's language code, where HadeethEnc uses another. */
const CODES = { 'zh-Hans': 'zh', 'fa-AF': 'prs', fil: 'tl', ckb: 'ku', tw: 'ak' }

async function get(url, options) {
  for (let i = 1; ; i++) {
    try { const r = await fetch(url, options); if (r.status >= 400) throw new Error(`${r.status} ${url}`); return r } catch (e) { if (i === 4) throw e; await new Promise((r) => setTimeout(r, i * 2000)) }
  }
}
const one = async (id, code) => (await get(`${SITE}/api/v1/hadeeths/one/?language=${code}&id=${id}`)).json()
const tidy = (s) => s.replace(/\s+/g, ' ').trim() // line breaks and double spaces only

const langs = JSON.parse(await readFile('src/data/languages.json', 'utf8')).map((l) => l.code), hadith = [], used = new Set()
for (const [id, src] of PICKS) {
  const en = await one(id, 'en'), mean = {}
  for (const lang of langs) {
    const code = CODES[lang] ?? lang
    if (!en.translations.includes(code)) continue
    const x = await one(id, code)
    if (!x.hadeeth || String(x.id) !== String(id)) throw new Error(`${id} ${code}: no text`)
    const text = tidy(x.hadeeth); if (text.length > LONGEST) continue
    mean[lang] = text; used.add(lang)
  }
  hadith.push({ id, src, ar: tidy(en.hadeeth_ar), mean })
  console.log(src, Object.keys(mean).length, 'languages')
}
const versions = {}
for (const lang of langs.filter((l) => used.has(l))) {
  const to = (await get(`${SITE}/en/browse/download/${CODES[lang] ?? lang}/csv`, { redirect: 'manual' })).headers.get('location')
  versions[lang] = to?.match(/-v([\d.]+)\.csv$/)?.[1]
  if (!versions[lang]) throw new Error(`${lang}: no version`)
}
await writeFile('src/data/hadith.json', JSON.stringify({ versions, hadith }, null, 1) + '\n')
