import { useEffect, useState } from 'react'
import { solatTimes } from '@/lib/times'
import { planOf, type Settings } from '@/lib/settings'
import { solatOf } from '@/lib/solat'

/** The sky at each solat time. Its colours, and those of the stone around it, are in index.css under data-sky. */
export type Sky = 'subuh' | 'zohor' | 'asar' | 'maghrib' | 'isyak'
export const SKIES: readonly string[] = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak']
const DAWN = 90 * 60000

function skyNow(s: Settings, now: number): Sky {
  const at = s.place && solatTimes(s.place, s.method, s.hanafi, new Date(now))?.today
  if (!at) return 'subuh'
  const [subuh, syuruk, , asar, maghrib, isyak] = at.map((x) => +x.at)
  return now >= isyak || now < subuh - DAWN ? 'isyak' : now < syuruk ? 'subuh' : now < asar ? 'zohor' : now < maghrib ? 'asar' : 'maghrib'
}

/** The sky outside now or, once a solat is open, the sky of that solat. */
export function useSky(s: Settings, open: boolean): string {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(id) }, [])
  const id = planOf(s).solat, solat = id && (solatOf(id).sky ?? id)
  return open && solat && SKIES.includes(solat) ? solat : skyNow(s, now)
}
