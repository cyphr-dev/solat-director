import { useRef, useState, type ReactNode } from 'react'
import { ArrowLeftIcon, Undo2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dropdown } from '@/components/Panel'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AppMenu } from '@/components/AppMenu'
import { Skyline } from '@/components/Hall'
import type { Past } from '@/components/Pages'
import type { SetSettings, Settings } from '@/lib/settings'
import { useComesIn } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { Key, T } from '@/lib/i18n'

/** Which part of a screen is open. The page buttons go on from one part to the next. */
export function useParts<K extends Key>(ids: readonly K[], start: K, t: T) {
  const [{ id, last }, open] = useState({ id: start, last: false }), i = Math.max(0, ids.indexOf(id))
  const past: Past = { ...(i > 0 && { [-1]: { name: t(ids[i - 1]), go: () => open({ id: ids[i - 1], last: true }) } }), ...(i < ids.length - 1 && { 1: { name: t(ids[i + 1]), go: () => open({ id: ids[i + 1], last: false }) } }) }
  return { part: ids[i], last, past, open: (id: K) => open({ id, last: false }) }
}

/** A page of the app that fills the display: its name under the sky, its parts, and room for one of them. */
export function Screen<K extends string>({ title, note, parts, part, onPart, onBack, s, set, t, undo, tools, bar, children }: {
  title: string; note?: string; parts: [K, string][]; part: K; onPart: (k: K) => void; onBack: () => void
  s: Settings; set: SetSettings; t: T; undo?: { run: () => void } | null; /** beside or under the names of the parts */ tools?: ReactNode; /** what can be done with the whole page, along its bottom edge */ bar?: ReactNode; children: ReactNode
}) {
  const room = useRef<HTMLDivElement>(null); useComesIn(room, parts.findIndex(([k]) => k === part))
  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-(--w0)">
      <header data-row className="on-dark relative isolate shrink-0 overflow-hidden text-white">
        <Skyline slim />
        <div className="@container on-sky mx-auto flex w-full max-w-[calc(1240px+8vw)] items-center gap-2 px-[max(10px,4vw)] py-1.5 tall:pt-3 tall:pb-[calc(.75rem+clamp(16px,2.5vw,26px))]">
          <Button id="back" variant="ghost" size="icon-lg" className="hover:bg-white/15 hover:text-white dark:hover:bg-white/15" aria-label={t('back')} title={t('back')} onClick={onBack}><ArrowLeftIcon className="size-6 rtl:rotate-180" /></Button>
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
            <h1 tabIndex={-1} dir="auto" className={cn('font-title leading-tight font-bold wrap-anywhere', title.length > 24 ? 'line-clamp-3 text-base wide:line-clamp-2 wide:text-2xl' : cn('line-clamp-2 text-2xl wide:text-4xl', title.length > 10 && 'max-wide:max-tall:text-lg'))}>{title}</h1>
            {note && <span className="max-wide:text-sm max-wide:max-tall:hidden">{note}</span>}
          </div>
          {/* beside the menu, where it covers nothing and moves nothing */}
          {undo && <Button id="undo" autoFocus variant="secondary" className="me-1 min-h-[clamp(44px,2.75rem,56px)] shadow-lg animate-in fade-in-0 zoom-in-95 duration-200" onClick={undo.run}><Undo2Icon aria-hidden="true" className="rtl:-scale-x-100" /><span className="short:max-wide:sr-only @max-xs:sr-only">{t('undo')}</span></Button>}
          <AppMenu s={s} set={set} t={t} />
        </div>
      </header>
      {/* `manual`: with a D-pad, a part opens on OK, not as the arrows pass over its name */}
      <Tabs value={part} onValueChange={(v) => onPart(v as K)} activationMode="manual" dir={document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'} className="mx-auto min-h-0 w-full max-w-[calc(1240px+8vw)] flex-1 gap-3 px-[max(12px,4vw)] py-3 tall:gap-5 tall:pt-5">
        <div className="flex shrink-0 flex-col gap-3 tall:gap-5 short:wide:flex-row short:wide:items-center short:wide:justify-center">
        <div data-row>
          <TabsList aria-label={title} className={cn('flex w-full wide:mx-auto wide:w-fit', parts.length > 2 && 'max-wide:hidden')}>{parts.map(([k, name]) => <TabsTrigger key={k} data-part={k} value={k} className="wide:px-6">{name}</TabsTrigger>)}</TabsList>
          {parts.length > 2 && <div className="wide:hidden"><Dropdown id="part" label={title} value={part} items={parts} onChange={onPart} /></div>}
        </div>
        {tools}
        </div>
        <TabsContent ref={room} value={part} className="flex min-h-0 flex-col gap-3 tall:gap-5">{children}</TabsContent>
      </Tabs>
      {bar && <div data-row className="shrink-0 border-t bg-(--g)"><div className="mx-auto flex w-full max-w-[calc(1240px+8vw)] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-[max(12px,4vw)] py-2 tall:py-3">{bar}</div></div>}
    </main>
  )
}
