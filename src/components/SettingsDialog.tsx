import { useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogPlace, Leave } from '@/components/ui/dialog'
import { Slider } from '@/components/ui/slider'
import { CameraTest } from '@/components/CameraTest'
import { Flow, rem } from '@/components/Pages'
import { Check, Choice, Dropdown, H, Note, Panel } from '@/components/Panel'
import { looks, type SetSettings, type Settings } from '@/lib/settings'
import type { T } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const resized = (f: () => void) => { const later = () => requestAnimationFrame(f); addEventListener('resize', later); return () => removeEventListener('resize', later) }
/** Everything side by side on one page, where a display lying on its side has room for it: at ease first, then closer together. Otherwise null, and it goes on pages. */
function useOnePage(more: string, turned: boolean) {
  const now = `${useSyncExternalStore(resized, () => `${innerWidth} ${innerHeight} ${rem()}`)} ${turned} ${more}`, box = useRef<HTMLDivElement>(null)
  const [w, h] = turned ? [innerHeight, innerWidth] : [innerWidth, innerHeight], cols = w > h ? Math.min(3, Math.floor((w - 72) / (18 * rem()))) : 1
  const [tried, setTried] = useState({ now, n: 0 }), n = cols < 2 ? 2 : tried.now === now ? tried.n : 0
  useLayoutEffect(() => {
    const fit = () => { const e = box.current; if (e && n < 2 && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) setTried({ now, n: n + 1 }) }
    let on = true; fit(); document.fonts.ready.then(() => on && fit())
    return () => { on = false }
  }, [now, n])
  return { box, one: n < 2 ? { cols, close: n === 1 } : null }
}

