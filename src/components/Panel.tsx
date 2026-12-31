import { useState, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Card, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useBackCloses } from '@/lib/back'
import { cn } from '@/lib/utils'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

export function Choice<V extends string>({ label, value, items, onChange }: { label: string; value: V | ''; items: [V, string][]; onChange: (v: V) => void }) {
  return <ToggleGroup type="single" variant="outline" spacing={2} aria-label={label} value={value} onValueChange={(v) => v && onChange(v as V)} className="flex-wrap">{items.map(([v, text]) => <ToggleGroupItem key={v} value={v}>{text}</ToggleGroupItem>)}</ToggleGroup>
}
/** The same as a list that opens, where there is no room for the options side by side. */
export function Dropdown<V extends string>({ id, label, value, items, onChange }: { id: string; /** when no Label points to it */ label?: string; value: V; items: [V, string][]; onChange: (v: V) => void }) {
  const [open, setOpen] = useState(false)
  useBackCloses(open, () => setOpen(false))
  return (
    <Select open={open} onOpenChange={setOpen} value={value} onValueChange={(v) => onChange(v as V)} dir={document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'}>
      <SelectTrigger id={id} aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>{items.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}</SelectContent>
    </Select>
  )
}
/** The picture before the name of something in a menu. It grows with the text. */
export const Mark = ({ of: I, className }: { of: LucideIcon; className?: string }) => <I aria-hidden="true" className={cn('size-[1.25em] shrink-0', className)} />
export const Check = ({ id, on, set, icon, children }: { id: string; icon?: LucideIcon; on: boolean; set: (v: boolean) => void; children: ReactNode }) => <Label htmlFor={id} className="min-h-11 justify-between gap-4 font-normal">{icon && <Mark of={icon} />}<span className={cn('min-w-0', icon && 'flex-1')}>{children}</span><Switch id={id} checked={on} onCheckedChange={set} /></Label>
/** A group of settings. It may go on in the next column or on the next page, but no single setting is split. */
export const Panel = ({ title, children }: { title?: string; children: ReactNode }) => (
  <Card className="mb-4 block box-decoration-clone px-5 py-4 short:px-3 short:py-2 [&>*]:break-inside-avoid">
    {title && <CardTitle className="mb-2.5 break-after-avoid font-title text-2xl leading-tight"><h2>{title}</h2></CardTitle>}{children}
  </Card>
)
export const H = ({ children }: { children: ReactNode }) => <h3 className="mt-3.5 mb-2 break-after-avoid font-bold">{children}</h3>
export const Note = ({ children }: { children: ReactNode }) => <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</p>
