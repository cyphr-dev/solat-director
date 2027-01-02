import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { LocateFixedIcon, MapPinOffIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Check, Dropdown } from '@/components/Panel'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Alert } from '@/components/ui/alert'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { SetSettings, Settings } from '@/lib/settings'
import type { T } from '@/lib/i18n'
import { Nothing } from '@/components/Nothing'
import { rem, Tiles } from '@/components/Pages'
import { loadZoneMap, zoneName, ZONE_YEAR, type ZoneMap } from '@/lib/malaysia'
import { autoMethod, deviceZone, findCities, guessPlace, loadCities, METHODS, needsZone, official, placeZone, solatTimes, withZone, type City, type Place } from '@/lib/times'
import { cn } from '@/lib/utils'

const locale = (l: string) => { try { return Intl.getCanonicalLocales(l)[0] } catch { return 'en' } }
function span(ms: number, lang: string) {
  const m = Math.max(1, Math.ceil(ms / 60000)), part = (v: number, unit: string) => new Intl.NumberFormat(locale(lang), { style: 'unit', unit, unitDisplay: 'short' }).format(v)
  return [m >= 60 && part(Math.floor(m / 60), 'hour'), m % 60 > 0 && part(m % 60, 'minute')].filter(Boolean).join(' ')
}

/** Today's solat times, worked out on the device and kept up to date. */
export function useTimes(s: Settings, set: SetSettings) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { let id = 0; const tick = () => { setNow(new Date()); wait() }, wait = () => { id = window.setTimeout(tick, 15000 - (Date.now() % 15000) + 5) }; wait(); return () => clearTimeout(id) }, []) // in step with the clock, which shows on the page
  useEffect(() => { if (!s.place) guessPlace().then((p) => p && set((o) => (o.place ? {} : { place: p }))).catch(() => {}) }, [s.place, set])
  useEffect(() => {
    const p = s.place
    if (p && needsZone(p)) withZone(p).then((q) => set((o) => (o.place === p ? { place: q } : {}))).catch(() => {})
  }, [s.place, set])
  const got = useMemo(() => (s.place ? solatTimes(s.place, s.method, s.hanafi, now) : null), [s.place, s.method, s.hanafi, now])
  return { got, now }
}

