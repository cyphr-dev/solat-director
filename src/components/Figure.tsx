import type { Pose } from '@/lib/solat'

// One body drawn from its joints, seen from the side: head, neck, hip, knee, foot, elbow, hand.
const JOINTS: Record<Pose, [number, number][]> = {
  takbir: [[50, 17], [48, 31], [47, 64], [48, 86], [47, 108], [60, 40], [58, 24]],
  stand: [[51, 17], [48, 31], [47, 64], [48, 86], [47, 108], [45, 47], [58, 46]],
  rise: [[50, 17], [48, 31], [47, 64], [48, 86], [47, 108], [47, 48], [49, 64]],
  ruku: [[88, 52], [73, 54], [40, 56], [44, 82], [42, 108], [68, 70], [48, 80]],
  sujud: [[88, 101], [74, 92], [38, 78], [48, 106], [22, 108], [70, 105], [84, 109]],
  sit: [[45, 51], [42, 65], [38, 98], [66, 101], [30, 108], [46, 82], [62, 96]],
}

export function Body({ pose, color = '#fff', edge = 'var(--sky)' }: { pose: Pose; color?: string; edge?: string }) {
  const [head, neck, hip, knee, foot, elbow, hand] = JOINTS[pose]
  const line = (width: number, stroke: string, ...p: [number, number][]) => <polyline points={p.join(' ')} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  return <g><circle cx={head[0]} cy={head[1]} r={8.5} fill={color} />{line(15, color, neck, hip)}{line(11, color, hip, knee, foot)}{line(10.5, edge, neck, elbow, hand)}{line(6.5, color, neck, elbow, hand)}</g>
}
export const Figure = (p: { pose: Pose; color?: string; edge?: string }) => <svg viewBox="0 0 110 114" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><Body {...p} /></svg>
