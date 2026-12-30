import { useState } from 'react'
import { MenuIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Leave } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { About, BuiltBy } from '@/components/About'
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
  const row = (id: 'lang' | 'place' | 'settings' | 'about', name: string, now?: string) => (
    <Button id={id} variant="ghost" className="w-full justify-between gap-4 px-3 text-start font-normal" onClick={() => { afterClose(() => setShow(id)); setOpen(false) }}><span>{name}</span>{now && <bdi className="min-w-0 truncate text-sm text-muted-foreground">{now}</bdi>}</Button>
  )
  return <>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button id="appMenu" variant="outline" size="icon-lg" className="text-foreground dark:bg-background/60" aria-label={t('menu')} title={t('menu')}><MenuIcon className="size-6" /></Button></PopoverTrigger>
      <PopoverContent align="end" aria-label={t('menu')} className="max-h-(--radix-popover-content-available-height) w-[min(22rem,calc(100vw-24px))] overflow-auto p-2">
        <div className="flex min-h-11 flex-wrap items-center justify-between ps-3">{t('textSize')}<ScaleButtons scale={s.scale} set={set} t={t} /></div>
        {row('lang', t('language'), ownName(s.lang, LANGUAGES.find((l) => l.code === s.lang)!.name))}
        {row('place', t('place'), s.place?.name)}
        {row('settings', t('settings'))}
        {row('about', t('behind'))}
        {install && <Button id="install" variant="ghost" className="w-full justify-start px-3 font-normal" onClick={install}>{t('install')}</Button>}
        <Separator className="my-1" /><p className="px-3 py-1.5 text-sm"><BuiltBy t={t} /></p>
      </PopoverContent>
    </Popover>
    <Leave>{show === 'lang' && <LanguageDialog value={s.lang} onChange={(lang) => { set({ lang }); close() }} t={t} onClose={close} />}</Leave>
    <Leave>{show === 'place' && <PlaceDialog s={s} set={set} t={t} onClose={close} />}</Leave>
    <Leave>{show === 'settings' && <SettingsDialog s={s} set={set} t={t} onClose={close} />}</Leave>
    <Leave>{show === 'about' && <About t={t} onClose={close} />}</Leave>
  </>
}
