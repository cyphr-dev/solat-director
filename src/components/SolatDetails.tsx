import { useState } from 'react'
import { Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Check, Choice } from '@/components/Panel'
import { SeriesFields, Total } from '@/components/SeriesFields'
import { MAX_RAKAAT, partsOf, type Plan } from '@/lib/solat'
import type { T } from '@/lib/i18n'

/** The name of a saved solat, and for one made from scratch its rakaat. Changes are saved as they are made. */
export function SolatDetails({ plan, edit, onRemove, onClose, t }: { plan: Plan; edit: (x: Partial<Plan>) => void; onRemove: () => void; onClose: () => void; t: T }) {
  const [name, setName] = useState(plan.name), own = plan.solat === null, x = plan.series
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')} described className="max-w-lg max-wide:gap-2 short:gap-1.5">
        <DialogHeader className="short:gap-0.5"><DialogTitle>{t('edit')}</DialogTitle><DialogDescription className={x ? 'max-wide:sr-only short:sr-only' : 'short:sr-only'}>{t('autoSave')}</DialogDescription></DialogHeader>
        {/* an empty name is never saved */}
        <Label htmlFor="name" className="w-full flex-col items-start gap-1 short:wide:flex-row short:wide:items-center short:wide:gap-3">{t('name')}<Input id="name" dir="auto" autoComplete="off" maxLength={40} value={name} onChange={(e) => { setName(e.target.value); if (e.target.value.trim()) edit({ name: e.target.value.trim() }) }} onBlur={() => setName(plan.name)} /></Label>
        {x && <SeriesFields x={x} set={(y) => edit({ series: { ...x, ...y } })} t={t} />}
        {own && !x && <div className="short:flex short:items-center short:gap-3"><div className="mb-1 short:mb-0">{t('rakaat')}</div><Choice label={t('rakaat')} value={String(plan.r)} items={Array.from({ length: MAX_RAKAAT }, (_, i) => [String(i + 1), String(i + 1)])} onChange={(v) => edit({ r: +v })} /></div>}
        {own && partsOf(plan).some((y) => y.r > 2) && <Check id="awal" on={plan.awal} set={(awal) => edit({ awal })}>{t('p_awal')} ({t('rakaatN', { n: 2 })})</Check>}
        <DialogFooter className="max-wide:flex-col">{x && <Total x={x} t={t} />}
          <Button id="removePreset" variant="outline" className="shrink" onClick={onRemove}><Trash2Icon aria-hidden="true" /><span className="wrap-anywhere">{t('remove', { s: plan.name })}</span></Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
