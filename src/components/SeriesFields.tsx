import { MinusIcon, PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ButtonGroup, ButtonGroupText } from '@/components/ui/button-group'
import { Choice } from '@/components/Panel'
import { MAX_RAKAAT, MAX_SETS, WITIR, type Series } from '@/lib/solat'
import type { T } from '@/lib/i18n'

export type Shape = Pick<Series, 'n' | 'r' | 'witir'>
/** How many solat in a row, the rakaat in each, and the Witir after them. */
export function SeriesFields({ x, set, t }: { x: Shape; set: (x: Partial<Shape>) => void; t: T }) {
  const line = 'flex flex-wrap items-center justify-between gap-x-3 gap-y-1 max-wide:max-tall:[&_[data-slot=toggle-group]]:gap-1 max-wide:max-tall:[&_[data-slot=toggle-group-item]]:px-2'
  const step = (d: 1 | -1) => <Button type="button" id={d < 0 ? 'fewer' : 'more'} variant="outline" size="icon" aria-label={t(d < 0 ? 'fewer' : 'more')} disabled={d < 0 ? x.n <= 2 : x.n >= MAX_SETS} onClick={() => set({ n: x.n + d })}>{d < 0 ? <MinusIcon aria-hidden="true" /> : <PlusIcon aria-hidden="true" />}</Button>
  return <>
    <div className={line}><div>{t('howMany')}</div><ButtonGroup aria-label={t('howMany')} dir="ltr">{step(-1)}<ButtonGroupText asChild className="min-w-14 justify-center bg-transparent text-lg tabular-nums"><output>{x.n}</output></ButtonGroupText>{step(1)}</ButtonGroup></div>
    <div className={line}><div>{t('rEach')}</div><Choice label={t('rEach')} value={String(x.r)} items={Array.from({ length: MAX_RAKAAT }, (_, i) => [String(i + 1), String(i + 1)])} onChange={(v) => set({ r: +v })} /></div>
    <div className={line}><div>{t('endWitir')}</div><Choice label={t('endWitir')} value={x.witir || 'none'} items={WITIR.map((k): [string, string] => [k || 'none', k ? k.replace('+', ' + ') : t('noWitir')])} onChange={(v) => set({ witir: v === 'none' ? '' : (v as Shape['witir']) })} /></div>
  </>
}
export const Total = ({ x, t }: { x: Shape; t: T }) => <p role="status" className="me-auto self-center text-muted-foreground">{t('total', { n: x.n * x.r + (x.witir ? x.witir.split('+').reduce((a, b) => a + +b, 0) : 0) })}</p>
