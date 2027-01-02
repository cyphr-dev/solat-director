import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skyline } from '@/components/Hall'
import { Flow } from '@/components/Pages'
import about from '@/data/about.json'
import { HADITH_VERSIONS } from '@/lib/hadith'
import { PHOTOS } from '@/lib/photos'
import { CHECKED, LANGUAGES, NIAT, READINGS, solatName, type SolatId } from '@/lib/solat'
import type { T } from '@/lib/i18n'

const A = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-[3px] focus-visible:ring-ring">{children}</a>
export const BuiltBy = ({ t }: { t: T }) => { const [a, b] = t('love', { s: '\u0000' }).split('\u0000'); return <>{a}<A href="https://cyphr.my">cyphrlabs</A>{b}</> }
const TOOLS: [name: string, by: string, licence: string, url: string][] = [
  ['Amiri, Amiri Quran', 'Khaled Hosny', 'OFL', 'https://github.com/aliftype/amiri'],
  ['Geist', 'Vercel and basement.studio', 'OFL', 'https://github.com/vercel/geist-font'],
  ['Playfair Display', 'Claus Eggers Sørensen', 'OFL', 'https://github.com/clauseggers/Playfair'],
  ['Noto Sans', 'Google', 'OFL', 'https://github.com/notofonts/latin-greek-cyrillic'],
  ['MediaPipe', 'Google', 'Apache 2.0', 'https://github.com/google-ai-edge/mediapipe'],
  ['Adhan', 'Batoul Apps', 'MIT', 'https://github.com/batoulapps/adhan-js'],
  ['city-timezones', 'Kevin Roberts and contributors', 'MIT', 'https://github.com/kevinroberts/city-timezones'],
  ['GeoNames', 'GeoNames, through @worldkit/cities-data', 'CC BY 4.0', 'https://www.geonames.org'],
  ['e-Solat', 'JAKIM, official solat times of Malaysia, through Waktu Solat Project', 'public timetable', 'https://www.e-solat.gov.my'],
  ['jakim.geojson', 'Waktu Solat Project, zone outlines, made simpler and brought up to 2027 here', 'CC BY-SA 4.0', 'https://github.com/mptwaktusolat/jakim.geojson'],
  ['React', 'Meta and contributors', 'MIT', 'https://react.dev'],
  ['shadcn/ui', 'shadcn', 'MIT', 'https://ui.shadcn.com'],
  ['Radix UI', 'WorkOS', 'MIT', 'https://www.radix-ui.com'],
  ['Lucide', 'Lucide contributors', 'ISC', 'https://lucide.dev'],
  ['Tailwind CSS', 'Tailwind Labs', 'MIT', 'https://tailwindcss.com'],
  ['Vite', 'VoidZero and contributors', 'MIT', 'https://vite.dev'],
  ['TypeScript', 'Microsoft', 'Apache 2.0', 'https://www.typescriptlang.org'],
]
const PARTS = [['p_takbir', 'takbir'], ['p_iftitah', 'iftitah'], ['p_ruku', 'ruku'], ['p_itidal', 'itidal'], ['p_sujud', 'sujud'], ['p_duduk', 'duduk'], ['p_awal', 'tahiyat'], ['p_akhir', 'selawat'], ['r_doa', 'doa'], ['p_qunut', 'qunut'], ['p_salam', 'salam'], ['a_istighfar', 'istighfar'], ['a_antas', 'antas'], ['a_tasbih', 'tasbih'], ['a_tahlil', 'tahlil'], ['a_ainni', 'ainni']] as const
const H = ({ children }: { children: ReactNode }) => <h3 className="mb-1.5 break-after-avoid pt-2 text-lg font-bold">{children}</h3>
const LIST = 'leading-relaxed [&>li]:mb-2'

