// Photo de groupe : qui regarde l'objectif, et quand. Tiré à nouveau à chaque partie.

export const PEOPLE = 5
export const PHOTOS = 5
/** Temps laissé pour chaque photo (s) : à zéro, l'appareil se déclenche tout seul. */
export const PHOTO_TIME = 6

export type Pose = 'ok' | 'turn' | 'tilt' | 'sneeze' | 'hat'
const AWAY: Pose[] = ['turn', 'tilt', 'sneeze', 'hat']
interface Segment { until: number; pose: Pose }

/** Programme des poses d'une personne pour une photo : alternance « regarde » / « distrait ». */
export function makeTimeline(rand: () => number, length = PHOTO_TIME + 1): Segment[] {
  const out: Segment[] = []
  let t = 0, ok = rand() < 0.5
  while (t < length) {
    t += ok ? 0.8 + rand() * 1.0 : 0.5 + rand() * 0.8
    out.push({ until: t, pose: ok ? 'ok' : AWAY[Math.floor(rand() * AWAY.length)] })
    ok = !ok
  }
  return out
}

export function poseAt(tl: Segment[], t: number): Pose {
  for (const s of tl) if (t < s.until) return s.pose
  return tl[tl.length - 1].pose
}

export function readyCount(tls: Segment[][], t: number) {
  return tls.reduce((n, tl) => n + (poseAt(tl, t) === 'ok' ? 1 : 0), 0)
}
