import type { Step } from '@/lib/solat'
import type { Reading } from '@/lib/posture'

/** Decides where the body's movement takes the solat. Only a change of height counts, so a remote can safely run ahead. */
export class Follower {
  private since = 0
  private turnAt = 0
  private frontAt = 0
  next(steps: Step[], i: number, r: Reading, t: number): { go?: number; warn?: { stand: number } | { sit: string } | null } {
    const s = steps[i]
    if (!r.ready || s.done) return {}
    // Between two solat of a series, hands raised while sitting are for a doa, not for takbir.
    if (s.start) return r.hands && (!i || r.state === 'up') ? { go: i + 1 } : {}
    if (s.after) { // the readings after salam are left early by standing up for the next solat
      const k = steps.findIndex((x, k) => k > i && x.start)
      return k > 0 && r.changed && r.state === 'up' ? { go: k } : {}
    }
    const j = steps.findIndex((x, k) => k > i && x.cls !== s.cls), want = steps[j] as Step | undefined
    if (r.changed) {
      this.since = t
      if (r.state === s.cls) return { warn: null }
      if (want && want.cls === r.state) return { go: j }
      // A deep rukuk near the camera can look as low as sujud, but nobody goes from standing to sujud without it.
      if (want?.pose === 'ruku' && r.state === 'down') return { go: j }
      // Straight from rukuk to sujud: iktidal was too quick to see.
      if (s.pose === 'ruku' && r.state === 'down') {
        const k = steps.findIndex((x, k) => k > i && x.cls === 'down')
        // not from the first of two rukuk, as in a solat for an eclipse
        if (!steps.slice(i + 1, k).some((x) => x.pose === 'ruku')) return { go: k }
      }
    }
    // Standing again though the sitting and second sujud went unseen: the camera lost the body near the floor, so catch up with it.
    if (s.sujud === 1 && r.state === 'up' && t - this.since > 1500) {
      const k = steps.findIndex((x, k) => k > i && x.set === s.set && x.r === s.r + 1)
      if (k > 0) return { go: k }
    }
    if (s.sujud === 2 && want && r.state !== s.cls) {
      const held = t - this.since
      if (want.cls === 'up' && r.state === 'mid' && held > 7000) return { warn: { stand: want.r } } // longer than a short rest before standing
      if (want.cls === 'mid' && r.state === 'up' && held > 2000) return { warn: { sit: want.name } }
    }
    if (r.turn && t - this.turnAt > 900 && ((s.last && r.turn === 1) || (s.salam === 1 && r.turn === -1))) { this.turnAt = t; return { go: i + 1 } }
    // After the salam to the left, the face comes back to the front: the solat is complete.
    if (s.salam === -1) {
      if (r.turn || !r.seen || t - this.turnAt < 1200) this.frontAt = t
      else if (t - this.frontAt > 700) return { go: i + 1 }
    }
    return {}
  }
}