export function About({ t, onClose }: { t: T; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')} className="h-[min(100dvh-24px,48rem)] max-w-[46rem] leading-relaxed">
        <div className="relative isolate -mx-6 -mt-6 h-36 shrink-0 max-tall:hidden"><Skyline /></div>
        <DialogHeader><DialogTitle>{t('behind')}</DialogTitle></DialogHeader>
        <Flow minW={19} maxCols={2} gap={2.5} t={t} className="[&_li]:break-inside-avoid [&_p]:mb-3 [&_p]:break-inside-avoid [&_ul]:mb-3">
        {about.story.map((p) => <p key={p} lang="en" dir="ltr" className="font-title text-xl leading-normal">{p}</p>)}
        <p className="text-lg"><BuiltBy t={t} /></p>
        <p>{t('claude')}</p>
        <H>{t('cQuran')}</H>
        <ul lang="en" dir="ltr" className={LIST}>
          <li>Uthmani text typeset by Khaled Hosny for the Amiri font, compared letter by letter with the text of <A href="https://quranenc.com">QuranEnc</A>.</li>
          <li>Transliteration from <A href="https://tanzil.net">Tanzil</A>, through <A href="https://github.com/risan/quran-json">quran-json</A> by Risan Bagja Pradana (CC BY 4.0).</li>
          <li>Collected in <A href="https://github.com/fawazahmed0/quran-api">quran-api</A> by Fawaz Ahmed.</li>
        </ul>
        <H>{t('cHadith')}</H>
        <p>{t('aboutNote')}</p><p>{t('aboutAI')}</p>
        <ul lang="en" dir="ltr" className={LIST}>
          {PARTS.map(([name, k]) => <li key={k}><bdi>{t(name)}</bdi>: {READINGS[k].src}</li>)}
          {CHECKED && <><li>Aidilfitri and Aidiladha, the tasbih between the takbir, and the readings of Jenazah after the third and fourth takbir: {READINGS.antara.src}. The number of tasbih, 6 and then 4, follows a guide credited to JAKIM; MUIS also has one after the seventh takbir. The solat for an eclipse has two rukuk in each rakaat, as described by MUIS and Indonesia’s Ministry of Religious Affairs; MUIS also allows it with one.</li>
          <li>Niat before takbir: not from hadith. The niat itself is in the heart, and these are wordings taught to help it. They are for praying alone, except Jumaat, which is behind an imam. Their spelling and vowel marks are made alike here.
            {' '}{Object.entries(NIAT).reduce<[string, string[]][]>((a, [k, x]) => { const name = k.startsWith('witir') ? `${t('witir')} ${k.slice(5)}` : solatName(k as SolatId, t), had = a.find(([src]) => src === x.src); if (had) had[1].push(name); else a.push([x.src, [name]]); return a }, []).map(([src, names]) => `${names.join(', ')}: ${src}.`).join(' ')}</li></>}
          <li>Home page hadith, in Arabic and every translation: <A href="https://hadeethenc.com">HadeethEnc.com</A>, the Encyclopedia of Translated Prophetic Hadiths, shown whole and unchanged. Versions: {LANGUAGES.filter((l) => HADITH_VERSIONS[l.code]).map((l) => `${l.name} ${HADITH_VERSIONS[l.code]}`).join(', ')}.</li>
          <li>Arabic of the other readings collected in <A href="https://github.com/fawazahmed0/hadith-api">hadith-api</A> by Fawaz Ahmed.</li>
        </ul>
        <H>{t('cTrans')}</H>
        <p lang="en" dir="ltr">Used as published, except that verse numbers and footnote marks are left out.</p>
        <ul lang="en" dir="ltr" className={LIST}>
          {LANGUAGES.map((l) => <li key={l.code}>{l.name}: {l.url ? <A href={l.url}>{l.by}</A> : l.by}</li>)}
        </ul>
        <H>{t('cPhotos')}</H>
        <p lang="en" dir="ltr">From Wikimedia Commons, cropped, made smaller and tinted in the app. Each photo stays under its own licence.</p>
        <ul lang="en" dir="ltr" className={LIST}>
          {PHOTOS.map((p) => <li key={p.file}><A href={p.url}>{p.place}</A>: <bdi>{p.by}</bdi> (<A href={p.terms}>{p.licence}</A>)</li>)}
        </ul>
        <H>{t('cTools')}</H>
        <ul lang="en" dir="ltr" className={LIST}>
          {TOOLS.map(([name, by, licence, url]) => <li key={name}><A href={url}>{name}</A>: {by} ({licence})</li>)}
        </ul>
        </Flow>
      </DialogContent>
    </Dialog>
  )
}
