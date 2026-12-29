import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

export function Choice<V extends string>({ label, value, items, onChange }: { label: string; value: V | ''; items: [V, string][]; onChange: (v: V) => void }) {
  return <ToggleGroup type="single" aria-label={label} value={value} onValueChange={(v) => v && onChange(v as V)}>{items.map(([v, text]) => <ToggleGroupItem key={v} value={v}>{text}</ToggleGroupItem>)}</ToggleGroup>
}
/** A few views of one page, side by side in one control. */
export function Segmented<V extends string>({ label, value, items, onChange, className }: { label: string; value: V; items: [V, string][]; onChange: (v: V) => void; className?: string }) {
  return (
    <ToggleGroup type="single" aria-label={label} value={value} onValueChange={(v) => v && onChange(v as V)} className={cn('flex-nowrap gap-1 rounded-2xl bg-foreground/8 p-1 wide:w-fit', className)}>
      {items.map(([v, text]) => <ToggleGroupItem key={v} data-part={v} value={v} className="flex-1 border-transparent bg-transparent px-4 whitespace-nowrap hover:border-transparent hover:bg-foreground/8 data-[state=on]:shadow-sm wide:px-6">{text}</ToggleGroupItem>)}
    </ToggleGroup>
  )
}
export const Check = ({ id, on, set, children }: { id: string; on: boolean; set: (v: boolean) => void; children: ReactNode }) => <Label htmlFor={id} className="min-h-11 justify-between gap-4 leading-tight"><span className="min-w-0">{children}</span><Switch id={id} checked={on} onCheckedChange={set} /></Label>
/** A group of settings. It may go on in the next column or on the next page, but no single setting is split. */
export const Panel = ({ title, children }: { title?: string; children: ReactNode }) => (
  <section className="mb-4 rounded-2xl border border-line bg-card box-decoration-clone px-5 py-4 [--chip:var(--g)] [&>*]:break-inside-avoid">
    {title && <h2 className="mb-2.5 break-after-avoid font-title text-2xl leading-tight font-bold">{title}</h2>}{children}
  </section>
)
export const H = ({ children }: { children: ReactNode }) => <h3 className="mt-3.5 mb-2 break-after-avoid font-bold">{children}</h3>
export const Note = ({ children }: { children: ReactNode }) => <p className="mt-2 text-sm leading-relaxed text-soft">{children}</p>
