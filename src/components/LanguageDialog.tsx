import { useMemo, useState } from 'react'
import { CheckIcon, SearchXIcon } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item'
import { Nothing } from '@/components/Nothing'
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
          <DialogTitle className="min-h-7 pe-10 short:min-h-0 short:max-w-1/2 short:shrink-0 short:pe-2">{t('language')}</DialogTitle>
          <Input id="findLang" type="search" autoComplete="off" placeholder={t('language')} aria-label={t('language')} value={q} onChange={(e) => setQ(e.target.value)} />
        </DialogHeader>
        {!MENUS[value] && <DialogDescription>{t('enOnly')}</DialogDescription>}
        {hits.length ? <Tiles items={hits} minW={13} minH={3.5} gap={.4} at={hits.findIndex((l) => l.code === value)} reset={key} t={t} render={(l) => (
          <Item key={l.code} asChild size="sm" className={cn('min-w-0 flex-nowrap px-3 py-0', l.code === value && 'bg-accent text-accent-foreground')}><button data-lang={l.code} aria-pressed={l.code === value} onClick={() => onChange(l.code)}>
            <ItemMedia className="translate-y-0! self-center!"><CheckIcon aria-hidden="true" className={cn('size-5', l.code !== value && 'invisible')} /></ItemMedia>
            <ItemContent className="min-w-0 gap-0"><ItemTitle><bdi className="line-clamp-1">{l.own}</bdi></ItemTitle>{l.own !== l.name && <ItemDescription className="line-clamp-1">{l.name}</ItemDescription>}</ItemContent>
          </button></Item>)} /> : <Nothing icon={SearchXIcon} text={t('noLang')} />}
      </DialogContent>
    </Dialog>
  )
}
