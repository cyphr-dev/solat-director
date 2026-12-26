import { useEffect, useMemo, useState } from 'react'
import { LocateFixedIcon, MapPinIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import type { SetSettings, Settings } from '@/lib/settings'
import type { T } from '@/lib/i18n'
import { autoMethod, deviceZone, guessPlace, loadCities, METHODS, solatTimes, type City } from '@/lib/times'
import { cn } from '@/lib/utils'

const locale = (l: string) => { try { return Intl.getCanonicalLocales(l)[0] } catch { return 'en' } }
function span(ms: number, lang: string) {
  const m = Math.max(1, Math.ceil(ms / 60000)), part = (v: number, unit: string) => new Intl.NumberFormat(locale(lang), { style: 'unit', unit, unitDisplay: 'short' }).format(v)
  return [m >= 60 && part(Math.floor(m / 60), 'hour'), m % 60 > 0 && part(m % 60, 'minute')].filter(Boolean).join(' ')
}

/** Today's solat times on the home page, worked out on the device. */
export function SolatTimes({ s, set, t, lang, onNext }: { onNext: (id: string) => void; s: Settings; set: SetSettings; t: T; lang: string }) {
  const [now, setNow] = useState(() => new Date())
  const [open, setOpen] = useState(false)
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(id) }, [])
  useEffect(() => { if (!s.place) guessPlace().then((p) => p && set((o) => (o.place ? {} : { place: p }))).catch(() => {}) }, [s.place, set])
  const got = useMemo(() => (s.place ? solatTimes(s.place, s.method, s.hanafi, now) : null), [s.place, s.method, s.hanafi, now])
  const next = got?.next.id ?? ''
  useEffect(() => onNext(next), [next, onNext])
  const clock = (d: Date) => new Intl.DateTimeFormat(locale(lang), { hour: 'numeric', minute: '2-digit', timeZone: s.place!.tz }).format(d)
  return (
    <section aria-labelledby="times" className="border-t border-white/35 pt-5 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <h2 id="times" className="text-xl font-bold">{got ? t('nextIn', { s: t(got.next.id), d: span(+got.next.at - +now, lang) }) : t('solatTimes')}</h2>
        <Button id="place" variant="ghost" className="-me-3 px-3" aria-label={`${t('place')}: ${s.place?.name ?? ''}`} onClick={() => setOpen(true)}><MapPinIcon aria-hidden="true" />{s.place?.name ?? t('setPlace')}</Button>
      </div>
      {got && <ul aria-label={t('solatTimes')} className="mt-3 grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-6">
        {got.today.map((x) => {
          const next = x === got.next
          return <li key={x.id} aria-current={next ? 'time' : undefined} className={cn('rounded-md px-3 py-2', next && 'bg-white text-[#0a2c50]')}><span className="block text-sm">{t(x.id)}</span><time dateTime={x.at.toISOString()} className={cn('block text-xl whitespace-nowrap tabular-nums', next && 'font-bold')}><bdi>{clock(x.at)}</bdi></time></li>
        })}
      </ul>}
      {open && <PlaceDialog s={s} set={set} t={t} onClose={() => setOpen(false)} />}
    </section>
  )
}

const plain = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
function PlaceDialog({ s, set, t, onClose }: { s: Settings; set: SetSettings; t: T; onClose: () => void }) {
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
      <DialogContent closeLabel={t('close')}>
        <DialogTitle>{t('place')}</DialogTitle>
        <Button variant="secondary" className="self-start" onClick={here}><LocateFixedIcon aria-hidden="true" />{t('useHere')}</Button>
        {fail && <p role="alert" className="font-bold">{t('locFail')}</p>}
        <Input id="city" type="search" autoComplete="off" placeholder={t('findCity')} aria-label={t('findCity')} value={q} onChange={(e) => setQ(e.target.value)} />
        {key.length > 1 && cities.length > 0 && <ul className="max-h-[34vh] shrink-0 overflow-auto border-t border-white/20">
          {hits.map((c) => <li key={c.join()}><button data-city onClick={() => { set({ place: { name: c[0], lat: c[3], lng: c[4], tz: c[5] } }); onClose() }} className="block min-h-12 w-full cursor-pointer border-b border-white/10 px-2 py-1.5 text-start outline-none hover:bg-white/10 focus-visible:bg-white/20">{c[0]}<span className="block text-sm text-white/75">{[c[1], c[2]].filter(Boolean).join(', ')}</span></button></li>)}
          {!hits.length && <li className="py-3" role="status">{t('noCity')}</li>}
        </ul>}
        <Label htmlFor="method" className="flex-col items-start gap-1.5">{t('method')}
          <NativeSelect id="method" value={s.method} onChange={(e) => set({ method: e.target.value })}>
            <option value="">{t('auto')}{s.place ? `: ${METHODS.find((m) => m.id === autoMethod(s.place!.tz))!.name}` : ''}</option>
            {METHODS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </NativeSelect>
        </Label>
        <Label htmlFor="hanafi" className="min-h-11"><Checkbox id="hanafi" checked={s.hanafi} onCheckedChange={(v) => set({ hanafi: v === true })} />{t('hanafi')}</Label>
        <p className="text-sm leading-relaxed">{t('timesNote')}</p>
      </DialogContent>
    </Dialog>
  )
}
