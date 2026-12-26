import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { PostureTracker, type Point, type Reading } from '@/lib/posture'

// Everything runs on this device: pictures go from the camera to the tracker and are then dropped.
export type CameraState = { kind: 'ask' | 'start' | 'on' | 'none' | 'fail' } | { kind: 'load'; mb: string }
/** Finds one body in a picture. "look" searches each picture afresh. "follow" keeps hold of a body that the search misses, but can stay stuck near the floor after sujud. */
interface Eyes { follow: PoseLandmarker; look: PoseLandmarker }
let eyes: Eyes | null = null

async function getEyes(say: (s: CameraState) => void) {
  if (eyes) return eyes
  const at = (f: string) => new URL('mp/' + f, document.baseURI).href
  say({ kind: 'load', mb: '0' })
  const [{ PoseLandmarker }, res] = await Promise.all([import('@mediapipe/tasks-vision'), fetch(at('pose_lite.task'))])
  if (!res.ok || !res.body) throw new Error('Pose model did not load')
  const rd = res.body.getReader(), parts: Uint8Array[] = []
  let got = 0
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; say({ kind: 'load', mb: (got / 1e6).toFixed(1) }) }
  const model = new Uint8Array(got)
  let o = 0; for (const p of parts) { model.set(p, o); o += p.length }
  say({ kind: 'start' })
  const make = (runningMode: 'VIDEO' | 'IMAGE', delegate: 'GPU' | 'CPU') => PoseLandmarker.createFromOptions(
    { wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') },
    { baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode, numPoses: 1, minPoseDetectionConfidence: .3, minPosePresenceConfidence: .3, minTrackingConfidence: .5 })
  const both = async (d: 'GPU' | 'CPU') => ({ follow: await make('VIDEO', d), look: await make('IMAGE', d) })
  try { eyes = await both('GPU') } catch { eyes = await both('CPU') }
  return eyes
}
let cost = 0
export const findBody = (e: Eyes, frame: HTMLCanvasElement, t: number): Point[] | null => {
  const t0 = performance.now(), found = e.look.detect(frame).landmarks[0] ?? null
  cost = cost * .9 + (performance.now() - t0) * .1
  // On a slow computer the second pair of eyes only helps when the first finds nobody.
  if (found && cost > 60) return found
  const held = e.follow.detectForVideo(frame, t).landmarks[0] ?? null
  return found ?? held
}

export class CameraFollower {
  readonly tracker = new PostureTracker()
  readonly frame = document.createElement('canvas')
  private stream: MediaStream | null = null
  private timer = 0
  private stopped = false
  constructor(private rot: () => number, private onState: (s: CameraState) => void, private onReading: (r: Reading, points: Point[] | null) => void) {}

  async start() {
    const say = (s: CameraState) => { if (!this.stopped) this.onState(s) }
    try {
      say({ kind: 'ask' })
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, height: { ideal: 720 }, facingMode: 'user' } })
      if (this.stopped) { stream.getTracks().forEach((t) => t.stop()); return }
      this.stream = stream
      const video = document.createElement('video')
      video.playsInline = true; video.muted = true; video.srcObject = stream
      await video.play()
      const pose = await getEyes(say)
      if (this.stopped) return
      say({ kind: 'on' })
      let last = -1
      const look = () => {
        if (this.stopped) return
        const t0 = performance.now()
        if (video.readyState >= 2 && video.currentTime !== last) { last = video.currentTime; read() }
        // About nine looks a second, and always a pause, so the page stays smooth on a slow computer.
        this.timer = window.setTimeout(look, Math.max(40, 110 - (performance.now() - t0)))
      }
      const read = () => {
        this.draw(video)
        const t = performance.now()
        const points = findBody(pose, this.frame, t)
        this.onReading(this.tracker.update(points, this.frame.width / this.frame.height, t), points)
      }
      look()
    } catch (e) {
      const no = !navigator.mediaDevices || (e instanceof DOMException && /NotAllowed|NotFound|NotReadable|Security|Overconstrained/.test(e.name))
      if (!no) console.error(e)
      say({ kind: no ? 'none' : 'fail' }); this.stop()
    }
  }
  stop() { this.stopped = true; clearTimeout(this.timer); this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null }

  /** A built-in camera turns with its screen, so its picture is turned back upright. */
  private draw(v: HTMLVideoElement) {
    const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)), w = v.videoWidth * k, h = v.videoHeight * k, rot = this.rot(), side = rot !== 0 && w > h
    this.frame.width = side ? h : w; this.frame.height = side ? w : h
    const c = this.frame.getContext('2d')!
    c.translate(this.frame.width / 2, this.frame.height / 2)
    if (side) c.rotate(rot === 90 ? -Math.PI / 2 : Math.PI / 2)
    c.drawImage(v, -w / 2, -h / 2, w, h)
  }
}
