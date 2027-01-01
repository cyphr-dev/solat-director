import type { Sky } from '@/lib/sky'

/** A real masjid behind the home page, from Wikimedia Commons. Every one is credited in Di sebalik tabir, as its licence asks. */
export interface Photo { /** its files are src/photos/<file>-wide-… and -tall-… */ file: string; /** width over height of the wide one */ ratio: number; place: string; by: string; licence: string; /** of the licence */ terms: string; url: string; /** the part of the wide one that stays in sight when the display cuts some off */ at?: string; skies: Sky[] }
const BY_SA = (v: string) => ({ licence: `CC BY-SA ${v}`, terms: `https://creativecommons.org/licenses/by-sa/${v}` }), CC0 = { licence: 'CC0', terms: 'https://creativecommons.org/publicdomain/zero/1.0/' }
const wiki = (name: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replace(/ /g, '_'))}`

/** To add one: give its original to tools/photos.py, which makes every size, and add its line here with the ratio it prints. */
export const PHOTOS: Photo[] = [
  { file: 'nabawi', ratio: 1.51, place: 'Al-Masjid an-Nabawi, Madinah', by: 'Konevi', ...CC0, url: wiki("Al-Masjid An-Nabawi (Bird's Eye View).jpg"), at: '84% 70%', skies: ['subuh'] },
  { file: 'rock', ratio: 1.38, place: 'Dome of the Rock, Jerusalem', by: 'Andrew Shiva / Wikipedia', ...BY_SA('4.0'), url: wiki('Jerusalem-2013(2)-Temple Mount-Dome of the Rock (SE exposure).jpg'), at: '50% 12%', skies: ['zohor'] },
  { file: 'putra', ratio: 1.78, place: 'Masjid Putra, Putrajaya', by: 'Gaodanielbo', ...CC0, url: wiki('MasjidPutra.jpg'), at: '56% 60%', skies: ['asar'] },
  { file: 'faisal', ratio: 1.44, place: 'Faisal Mosque, Islamabad', by: 'Ali Mujtaba', ...BY_SA('4.0'), url: wiki('Ali Mujtaba WLM2015 FAISAL MOSQUE m 10.jpg'), at: '51% 50%', skies: ['asar'] },
  { file: 'haram', ratio: 2.52, place: 'Masjid al-Haram, Makkah', by: 'مريم محمد الغلبان', ...CC0, url: wiki('Masjid al-Haram 2022.jpg'), at: '50% 50%', skies: ['maghrib'] },
  { file: 'kinabalu', ratio: 1.5, place: 'Kota Kinabalu City Mosque, Sabah', by: 'CEphoto, Uwe Aranas', ...BY_SA('4.0'), url: wiki('KotaKinabalu Sabah CityMosque-00.jpg'), at: '74% 40%', skies: ['isyak'] },
]
/** The photo for a sky, another one each day where there are several. */
export const photoFor = (sky: string, day: number) => { const fit = PHOTOS.filter((p) => (p.skies as string[]).includes(sky)), all = fit.length ? fit : PHOTOS; return all[day % all.length] }

const URLS = import.meta.glob<string>('../photos/*', { query: '?url', import: 'default', eager: true })
const WIDTHS = { wide: [960, 1600, 2400], tall: [480, 800, 1120] }, SPARE = { wide: 1600, tall: 800 }
const url = (p: Photo, kind: 'wide' | 'tall', w: number, type: string) => URLS[`../photos/${p.file}-${kind}-${w}.${type}`]
/** What the browser chooses from: the smallest size that fills its display, already cropped on an upright one. Only the one it picks is downloaded.
    `sizes` is how wide the photo is drawn, which is more than the display when it is as tall as the hall, about 84% of the page. */
export const sourcesOf = (p: Photo) => {
  const at = (kind: 'wide' | 'tall') => WIDTHS[kind].map((w) => `${url(p, kind, w, 'avif')} ${w}w`).join(', ')
  const media = '(max-aspect-ratio: 4/5)', tall = 'max(100vw, 56vh)', wide = `max(100vw, ${Math.round(84 * p.ratio)}vh)`
  return { src: url(p, 'wide', SPARE.wide, 'webp'), sources: [
    { type: 'image/avif', media, srcSet: at('tall'), sizes: tall }, { type: 'image/avif', srcSet: at('wide'), sizes: wide },
    { type: 'image/webp', media, srcSet: url(p, 'tall', SPARE.tall, 'webp') },
  ] }
}
