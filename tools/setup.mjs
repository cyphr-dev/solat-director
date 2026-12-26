// Fetches what is too large for the repository, or belongs to others: the published translations and the movement tracker.
// Every source is pinned, so a build today and a build next year give the same app.
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'

const QURAN_API = 'https://raw.githubusercontent.com/fawazahmed0/quran-api/93e6f64925ae76273520d636fcaaf061129f2316/editions/'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'

async function get(url) {
  for (let i = 1; ; i++) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return Buffer.from(await r.arrayBuffer()) } catch (e) { if (i === 4) throw e; await new Promise((r) => setTimeout(r, i * 2000)) }
  }
}

await mkdir('public/mp', { recursive: true })
await mkdir('public/t', { recursive: true })
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) await copyFile(`node_modules/@mediapipe/tasks-vision/wasm/${f}`, `public/mp/${f}`)
if (!existsSync('public/mp/pose_lite.task')) await writeFile('public/mp/pose_lite.task', await get(MODEL))

// Verse numbers at the start and footnote marks are taken out. Nothing else is changed.
const clean = (s) => s.replace(/^\s*\p{Nd}+\s*[.)]\s*/u, '').replace(/\[\p{Nd}+\]|<[^>]*>/gu, '').replace(/[\s\x85]+/g, ' ').trim()
const todo = Object.entries(JSON.parse(await readFile('tools/editions.json', 'utf8'))).filter(([code]) => !existsSync(`public/t/${code}.json`))
const one = async ([code, edition]) => {
  const verses = JSON.parse(await get(`${QURAN_API}${edition}.json`)).quran.sort((a, b) => a.chapter - b.chapter || a.verse - b.verse)
  if (verses.length !== 6236) throw new Error(`${edition} has ${verses.length} verses`)
  await writeFile(`public/t/${code}.json`, '[\n' + verses.map((v) => JSON.stringify(clean(v.text))).join(',\n') + '\n]\n')
}
await Promise.all(Array.from({ length: 6 }, async () => { for (let x; (x = todo.shift()); ) await one(x) }))
console.log('Translations and movement tracker are ready.')
