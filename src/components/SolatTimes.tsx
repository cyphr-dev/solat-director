import { useEffect, useMemo, useState } from 'react'
import { LocateFixedIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Check } from '@/components/Panel'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import type { SetSettings, Settings } from '@/lib/settings'
import type { T } from '@/lib/i18n'
import { Tiles } from '@/components/Pages'
import { autoMethod, deviceZone, guessPlace, loadCities, METHODS, solatTimes, type City } from '@/lib/times'
import { cn } from '@/lib/utils'

const locale = (l: string) => { try { return Intl.getCanonicalLocales(l)[0] } catch { return 'en' } }
function span(ms: number, lang: string) {
  const m = Math.max(1, Math.ceil(ms / 60000)), part = (v: number, unit: string) => new Intl.NumberFormat(locale(lang), { style: 'unit', unit, unitDisplay: 'short' }).format(v)
  return [m >= 60 && part(Math.floor(m / 60), 'hour'), m % 60 > 0 && part(m % 60, 'minute')].filter(Boolean).join(' ')
}

/** Today's solat times, worked out on the device and kept up to date. */
export function useTimes(s: Settings, set: SetSettings) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(id) }, [])
  useEffect(() => { if (!s.place) guessPlace().then((p) => p && set((o) => (o.place ? {} : { place: p }))).catch(() => {}) }, [s.place, set])
  const got = useMemo(() => (s.place ? solatTimes(s.place, s.method, s.hanafi, now) : null), [s.place, s.method, s.hanafi, now])
  return { got, now }
}

type Times = ReturnType<typeof useTimes>
/** The next solat and how long until then. */
export function NextSolat({ t, lang, times: { got, now }, tall }: { t: T; lang: string; times: Times; tall?: boolean }) {
  if (!got) return null
  const [before, after] = t('nextIn', { s: '\u0000', d: span(+got.next.at - +now, lang) }).split('\u0000')
  return <h2 id="nextSolat" className={cn('text-base wide:text-xl', tall && 'on-sky')}>{before}<strong className={cn('me-1 font-title leading-none', tall ? 'block text-4xl/[1.3] wide:text-5xl/[1.3]' : 'text-4xl wide:text-5xl')}>{t(got.next.id)}</strong>{after}</h2>
}

/** The day's times. */
export function TimesList({ s, t, lang, times: { got } }: { s: Settings; t: T; lang: string; times: Times }) {
  if (!got) return null
  const clock = (d: Date) => new Intl.DateTimeFormat(locale(lang), { hour: 'numeric', minute: '2-digit', timeZone: s.place!.tz }).format(d)
  return (
    <ul aria-label={t('solatTimes')} className="grid grid-cols-3 wide:grid-cols-6">
      {got.today.map((day) => {
        const next = day.id === got.next.id, x = next ? got.next : day // after Isyak, tomorrow's Subuh
        return <li key={x.id} aria-current={next ? 'time' : undefined} className="relative min-w-0 border-(--strip-line) px-1 py-2.5 text-center leading-snug not-[:nth-child(3n+1)]:border-s nth-[n+4]:border-t wide:px-2 wide:py-1 wide:not-first:border-s wide:nth-[n+4]:border-t-0">
          <span className={cn('block text-[clamp(.9375rem,4vw,1.125rem)] wrap-anywhere wide:text-[clamp(.9375rem,1.7vw,1.5rem)]', next ? 'font-bold' : 'text-(--strip-soft)')}>{t(x.id)}</span><time dateTime={x.at.toISOString()} className={cn('block text-[clamp(1rem,5.4vw,1.5rem)] leading-tight whitespace-nowrap tabular-nums wide:text-[clamp(1.15rem,2.7vw,2.75rem)]', next ? 'font-bold' : 'text-(--strip-soft)')}><bdi>{clock(x.at)}</bdi></time>
          {next && <span aria-hidden="true" className="absolute inset-x-0 bottom-1 mx-auto h-1 w-10 rounded-full bg-primary wide:-bottom-1.5 tall:wide:-bottom-2.5" />}
        </li>
      })}
    </ul>
  )
}

const plain = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export function PlaceDialog({ s, set, t, onClose }: { s: Settings; set: SetSettings; t: T; onClose: () => void }) {
  const [cities, setCities] = useState<City[]>([])
  const [q, setQ] = useState('')
  const [fail, setFail] = useState(false)
  useEffect(() => { loadCities().then(setCities).catch(() => {}) }, [])
  const key = plain(q.trim())
  const hits = useMemo(() => (key.length < 2 ? [] : [...cities.filter((c) => plain(c[0]).startsWith(key)), ...cities.filter((c) => !plain(c[0]).startsWith(key) && plain(c.slice(0, 3).join(' ')).includes(key))].slice(0, 30)), [cities, key])
  const here = () => {
    setFail(false)
    if (!navigator.geolocation) { setFail(true); return }
    // Two decimals, about a kilometre: enough for the times.
    navigator.geolocation.getCurrentPosition(({ coords: c }) => { set({ place: { name: t('here'), lat: Math.round(c.latitude * 100) / 100, lng: Math.round(c.longitude * 100) / 100, tz: deviceZone() } }); onClose() }, () => setFail(true), { timeout: 15000, maximumAge: 36e5 })
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')} described={key.length < 2} className={cn('[&_label]:shrink-0', key.length > 1 && 'h-[min(100dvh-24px,40rem)]')}>
        <DialogHeader><DialogTitle>{t('place')}</DialogTitle>{key.length < 2 && <DialogDescription>{t('timesNote')}</DialogDescription>}</DialogHeader>
        <Button variant="outline" onClick={here}><LocateFixedIcon aria-hidden="true" />{t('useHere')}</Button>
        {fail && <p role="alert" className="font-bold">{t('locFail')}</p>}
        <Input id="city" type="search" autoComplete="off" placeholder={t('findCity')} aria-label={t('findCity')} value={q} onChange={(e) => setQ(e.target.value)} />
        {key.length > 1 ? hits.length || !cities.length ? <Tiles items={hits} minW={15} minH={3.4} gap={.3} reset={key} t={t} render={(c) => <button key={c.join()} data-city onClick={() => { set({ place: { name: c[0], lat: c[3], lng: c[4], tz: c[5] } }); onClose() }} className="flex min-w-0 cursor-pointer flex-col justify-center rounded-xl px-3 text-start leading-tight outline-none hover:bg-foreground/10 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"><span className="line-clamp-1 font-bold">{c[0]}</span><span className="line-clamp-1 text-sm text-soft">{[c[1], c[2]].filter(Boolean).join(', ')}</span></button>} /> : <p className="flex-1" role="status">{t('noCity')}</p> : <>
        <Label htmlFor="method" className="flex-col items-start gap-1.5">{t('method')}
          <NativeSelect id="method" value={s.method} onChange={(e) => set({ method: e.target.value })}>
            <option value="">{t('auto')}{s.place ? `: ${METHODS.find((m) => m.id === autoMethod(s.place!.tz))!.name}` : ''}</option>
            {METHODS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </NativeSelect>
        </Label>
        <Check id="hanafi" on={s.hanafi} set={(hanafi) => set({ hanafi })}>{t('hanafi')}</Check>
        </>}
      </DialogContent>
    </Dialog>
  )
}
