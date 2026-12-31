import data from '@/data/hadith.json'

const LIST: { ar: string; src: string; mean: Partial<Record<string, string>> }[] = data.hadith
export const HADITH_VERSIONS: Record<string, string> = data.versions

/** The day's hadith, out of those with a published translation in the language. Traditional Chinese reads the simplified one, and any other language with none reads English. */
export function hadithOf(lang: string, day: number) {
  const said = [lang, lang.startsWith('zh') ? 'zh-Hans' : 'en'].find((l) => LIST.some((h) => h.mean[l]))!
  const own = LIST.filter((h) => h.mean[said]), { ar, src, mean } = own[day % own.length]
  return { ar, src, text: mean[said]!, said }
}
