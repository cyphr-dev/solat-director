import data from '@/data/hadith.json'

const LIST: { ar: string; src: string; mean: Partial<Record<string, string>> }[] = data.hadith
export const HADITH_VERSIONS: Record<string, string> = data.versions

/** The hadith with a published translation in the language. Traditional Chinese reads the simplified one, and any other language with none reads English. */
export function hadithIn(lang: string) {
  const said = [lang, lang.startsWith('zh') ? 'zh-Hans' : 'en'].find((l) => LIST.some((h) => h.mean[l]))!
  return { said, list: LIST.filter((h) => h.mean[said]).map(({ ar, src, mean }) => ({ ar, src, text: mean[said]! })) }
}

const bare = (s: string) => s.replace(/[\u0610-\u061a\u064b-\u0670]/g, '')
export const letters = (ar: string) => bare(ar).length
/** Words that stay with the one before, as in the blessings after a name. */
const TIED = /^(ﷺ|[([–—-]|(الله|عليه|وعلى|وآله|وسلم|عنه|عنها|عنهما|تعالى)(?![\u0621-\u064a]))/
/** Where a page may turn, with how unwelcome it is there: 0 after a sentence, up to 1 inside a phrase. */
function breaks(text: string, lang: string) {
  const spaced = text.split(' ').length > text.length / 20, at: [number, number][] = []
  const starts = spaced || !('Segmenter' in Intl) ? [...text.matchAll(/ (?=\S)/g)].map((m) => m.index + 1) : [...new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)].filter((x) => x.index && !/^[\p{P}\s]/u.test(x.segment)).map((x) => x.index)
  let depth = 0, seen = 0
  for (const i of starts) {
    for (; seen < i; seen++) depth += '(['.includes(text[seen]) ? 1 : ')]'.includes(text[seen]) ? -1 : 0
    const before = text.slice(0, i).trimEnd()
    at.push([i, depth > 0 || TIED.test(bare(text.slice(i, i + 24))) ? 1 : /[.!?؟۔।。！？]["'”»’)\]]*$/.test(before) ? 0 : /[:;,،؛，；：、]["'”»’)\]]*$/.test(before) ? .12 : .4])
  }
  return at
}
/** The words in n parts of about the same length, parted at a natural break where there is one near. Every word stays, in its order. */
export function part(text: string, n: number, lang: string): string[] {
  const all = n > 1 ? breaks(text, lang) : [], one = text.length / n, out: string[] = []
  let from = 0
  for (let k = 1; k < n; k++) {
    const best = all.filter(([i]) => i > from).sort((a, b) => Math.abs(a[0] - k * one) / one + a[1] - Math.abs(b[0] - k * one) / one - b[1])[0]
    if (!best) break
    out.push(text.slice(from, best[0]).trim()); from = best[0]
  }
  return [...out, text.slice(from).trim()]
}
/** How long to leave a part up, in milliseconds: Arabic is read slower than the meaning, and Chinese or Thai has no spaces to count. */
export const readFor = (text: string, ar: boolean) => {
  const n = text.split(' ').length, words = n > text.length / 20 ? n : text.length / 2
  return Math.min(4e4, Math.max(6000, 2000 + words * (ar ? 480 : 380)))
}
