import { useMemo, useState } from 'react'
import { CheckIcon } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tiles } from '@/components/Pages'
import { LANGUAGES } from '@/lib/solat'
import { cn } from '@/lib/utils'
import { MENUS, ownName, type T } from '@/lib/i18n'

export function LanguageDialog({ value, onChange, onClose, t }: { value: string; onChange: (code: string) => void; onClose: () => void; t: T }) {
  const [q, setQ] = useState('')
  const all = useMemo(() => LANGUAGES.map((l) => ({ ...l, own: ownName(l.code, l.name) })).sort((a, b) => +!!MENUS[b.code] - +!!MENUS[a.code] || a.name.localeCompare(b.name)), [])
  const key = q.trim().toLowerCase(), hits = all.filter((l) => `${l.name} ${l.own} ${l.code}`.toLowerCase().includes(key))
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')} described={!MENUS[value]} className="h-[min(100dvh-24px,44rem)]">
        <DialogHeader className="gap-3 pe-0 short:flex-row short:items-center short:pe-12">
          <DialogTitle className="min-h-7 pe-10 short:min-h-0 short:max-w-1/2 short:pe-2">{t('language')}</DialogTitle>
          <Input id="findLang" type="search" autoComplete="off" placeholder={t('language')} aria-label={t('language')} value={q} onChange={(e) => setQ(e.target.value)} />
        </DialogHeader>
        {!MENUS[value] && <DialogDescription>{t('enOnly')}</DialogDescription>}
        {hits.length ? <Tiles items={hits} minW={13} minH={3.5} gap={.4} at={hits.findIndex((l) => l.code === value)} reset={key} t={t} render={(l) => (
          <button key={l.code} data-lang={l.code} aria-pressed={l.code === value} onClick={() => onChange(l.code)} className={cn('flex min-w-0 cursor-pointer items-center gap-3 rounded-xl px-3 text-start leading-tight outline-none hover:bg-foreground/10 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset', l.code === value && 'bg-foreground/10 font-bold')}>
            <CheckIcon aria-hidden="true" className={cn('size-5 shrink-0', l.code !== value && 'invisible')} /><span className="min-w-0"><bdi className="line-clamp-1">{l.own}</bdi>{l.own !== l.name && <span className="line-clamp-1 text-sm font-normal text-soft">{l.name}</span>}</span>
          </button>)} /> : <p className="flex-1">—</p>}
      </DialogContent>
    </Dialog>
  )
}
