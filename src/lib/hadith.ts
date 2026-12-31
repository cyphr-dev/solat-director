import data from '@/data/hadith.json'

const LIST: { ar: string; src: string; mean: Partial<Record<string, string>> }[] = data.hadith
export const HADITH_VERSIONS: Record<string, string> = data.versions

const bare = (ar: string) => ar.replace(/[\u0610-\u061a\u064b-\u0670]/g, '').length

/** The hadith with a published translation in the language, shortest first. Traditional Chinese reads the simplified one, and any other language with none reads English. */
export function hadithIn(lang: string) {
  const said = [lang, lang.startsWith('zh') ? 'zh-Hans' : 'en'].find((l) => LIST.some((h) => h.mean[l]))!
  return { said, list: LIST.filter((h) => h.mean[said]).map(({ ar, src, mean }) => ({ ar, src, text: mean[said]! })).sort((a, b) => 1.3 * bare(a.ar) + a.text.length - 1.3 * bare(b.ar) - b.text.length) }
}
