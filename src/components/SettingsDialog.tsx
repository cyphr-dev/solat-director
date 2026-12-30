import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, Leave } from '@/components/ui/dialog'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Slider } from '@/components/ui/slider'
import { CameraTest } from '@/components/CameraTest'
import { Flow } from '@/components/Pages'
import { Check, Choice, H, Note, Panel } from '@/components/Panel'
import type { SetSettings, Settings } from '@/lib/settings'
import type { T } from '@/lib/i18n'

/** The settings that every solat shares. */
export function SettingsDialog({ s, set, t, onClose }: { s: Settings; set: SetSettings; t: T; onClose: () => void }) {
  const [testing, setTesting] = useState(false)
  const turns: [`${Settings['rot']}`, string][] = [['0', t('normal')], ['90', t('turnedR')], ['270', t('turnedL')]], turn = (v: string) => set({ rot: +v as Settings['rot'] })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')} className="h-[min(100dvh-24px,46rem)] max-w-[48rem]">
        <DialogHeader><DialogTitle>{t('settings')}</DialogTitle></DialogHeader>
        <Flow minW={18} t={t}>
          <Panel title={t('looks')}>
            <Check id="meaning" on={s.meaning} set={(meaning) => set({ meaning })}>{t('meaning')}</Check>
            <Check id="translit" on={s.translit} set={(translit) => set({ translit })}>{t('translit')}</Check>
            <H>{t('colours')}</H>
            <Choice label={t('colours')} value={s.look} items={[['light', t('light')], ['dark', t('dark')], ['pure', t('pure')]]} onChange={(look) => set({ look })} />
            <Check id="contrast" on={s.contrast} set={(contrast) => set({ contrast })}>{t('contrast')}</Check>
            {/* one block, so that the note stays with what it explains */}
            <div data-group="screen" className="short:[&_h3]:mt-0 short:[&_h3]:mb-1 short:[&_p]:mt-1 short:[&_p]:leading-snug">
              <H>{t('screen')}</H>
              <div className="max-tall:hidden"><Choice label={t('screen')} value={String(s.rot) as `${Settings['rot']}`} items={turns} onChange={turn} /></div>
              {/* a list takes less height, which keeps the note on the same page on a low display */}
              <div className="tall:hidden"><NativeSelect aria-label={t('screen')} value={s.rot} onChange={(e) => turn(e.target.value)}>{turns.map(([v, name]) => <NativeSelectOption key={v} value={v}>{name}</NativeSelectOption>)}</NativeSelect></div>
              <Note>{t('screenNote')}</Note>
            </div>
          </Panel>
          <Panel title={t('moves')}>
            <Check id="camera" on={s.camera} set={(camera) => set({ camera })}>{t('useCam')}</Check>
            <Button id="testCam" variant="outline" className="my-1" onClick={() => setTesting(true)}>{t('testCam')}</Button>
            <Check id="timed" on={s.timed} set={(timed) => set({ timed })}>{t('timed')}</Check>
            {s.timed && <div><p>{t('pace', { n: s.pace })}</p><Slider aria-label={t('pace', { n: s.pace })} min={15} max={110} step={5} value={[s.pace]} onValueChange={([pace]) => set({ pace })} /></div>}
            <ul className="mt-3 text-[.95rem]">
              {[[t('next'), `${t('click')}, →, Space, Page Down`], [t('back'), `${t('rightClick')}, ←, Page Up`], [t('menu'), '↑, ↓'], [t('end'), 'Esc']].map(([a, b]) => <li key={a} className="flex justify-between gap-4 border-t border-border py-2"><span>{a}</span><span className="text-end">{b}</span></li>)}
            </ul>
            <div><Note>{t('keysNote')}</Note><Note>{t('touchNote')}</Note></div>
          </Panel>
          <Panel title={t('access')}>
            <Check id="bigButtons" on={s.bigButtons} set={(bigButtons) => set({ bigButtons })}>{t('bigButtons')}</Check>
            <Check id="dwell" on={s.dwell} set={(dwell) => set({ dwell })}>{t('dwell')}</Check>
            <Note>{t('accessNote')}</Note>
          </Panel>
          <Panel title={t('about')}><Note>{t('aboutNote')}</Note><Note>{t('aboutAI')}</Note></Panel>
        </Flow>
      </DialogContent>
      <Leave>{testing && <CameraTest rot={s.rot} t={t} onClose={() => setTesting(false)} />}</Leave>
    </Dialog>
  )
}
