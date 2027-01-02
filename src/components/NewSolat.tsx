import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Choice } from '@/components/Panel'
import { SeriesFields, Total, type Shape } from '@/components/SeriesFields'
import { cn } from '@/lib/utils'
import { newPlan, newSeries } from '@/lib/settings'
import { MAX_RAKAAT, type Plan } from '@/lib/solat'
import type { T } from '@/lib/i18n'

/** Names a solat before it is saved. One made from scratch also gets its number of rakaat here, and a series the number of solat. */
export function NewSolat({ title, kind, onSave, onClose, t }: { title: string; kind: 'name' | 'one' | 'row'; onSave: (plan: Omit<Plan, 'id'>) => void; onClose: () => void; t: T }) {
  const [name, setName] = useState(kind === 'row' ? t('terawih') : ''), [r, setR] = useState(2), [row, setRow] = useState<Shape>({ n: 4, r: 2, witir: '' })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')} className="max-w-lg">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <form className="grid gap-4 max-wide:gap-2 max-wide:max-tall:gap-1 short:gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSave(kind === 'row' ? newSeries(name.trim(), row) : newPlan(name.trim(), r)) }}>
          <Label htmlFor="newName" className="flex-col items-start gap-1 short:wide:flex-row short:wide:items-center short:wide:gap-3">{t('name')}<Input id="newName" dir="auto" autoComplete="off" maxLength={40} placeholder={t('nameEg')} value={name} onChange={(e) => setName(e.target.value)} /></Label>
          {kind === 'one' && <div><div className="mb-1">{t('rakaat')}</div>
            <Choice label={t('rakaat')} value={String(r)} items={Array.from({ length: MAX_RAKAAT }, (_, i) => [String(i + 1), String(i + 1)])} onChange={(v) => setR(+v)} /></div>}
          {kind === 'row' && <SeriesFields x={row} set={(x) => setRow((o) => ({ ...o, ...x }))} t={t} />}
          <DialogFooter className={cn('max-wide:flex-col', kind === 'row' && 'max-wide:max-tall:flex-row max-wide:max-tall:items-center')}>{kind === 'row' && <Total x={row} t={t} />}<Button id="saveNew" type="submit" className="min-h-11" disabled={!name.trim()}>{t('save')}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
