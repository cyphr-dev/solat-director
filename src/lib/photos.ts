import type { Sky } from '@/lib/sky'

/** A real masjid behind the home page, from Wikimedia Commons. Every one is credited in Di sebalik tabir, as its licence asks. */
export interface Photo { file: string; place: string; by: string; licence: string; /** of the licence */ terms: string; url: string; /** the part that stays in sight when the display cuts some off */ at?: string; skies: Sky[] }
const BY_SA = (v: string) => ({ licence: `CC BY-SA ${v}`, terms: `https://creativecommons.org/licenses/by-sa/${v}` }), CC0 = { licence: 'CC0', terms: 'https://creativecommons.org/publicdomain/zero/1.0/' }
const wiki = (name: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replace(/ /g, '_'))}`

/** To add one: put a landscape WebP or JPEG, about 2000 px wide, in public/photos, and its line here. */
export const PHOTOS: Photo[] = [
  { file: 'nabawi.webp', place: 'Al-Masjid an-Nabawi, Madinah', by: 'Konevi', ...CC0, url: wiki("Al-Masjid An-Nabawi (Bird's Eye View).jpg"), at: '84% 70%', skies: ['subuh'] },
  { file: 'rock.webp', place: 'Dome of the Rock, Jerusalem', by: 'Andrew Shiva / Wikipedia', ...BY_SA('4.0'), url: wiki('Jerusalem-2013(2)-Temple Mount-Dome of the Rock (SE exposure).jpg'), at: '50% 12%', skies: ['zohor'] },
  { file: 'putra.webp', place: 'Masjid Putra, Putrajaya', by: 'Gaodanielbo', ...CC0, url: wiki('MasjidPutra.jpg'), at: '56% 60%', skies: ['asar'] },
  { file: 'faisal.webp', place: 'Faisal Mosque, Islamabad', by: 'Ali Mujtaba', ...BY_SA('4.0'), url: wiki('Ali Mujtaba WLM2015 FAISAL MOSQUE m 10.jpg'), at: '51% 50%', skies: ['asar'] },
  { file: 'haram.webp', place: 'Masjid al-Haram, Makkah', by: 'مريم محمد الغلبان', ...CC0, url: wiki('Masjid al-Haram 2022.jpg'), at: '50% 50%', skies: ['maghrib'] },
  { file: 'kinabalu.webp', place: 'Kota Kinabalu City Mosque, Sabah', by: 'CEphoto, Uwe Aranas', ...BY_SA('4.0'), url: wiki('KotaKinabalu Sabah CityMosque-00.jpg'), at: '74% 40%', skies: ['isyak'] },
]
/** The photo for a sky, another one each day where there are several. */
export const photoFor = (sky: string, day: number) => { const fit = PHOTOS.filter((p) => (p.skies as string[]).includes(sky)), all = fit.length ? fit : PHOTOS; return all[day % all.length] }
