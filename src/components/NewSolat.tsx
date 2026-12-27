import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { MAX_RAKAAT } from '@/lib/solat'
import type { T } from '@/lib/i18n'

/** Names a solat before it is saved. One made from scratch also gets its number of rakaat here. */
export function NewSolat({ title, rakaat, onSave, onClose, t }: { title: string; rakaat: boolean; onSave: (name: string, r: number) => void; onClose: () => void; t: T }) {
  const [name, setName] = useState(''), [r, setR] = useState(2)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')} className="max-w-[480px]">
        <DialogTitle>{title}</DialogTitle>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSave(name.trim(), r) }}>
          <Label htmlFor="newName" className="flex-col items-start gap-1">{t('name')}<Input id="newName" dir="auto" autoComplete="off" maxLength={40} placeholder={t('nameEg')} value={name} onChange={(e) => setName(e.target.value)} /></Label>
          {rakaat && <div><div className="mb-1">{t('rakaat')}</div>
            <ToggleGroup type="single" aria-label={t('rakaat')} value={String(r)} onValueChange={(v) => v && setR(+v)}>{Array.from({ length: MAX_RAKAAT }, (_, i) => <ToggleGroupItem key={i} value={String(i + 1)}>{i + 1}</ToggleGroupItem>)}</ToggleGroup></div>}
          <Button id="saveNew" type="submit" className="min-h-12 justify-self-start" disabled={!name.trim()}>{t('save')}</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