type Times = ReturnType<typeof useTimes>
const clockOf = (d: Date, lang: string, tz: string) => new Intl.DateTimeFormat(locale(lang), { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(d)

/** The time now, then the solat whose time it is and how long that lasts, on one line that shrinks to fit. Between Syuruk and Zohor it is the next solat and how long until then. On an upright screen (`stack`) the time stands above the solat. In the arch (`tall`) the countdown goes below. */
export function NowSolat({ s, t, lang, times: { got, now }, tall, stack }: { s: Settings; t: T; lang: string; times: Times; tall?: boolean; stack?: boolean }) {
  const line = useRef<HTMLDivElement>(null)
  const clock = got && clockOf(now, lang, s.place!.tz), left = got && span(+got.turn.till - +now, lang)
  useLayoutEffect(() => {
    const el = line.current, room = el?.parentElement
    if (!el || !room || (tall && !stack)) return
    const fit = () => { el.style.fontSize = ''; const full = parseFloat(getComputedStyle(el).fontSize), c = getComputedStyle(room), have = room.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); el.style.fontSize = `${Math.max(.5, Math.min(1, have / el.scrollWidth)) * full}px` }
    fit()
    const ro = new ResizeObserver(fit); ro.observe(room)
    document.fonts.ready.then(fit)
    return () => ro.disconnect()
  }, [clock, left, lang, s.scale, got?.turn.id, tall, stack])
  if (!got) return null
  const [before, after] = t(got.turn.on ? 'endsIn' : 'nextIn', { s: '\u0000', d: left! }).split('\u0000')
  const time = <time id="now" className="font-title font-normal lining-nums tabular-nums"><bdi>{clock}</bdi></time>, bar = <span aria-hidden="true" className="h-[.9em] w-px shrink-0 bg-current opacity-40" />
  const small = stack ? 'text-[max(.8125rem,.42em)] tracking-normal' : 'text-[.42em] tracking-normal'
  const solat = <h2 id="nowSolat"><span className={small}>{before}</span><strong className="me-[.2em] font-title">{t(got.turn.id)}</strong><span className={small}>{after}</span></h2>
  if (stack) return <div ref={line} className={cn('flex w-max flex-col items-center gap-[.12em] text-[min(2.25rem,4.2dvh)] leading-none whitespace-nowrap wide:text-[min(4.5rem,5.4dvh)]', tall && 'on-sky')}><div className="text-[1.2em]">{time}</div><div className="text-[.8em]">{solat}</div></div>
  if (tall) return <div className="on-sky"><div className="flex items-center justify-center gap-[.5em] text-[1.6rem] leading-snug whitespace-nowrap wide:text-4xl">{time}{bar}<strong className="font-title">{t(got.turn.id)}</strong></div><h2 id="nowSolat" className="text-base wide:text-xl">{before}<span className="sr-only">{t(got.turn.id)}</span>{after}</h2></div>
  return (
    <div ref={line} className="flex w-max items-center gap-[.5em] text-4xl leading-none whitespace-nowrap wide:text-5xl short:wide:text-4xl">{time}{bar}
      {solat}
    </div>
  )
}

/** The day's times. */
export function TimesList({ s, t, lang, times: { got } }: { s: Settings; t: T; lang: string; times: Times }) {
  if (!got) return null
  return (
    <ul aria-label={t('solatTimes')} className="grid grid-cols-3 wide:grid-cols-6">
      {got.today.map((x) => {
        const lit = x.id === got.turn.id
        return <li key={x.id} aria-current={lit && got.turn.on ? 'time' : undefined} className="relative min-w-0 border-(--strip-line) font-title px-1 py-2.5 text-center leading-snug not-[:nth-child(3n+1)]:border-s nth-[n+4]:border-t wide:px-2 wide:py-1 wide:not-first:border-s wide:nth-[n+4]:border-t-0">
          <span className={cn('block text-[clamp(.9375rem,4vw,1.125rem)] hyphens-auto wrap-break-word wide:text-[clamp(.9375rem,1.7vw,1.5rem)]', lit ? 'font-bold' : 'text-(--strip-soft)')}>{t(x.id)}</span><time dateTime={x.at.toISOString()} className={cn('block text-[clamp(1rem,5.4vw,1.5rem)] leading-tight whitespace-nowrap lining-nums tabular-nums wide:text-[clamp(1.15rem,2.7vw,2.75rem)]', lit ? 'font-bold' : 'text-(--strip-soft)')}><bdi>{clockOf(x.at, lang, s.place!.tz)}</bdi></time>
          {lit && !got.turn.on && <span className="sr-only">{t('nextTag')}</span>}
          {lit && <span aria-hidden="true" className="absolute inset-x-0 bottom-1 mx-auto h-1 w-10 rounded-full bg-primary wide:-bottom-1.5 tall:wide:-bottom-2.5" />}
        </li>
      })}
    </ul>
  )
}

export function PlaceDialog({ s, set, t, onClose }: { s: Settings; set: SetSettings; t: T; onClose: () => void }) {
  const [cities, setCities] = useState<City[]>([])
  const [map, setMap] = useState<ZoneMap>()
  const [q, setQ] = useState('')
  const [fail, setFail] = useState(false)
  useEffect(() => { loadCities().then(setCities).catch(() => {}); loadZoneMap().then(setMap).catch(() => {}) }, [])
  const key = q.trim()
  const hits = useMemo(() => (key.length < 2 ? [] : findCities(cities, key)), [cities, key])
  const pick = ({ name, lat, lng, tz }: Place) => { const p = { name, lat, lng, tz }; set({ place: map ? { ...p, zone: placeZone(map, p), zoned: ZONE_YEAR } : p }); onClose() }
  const zoneOf = (c: City) => { const z = map && placeZone(map, c); return z ? z : '' }
  const here = () => {
    setFail(false)
    if (!navigator.geolocation) { setFail(true); return }
    // Two decimals, about a kilometre: enough for the times.
    navigator.geolocation.getCurrentPosition(({ coords: c }) => { pick({ name: t('here'), lat: Math.round(c.latitude * 100) / 100, lng: Math.round(c.longitude * 100) / 100, tz: deviceZone() }) }, () => setFail(true), { timeout: 15000, maximumAge: 36e5 })
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')} described={key.length < 2} className={cn('[&_label]:shrink-0', key.length > 1 && 'h-[min(100dvh-24px,40rem)]')}>
        <DialogHeader><DialogTitle>{t('place')}</DialogTitle>{key.length < 2 && <DialogDescription>{s.place && official(s.place, s.method, new Date()) ? t('timesZone', { z: zoneName(s.place.zone!), y: ZONE_YEAR }) : t('timesNote')}</DialogDescription>}</DialogHeader>
        <Button variant="outline" onClick={here}><LocateFixedIcon aria-hidden="true" />{t('useHere')}</Button>
        {fail && <Alert className="block">{t('locFail')}</Alert>}
        <Input id="city" className="shrink-0" type="search" autoComplete="off" placeholder={t('findCity')} aria-label={t('findCity')} value={q} onChange={(e) => setQ(e.target.value)} />
        {key.length > 1 ? hits.length || !cities.length ? <Tiles items={hits} minW={15} minH={innerWidth < 20 * rem() ? 4.4 : 3.4} gap={.3} reset={key} t={t} render={(c) => <Item key={`${c.name},${c.lat},${c.lng}`} asChild size="sm" className="min-w-0 flex-nowrap px-3 py-0"><button data-city onClick={() => pick(c)}><ItemContent className="min-w-0 gap-0"><ItemTitle className="line-clamp-1">{c.name}</ItemTitle><ItemDescription className="line-clamp-2 leading-tight">{[c.state, c.country, zoneOf(c)].filter(Boolean).join(', ')}</ItemDescription></ItemContent></button></Item>} /> : <Nothing icon={MapPinOffIcon} text={t('noCity')} /> : <>
        <Label htmlFor="method" className="flex-col items-start gap-1.5">{t('method')}
          <Dropdown id="method" value={s.method || 'auto'} onChange={(v) => set({ method: v === 'auto' ? '' : v })}
            items={[['auto', `${t('auto')}${s.place ? `: ${METHODS.find((m) => m.id === autoMethod(s.place!.tz))!.name}` : ''}`], ...METHODS.map((m): [string, string] => [m.id, m.name])]} />
        </Label>
        <Check id="hanafi" on={s.hanafi} set={(hanafi) => set({ hanafi })}>{t('hanafi')}</Check>
        </>}
      </DialogContent>
    </Dialog>
  )
}
