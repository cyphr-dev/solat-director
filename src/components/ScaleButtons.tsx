import { SCALE, type SetSettings } from '@/lib/settings'
import type { T } from '@/lib/i18n'

/** Always on screen, in the planner and during solat. */
export function ScaleButtons({ scale, set, t }: { scale: number; set: SetSettings; t: T }) {
  const by = (d: number) => set((s) => ({ scale: Math.round(Math.min(SCALE.max, Math.max(SCALE.min, s.scale + d)) * 10) / 10 }))
  return (
    <div className="scale" role="group" aria-label={t('textSize')} dir="ltr">
      <button disabled={scale <= SCALE.min} onClick={() => by(-SCALE.step)}><span aria-hidden="true">A−</span><span className="sr-only">{t('smaller')}</span></button>
      <span className="min-w-12 text-center tabular-nums" aria-live="polite">{Math.round(scale * 100)}%</span>
      <button disabled={scale >= SCALE.max} onClick={() => by(SCALE.step)}><span aria-hidden="true">A+</span><span className="sr-only">{t('bigger')}</span></button>
    </div>
  )
}