/** The settings that every solat shares. */
export function SettingsDialog({ s, set, t, onClose, onTest }: { s: Settings; set: SetSettings; t: T; onClose: () => void; /** the camera is in use here */ onTest?: (on: boolean) => void }) {
  const [testing, setTesting] = useState(false), { turned } = useContext(DialogPlace), { box, one } = useOnePage(s.lang, turned)
  useEffect(() => { onTest?.(testing); return () => onTest?.(false) }, [testing, onTest])
  const turns: [`${Settings['rot']}`, string][] = [['0', t('normal')], ['90', t('turnedR')], ['270', t('turnedL')]], turn = (v: string) => set({ rot: +v as Settings['rot'] })
  // On a turned screen the slider would follow the pointer along the wrong side.
  const slide = (e: PointerEvent<HTMLElement>) => {
    const line = (e.target as Element).closest('[data-slot=slider]')
    if (!turned || !line || !s.timed) return
    e.stopPropagation()
    if (!e.buttons) return
    if (e.type === 'pointerdown') (e.target as Element).setPointerCapture(e.pointerId)
    const r = line.getBoundingClientRect(), at = Math.max(0, Math.min(1, s.rot === 90 ? (e.clientY - r.top) / r.height : (r.bottom - e.clientY) / r.height))
    set({ pace: 15 + 5 * Math.round((document.documentElement.dir === 'rtl' ? 1 - at : at) * 19) })
  }
  const words = (
    <Panel title={t('looks')}>
      <Check id="meaning" on={s.meaning} set={(meaning) => set({ meaning })}>{t('meaning')}</Check>
      <Check id="translit" on={s.translit} set={(translit) => set({ translit })}>{t('translit')}</Check>
      <H>{t('colours')}</H>
      <Choice label={t('colours')} value={s.look} items={looks(t)} onChange={(look) => set({ look })} />
      <Check id="contrast" on={s.contrast} set={(contrast) => set({ contrast })}>{t('contrast')}</Check>
      {/* one block, so that the note stays with what it explains */}
      <div data-group="screen" className="short:[&_h3]:mt-0 short:[&_h3]:mb-1 short:[&_p]:mt-1 short:[&_p]:leading-snug">
        <H>{t('screen')}</H>
        <div className={cn(!turned && 'max-tall:hidden')}><Choice label={t('screen')} value={String(s.rot) as `${Settings['rot']}`} items={turns} onChange={turn} /></div>
        {/* a list takes less height, which keeps the note on the same page on a low display */}
        {!turned && <div className="tall:hidden"><Dropdown id="turned" label={t('screen')} value={String(s.rot) as `${Settings['rot']}`} items={turns} onChange={turn} /></div>}
        <Note>{t('screenNote')}</Note>
      </div>
    </Panel>
  )
  const moves = (
    <Panel title={t('moves')}>
      <Check id="camera" on={s.camera} set={(camera) => set({ camera })}>{t('useCam')}</Check>
      <Button id="testCam" variant="outline" className="my-1" onClick={() => setTesting(true)}>{t('testCam')}</Button>
      <Check id="timed" on={s.timed} set={(timed) => set({ timed })}>{t('timed')}</Check>
      {(s.timed || one) && <div className={cn(!s.timed && 'opacity-50')} onPointerDownCapture={slide} onPointerMoveCapture={slide}><p>{t('pace', { n: s.pace })}</p><Slider disabled={!s.timed} aria-label={t('pace', { n: s.pace })} min={15} max={110} step={5} value={[s.pace]} onValueChange={([pace]) => set({ pace })} /></div>}
      <ul className="mt-3 text-[.95rem]">
        {[[t('next'), `${t('click')}, →, Space, Page Down`], [t('back'), `${t('rightClick')}, ←, Page Up`], [t('menu'), '↑, ↓'], [t('end'), 'Esc']].map(([a, b]) => <li key={a} className="flex justify-between gap-4 border-t border-border py-2"><span>{a}</span><span className="text-end">{b}</span></li>)}
      </ul>
      <div><Note>{t('keysNote')}</Note><Note>{t('touchNote')}</Note></div>
    </Panel>
  )
  const access = (
    <Panel title={t('access')}>
      <Check id="bigButtons" on={s.bigButtons} set={(bigButtons) => set({ bigButtons })}>{t('bigButtons')}</Check>
      <Check id="dwell" on={s.dwell} set={(dwell) => set({ dwell })}>{t('dwell')}</Check>
      <Note>{t('accessNote')}</Note>
    </Panel>
  )
  const about = <Panel title={t('about')}><Note>{t('aboutNote')}</Note><Note>{t('aboutAI')}</Note></Panel>
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent ref={box} closeLabel={t('close')} data-one={one ? '' : undefined} className={one ? cn('gap-3', one.cols > 2 ? 'max-w-[80rem]' : 'max-w-[54rem]', one.close && 'tall:p-4') : 'h-[min(var(--dh)-24px,46rem)] max-w-[48rem]'} style={one ? { maxHeight: 'calc(var(--dh) - 24px)' } : undefined}>
        <DialogHeader><DialogTitle>{t('settings')}</DialogTitle></DialogHeader>
        {one ? <div className={cn('flex shrink-0 items-start gap-4 wrap-anywhere', one.close && 'gap-3 [&_[data-slot=card]]:mb-3 [&_[data-slot=card]]:px-4 [&_[data-slot=card]]:py-2.5 [&_h2]:text-xl [&_li]:py-1.5 [&_p]:mt-1.5 [&_p]:leading-snug')}>
          {(one.cols > 2 ? [[words], [moves], [access, about]] : [[words, access], [moves, about]]).map((x, i) => <div key={i} className="min-w-0 flex-1 [&>:last-child>*]:mb-0!">{x.map((panel, j) => <div key={j} className="contents">{panel}</div>)}</div>)}
        </div>
          : <Flow minW={18} t={t}>{words}{moves}{access}{about}</Flow>}
      </DialogContent>
      <Leave>{testing && <CameraTest rot={s.rot} t={t} onClose={() => setTesting(false)} />}</Leave>
    </Dialog>
  )
}
