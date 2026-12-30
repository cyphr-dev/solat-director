import { Button } from '@/components/ui/button'
import { ButtonGroup, ButtonGroupText } from '@/components/ui/button-group'
import { SCALE, type SetSettings } from '@/lib/settings'
import type { T } from '@/lib/i18n'

/** Always on screen, in the planner and during solat. */
export function ScaleButtons({ scale, set, t }: { scale: number; set: SetSettings; t: T }) {
  const by = (d: number) => set((s) => ({ scale: Math.round(Math.min(SCALE.max, Math.max(SCALE.min, s.scale + d)) * 10) / 10 }))
  return (
    <ButtonGroup className="scale" aria-label={t('textSize')} dir="ltr">
      <Button variant="outline" size="icon" disabled={scale <= SCALE.min} onClick={() => by(-SCALE.step)}><span aria-hidden="true">A−</span><span className="sr-only">{t('smaller')}</span></Button>
      <ButtonGroupText className="min-w-18 flex-1 justify-center bg-transparent px-2 tabular-nums"><span aria-live="polite">{Math.round(scale * 100)}%</span></ButtonGroupText>
      <Button variant="outline" size="icon" disabled={scale >= SCALE.max} onClick={() => by(SCALE.step)}><span aria-hidden="true">A+</span><span className="sr-only">{t('bigger')}</span></Button>
    </ButtonGroup>
  )
}
