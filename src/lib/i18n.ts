import en from '@/i18n/en.json'
import ms from '@/i18n/ms.json'
import id from '@/i18n/id.json'
import fr from '@/i18n/fr.json'
import es from '@/i18n/es.json'
import de from '@/i18n/de.json'
import tr from '@/i18n/tr.json'
import ru from '@/i18n/ru.json'
import zh from '@/i18n/zh.json'
import ur from '@/i18n/ur.json'
import bn from '@/i18n/bn.json'

// To add a menu language: copy en.json, translate it, and add it here under its code in data/languages.json.
export type Key = keyof typeof en
export type T = (key: Key, values?: Record<string, string | number>) => string
export const MENUS: Record<string, Record<Key, string>> = { en, ms, id, fr, es, de, tr, ru, 'zh-Hant': zh, 'zh-Hans': zh, ur, bn }
export const menuLang = (lang: string) => (MENUS[lang] ? lang : 'en')
export const translator = (lang: string): T => {
  const m = MENUS[menuLang(lang)]
  return (key, values = {}) => m[key].replace(/\{(\w)\}/g, (_, v) => String(values[v] ?? ''))
}
export const isRtl = (lang: string) => /^(ur|fa|fa-AF|ps|sd|ug|ckb|dv|he|nqo)$/.test(lang)
/** The language's own name, when the browser knows it. */
export function ownName(code: string, fallback: string) {
  try { const n = new Intl.DisplayNames([code], { type: 'language', fallback: 'none' }).of(code); return n && n !== code ? n : fallback } catch { return fallback }
}
