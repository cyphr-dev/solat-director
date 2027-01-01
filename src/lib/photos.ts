import type { Sky } from '@/lib/sky'

/** A real masjid behind the home page, from Wikimedia Commons. Every one is credited in Di sebalik tabir, as its licence asks. */
export interface Photo { file: string; place: string; by: string; licence: string; /** of the licence */ terms: string; url: string; /** the part that stays in sight when the display cuts some off */ at?: string; skies: Sky[] }
const BY_SA = (v: string) => ({ licence: `CC BY-SA ${v}`, terms: `https://creativecommons.org/licenses/by-sa/${v}` }), CC0 = { licence: 'CC0', terms: 'https://creativecommons.org/publicdomain/zero/1.0/' }
const wiki = (name: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replace(/ /g, '_'))}`

/** To add one: put a landscape JPEG in public/photos, and its line here. */
export const PHOTOS: Photo[] = [
  { file: 'nabawi.jpg', place: 'Al-Masjid an-Nabawi, Madinah', by: 'Konevi', ...CC0, url: wiki("Al-Masjid An-Nabawi (Bird's Eye View).jpg"), at: '60% 70%', skies: ['subuh'] },
  { file: 'ahmed-day.jpg', place: 'Sultan Ahmed Mosque, Istanbul', by: 'kallerna', ...BY_SA('4.0'), url: wiki('Sultan Ahmed Mosque 2022 5.jpg'), skies: ['zohor'] },
  { file: 'ahmed-sunrise.jpg', place: 'Sultan Ahmed Mosque, Istanbul', by: 'Moonik', ...BY_SA('3.0'), url: wiki('Exterior of Sultan Ahmed I Mosque in Istanbul, Turkey 002.jpg'), skies: ['asar'] },
  { file: 'ahmed-dusk.jpg', place: 'Sultan Ahmed Mosque, Istanbul', by: 'Benh LIEU SONG', ...BY_SA('3.0'), url: wiki('Blue Mosque Courtyard Dusk Wikimedia Commons.jpg'), skies: ['maghrib', 'isyak'] },
]
/** The photo for a sky, another one each day where there are several. */
export const photoFor = (sky: string, day: number) => { const fit = PHOTOS.filter((p) => (p.skies as string[]).includes(sky)), all = fit.length ? fit : PHOTOS; return all[day % all.length] }
