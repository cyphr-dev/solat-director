import type { Height } from '@/lib/solat'

// Turns body landmarks into three heights: "up" (standing), "mid" (rukuk or sitting) and "down" (sujud).
// Rukuk and sitting are at a similar height, but they never compete for the same place in a solat,
// so the prayer screen tells them apart from what has to come next.
export interface Point { x: number; y: number; visibility?: number }
export interface Reading { changed: boolean; hands: boolean; turn: number; seen: boolean; state: Height | null; ready: boolean }

export class PostureTracker {
  private y0: number | null = null; private size = 1; private smooth: number | null = null
  private state: Height | null = null; private cand: Height | null = null; private candT = 0
  private lastSeen = -1e9; private lastDrop = 0
  private standing: { hy: number; size: number; t: number }[] = []
  private handsT: number | null = null; private turnT = 0; private turnDir = 0; private ahead = 0

  reset() {
    this.y0 = null; this.size = 1; this.smooth = null; this.state = null; this.cand = null
    this.lastSeen = -1e9; this.lastDrop = 0; this.standing = []; this.handsT = null; this.turnDir = 0; this.ahead = 0
  }
  get ready() { return this.y0 !== null; }

  // lm: 33 MediaPipe pose landmarks ({x, y, visibility}), or null when nobody is seen.
  // aspect: picture width / height. t: milliseconds.
  // state: body height. changed: it just changed. hands: raised for takbir. turn: 1 right, -1 left.
  update(lm: Point[] | null, aspect: number, t: number): Reading {
    const out: Reading = { changed: false, hands: false, turn: 0, seen: false, state: null, ready: false }
    const ok = (i: number) => !!lm && (lm[i].visibility ?? 1) > .5 && lm[i].y > -.1 && lm[i].y < 1.1
    const X = (i: number) => lm![i].x * aspect, Y = (i: number) => lm![i].y
    const head = lm ? [0, 7, 8].filter(ok) : []
    let raw: Height | null = null

    if (head.length) {
      const hy = head.reduce((a, i) => a + Y(i), 0) / head.length
      const sh = ok(11) && ok(12), hips = ok(23) && ok(24)
      const width = sh ? Math.abs(X(11) - X(12)) : 0
      const shY = sh ? (Y(11) + Y(12)) / 2 : 0
      if (!this.ready) this.calibrate(hy, sh, hips, width, shY, lm!, t)
      if (this.y0 !== null) {
        this.smooth = this.smooth === null || t - this.lastSeen > 700 ? hy : this.smooth * .45 + hy * .55
        const d = (this.smooth - this.y0) / this.size
        this.lastDrop = d; this.lastSeen = t; out.seen = true
        // Two thresholds per border, so that a head resting near one doesn't flicker.
        const s = this.state
        raw = d < (s === 'up' ? .42 : .3) ? 'up' : d > (s === 'down' ? 1.4 : 1.5) ? 'down' : d > (s === 'mid' ? .36 : .45) ? 'mid' : s
        if (raw === 'up' && s === 'up') this.y0 += (hy - this.y0) * .01; // follows small steps on the mat
      }
      if (this.ready && sh && this.state !== 'down') {
        // Takbiratulihram: both wrists at shoulder height or above.
        const up = ok(15) && ok(16) && Y(15) < shY + .12 * this.size && Y(16) < shY + .12 * this.size
        if (!up) this.handsT = null; else this.handsT ??= t
        out.hands = up && t - this.handsT! > 250
        // Salam: the nose moves sideways against the shoulders. The person's right is the picture's left.
        const r = ok(0) && width > .02 ? (X(0) - (X(11) + X(12)) / 2) / width : 0
        // Measured from where the nose rests, so the camera may stand a little to one side.
        const off = r - this.ahead, dir = off < -.2 ? 1 : off > .2 ? -1 : 0
        if (!dir) this.ahead += off * .04
        if (dir !== this.turnDir) { this.turnDir = dir; this.turnT = t; }
        if (dir && t - this.turnT > 350) out.turn = dir
      }
    } else if (this.ready && this.lastDrop > .55 && t - this.lastSeen > 450) {
      raw = 'down'; // the head went low and then out of sight: sujud close to the camera
    }

    if (raw && raw !== this.state) {
      if (raw !== this.cand) { this.cand = raw; this.candT = t; }
      const hold = this.state === null ? 0 : { up: 450, mid: 600, down: 350 }[raw]
      if (t - this.candT >= hold) { this.state = raw; this.cand = null; out.changed = true; }
    } else this.cand = null
    out.state = this.state; out.ready = this.ready
    return out
  }

  // Learns the standing height: two still seconds with the head and shoulders in view.
  private calibrate(hy: number, sh: boolean, hips: boolean, width: number, shY: number, lm: Point[], t: number) {
    if (!sh || shY < hy) { this.standing = []; return }
    // Head to hips when the hips show and look right for a standing body, else from the shoulders.
    const long = hips ? (lm[23].y + lm[24].y) / 2 - hy : 0
    const size = long > width * 1.2 ? long : width * 1.75
    this.standing.push({ hy, size, t })
    this.standing = this.standing.filter(s => t - s.t < 2000)
    const ys = this.standing.map(s => s.hy), mid = (a: number[]) => [...a].sort((p, q) => p - q)[a.length >> 1]
    if (t - this.standing[0].t > 1700 && this.standing.length > 5 && Math.max(...ys) - Math.min(...ys) < .12 * size) {
      this.y0 = mid(ys); this.size = mid(this.standing.map(s => s.size)); this.state = 'up'
    }
  }
}
