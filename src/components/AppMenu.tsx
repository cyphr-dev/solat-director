import { useState } from 'react'
import { ALargeSmallIcon, DownloadIcon, InfoIcon, LanguagesIcon, MapPinIcon, MenuIcon, SettingsIcon, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Leave } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { About, BuiltBy } from '@/components/About'
import { Mark } from '@/components/Panel'
import { LanguageDialog } from '@/components/LanguageDialog'
import { ScaleButtons } from '@/components/ScaleButtons'
import { SettingsDialog } from '@/components/SettingsDialog'
import { PlaceDialog } from '@/components/SolatTimes'
import { afterClose, useBackCloses } from '@/lib/back'
import { useInstall } from '@/lib/install'
import { LANGUAGES } from '@/lib/solat'
import type { SetSettings, Settings } from '@/lib/settings'
import { ownName, type T } from '@/lib/i18n'

/** Everything that isn't about the solat at hand, behind one button at the top of every page. */
export function AppMenu({ s, set, t }: { s: Settings; set: SetSettings; t: T }) {
  const [open, setOpen] = useState(false), [show, setShow] = useState<'lang' | 'place' | 'settings' | 'about' | null>(null), install = useInstall()
  const close = () => setShow(null)
  useBackCloses(open, () => setOpen(false))
  const row = (id: 'lang' | 'place' | 'settings' | 'about', icon: LucideIcon, name: string, now?: string) => (
    <Button id={id} variant="ghost" className="w-full justify-start gap-2.5 px-2.5 has-[>svg]:px-2.5 text-start font-normal" onClick={() => { afterClose(() => setShow(id)); setOpen(false) }}><Mark of={icon} /><span className="me-auto">{name}</span>{now && <bdi className="line-clamp-2 min-w-0 text-end text-sm leading-tight text-muted-foreground">{now}</bdi>}</Button>
  )
  return <>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button id="appMenu" variant="outline" size="icon-lg" className="text-foreground dark:bg-background/60" aria-label={t('menu')} title={t('menu')}><MenuIcon className="size-6" /></Button></PopoverTrigger>
      <PopoverContent align="end" aria-label={t('menu')} className="max-h-(--radix-popover-content-available-height) w-[min(22rem,calc(100vw-24px))] overflow-auto p-2 short:p-1.5">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-1 ps-2.5"><span className="flex items-center gap-2.5"><Mark of={ALargeSmallIcon} />{t('textSize')}</span><ScaleButtons scale={s.scale} set={set} t={t} /></div>
        {row('lang', LanguagesIcon, t('language'), ownName(s.lang, LANGUAGES.find((l) => l.code === s.lang)!.name))}
        {row('place', MapPinIcon, t('place'), s.place ? [s.place.name, s.place.zone].filter(Boolean).join(' · ') : undefined)}
        {row('settings', SettingsIcon, t('settings'))}
        {row('about', InfoIcon, t('behind'))}
        {install && <Button id="install" variant="ghost" className="w-full justify-start gap-2.5 px-2.5 has-[>svg]:px-2.5 font-normal" onClick={install}><Mark of={DownloadIcon} />{t('install')}</Button>}
        <Separator className="my-1" /><p className="px-2.5 py-1.5 short:py-1 text-sm"><BuiltBy t={t} /></p>
      </PopoverContent>
    </Popover>
    <Leave>{show === 'lang' && <LanguageDialog value={s.lang} onChange={(lang) => { set({ lang }); close() }} t={t} onClose={close} />}</Leave>
    <Leave>{show === 'place' && <PlaceDialog s={s} set={set} t={t} onClose={close} />}</Leave>
    <Leave>{show === 'settings' && <SettingsDialog s={s} set={set} t={t} onClose={close} />}</Leave>
    <Leave>{show === 'about' && <About t={t} onClose={close} />}</Leave>
  </>
}
