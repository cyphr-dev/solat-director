import { useEffect, useRef, useState } from 'react'
import { CameraIcon, CameraOffIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { CameraFollower, type CameraState } from '@/lib/camera'
import type { Point } from '@/lib/posture'
import type { T } from '@/lib/i18n'

export const cameraText = (s: CameraState, t: T) => s.kind === 'load' ? t('camLoad', { n: s.mb }) : { ask: t('camAsk'), start: t('camStart'), none: t('noCam'), fail: t('camFail'), on: '' }[s.kind]
const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [24, 26]]

function paint(view: HTMLCanvasElement, frame: HTMLCanvasElement, p: Point[] | null) {
  const c = view.getContext('2d')!, w = (view.width = frame.width), h = (view.height = frame.height), on = (i: number) => (p?.[i].visibility ?? 0) > .5
  c.translate(w, 0); c.scale(-1, 1); c.drawImage(frame, 0, 0) // shown like a mirror
  if (!p) return
  c.lineWidth = 4; c.strokeStyle = '#fbbf24'; c.fillStyle = '#fff'
  for (const [a, b] of BONES) if (on(a) && on(b)) { c.beginPath(); c.moveTo(p[a].x * w, p[a].y * h); c.lineTo(p[b].x * w, p[b].y * h); c.stroke() }
  if (on(0)) { c.beginPath(); c.arc(p[0].x * w, p[0].y * h, 9, 0, 7); c.fill() }
}

export function CameraTest({ rot, onClose, t }: { rot: number; onClose: () => void; t: T }) {
  const view = useRef<HTMLCanvasElement>(null), cam = useRef<CameraFollower>(null)
  const [say, setSay] = useState(''), [kind, setKind] = useState<CameraState['kind']>('ask')
  useEffect(() => {
    const c = new CameraFollower(() => rot, (s) => { setSay(cameraText(s, t)); setKind(s.kind) }, (r, p) => {
      if (view.current) paint(view.current, c.frame, p)
      setSay(!r.ready ? t(p ? 'still' : 'noSee') : r.hands ? t('sHands') : t(r.state === 'up' ? 'sUp' : r.state === 'down' ? 'sDown' : 'sMid') + (r.turn ? ` · ${t(r.turn > 0 ? 's_right' : 's_left')}` : ''))
    })
    cam.current = c; c.start()
    return () => c.stop()
  }, [rot, t])
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('close')} described>
        <DialogHeader><DialogTitle>{t('testCam')}</DialogTitle><DialogDescription className="shrink-0">{t('camPlace')}</DialogDescription></DialogHeader>
        <div className="relative mx-auto aspect-video max-h-[calc(var(--dh)*.5)] min-h-12 w-full shrink overflow-hidden rounded-md bg-black text-white">
          <canvas ref={view} width={640} height={360} className="absolute inset-0 size-full object-contain" />
          {/* until there is a picture */}
          {kind !== 'on' && <span aria-hidden="true" className="absolute inset-0 grid place-content-center">{kind === 'none' || kind === 'fail' ? <CameraOffIcon className="size-12" /> : <CameraIcon className="size-12 opacity-70" />}</span>}
        </div>
        <p id="camSay" aria-live="polite" className="min-h-8 shrink-0 text-xl leading-snug font-bold max-tall:text-base/tight max-wide:max-tall:text-sm/tight">{say}</p>
        <DialogFooter><Button variant="outline" onClick={() => cam.current?.tracker.reset()}>{t('recal')}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
