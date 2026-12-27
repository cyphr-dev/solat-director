import { useMemo, useState } from 'react'
import { CheckIcon, ChevronsUpDownIcon, GlobeIcon } from 'lucide-react'
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { LANGUAGES } from '@/lib/solat'
import { MENUS, ownName, type T } from '@/lib/i18n'

export function LanguagePicker({ value, onChange, t, plain }: { value: string; onChange: (code: string) => void; t: T; plain?: boolean }) {
  const [open, setOpen] = useState(false)
  const list = useMemo(() => LANGUAGES.map((l) => ({ ...l, own: ownName(l.code, l.name) })).sort((a, b) => +!!MENUS[b.code] - +!!MENUS[a.code] || a.name.localeCompare(b.name)), [])
  const cur = list.find((l) => l.code === value)!
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button id="lang" variant={plain ? 'ghost' : 'secondary'} role="combobox" aria-expanded={open} aria-label={`${t('language')}: ${cur.own}`} className={plain ? 'px-2.5' : 'w-full max-w-80 justify-between'}>{plain && <GlobeIcon aria-hidden="true" />}<bdi>{cur.own}</bdi>{!plain && <ChevronsUpDownIcon />}</Button></PopoverTrigger>
      <PopoverContent aria-label={t('language')}>
        <Command>
          <CommandInput placeholder={t('language')} />
          <CommandList>
            <CommandEmpty>—</CommandEmpty>
            {list.map((l) => <CommandItem key={l.code} value={`${l.name} ${l.own} ${l.code}`} onSelect={() => { onChange(l.code); setOpen(false) }}>
              <CheckIcon className={l.code === value ? 'size-5 shrink-0' : 'invisible size-5 shrink-0'} /><span><bdi>{l.own}</bdi>{l.own !== l.name && <span className="block text-sm text-soft">{l.name}</span>}</span>
            </CommandItem>)}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
