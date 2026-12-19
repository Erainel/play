// Physique du Drive du Père Noël (reprise du calendrier de l'avent), sans dessin, pour pouvoir la simuler.
import { rng } from '../../lib/random'

export const G = 9.8
export const BALL_R = 0.45
export type Obstacle =
  | { t: 'gift'; x: number; w: number; h: number; c: number }
  | { t: 'tree'; x: number; w: number; h: number }
  | { t: 'wreath'; x: number; r: number; hitT: number }
export interface Ball { x: number; y: number; vx: number; vy: number; spin: number }
export type Hit = 'gift' | 'tree' | 'wreath' | null

/** Parcours du jour : même enchaînement de cadeaux, sapins et couronnes pour tout le monde. */
export function makeCourse(seed: number): Obstacle[] {
  const rnd = rng(seed ^ 0x601f)
  const kinds = ['wreath', 'gift', 'tree', 'wreath', 'gift', 'tree', 'wreath'] as const
  const out: Obstacle[] = []
  let x = 30, k = 0
  while (x < 4000) {
    const t = kinds[(k + Math.floor(rnd() * 3)) % kinds.length]
    k++
    if (t === 'gift') out.push({ t, x, w: 3.6, h: 3.2, c: k % 4 })
    if (t === 'tree') out.push({ t, x, w: 4.6, h: 8 + rnd() * 3 })
    if (t === 'wreath') out.push({ t, x, r: 1.5, hitT: 0 })
    x += 16 + rnd() * 26
  }
  return out
}

/** Angle en degrés (5 à 80) et puissance (0 à 1) selon le temps écoulé, comme l'original. */
export const angleAt = (t: number) => 5 + 75 * (0.5 - 0.5 * Math.cos(t * 3.9))
export const powerAt = (t: number) => 0.5 - 0.5 * Math.cos(t * 5.6)

export function launch(b: Ball, angleDeg: number, pow: number) {
  const a = (angleDeg * Math.PI) / 180, v = 18 + pow * 40
  b.vx = v * Math.cos(a)
  b.vy = v * Math.sin(a)
}

/** Avance la boule de h secondes. Renvoie l'obstacle touché et si elle s'est arrêtée. */
export function step(b: Ball, course: Obstacle[], h: number): { hit: Hit; stopped: boolean } {
  let hit: Hit = null
  b.vy -= G * h
  b.vx *= 1 - 0.012 * h
  b.x += b.vx * h
  b.y += b.vy * h
  b.spin += b.vx * h
  for (const o of course) {
    if (Math.abs(o.x - b.x) > 6) continue
    if (o.t === 'wreath') {
      const dy = b.y - o.r, dx = b.x - o.x
      if (!o.hitT && dx * dx + dy * dy < (o.r + BALL_R) ** 2) {
        o.hitT = 0.4
        b.vy = Math.max(Math.abs(b.vy) * 1.05, 17)
        b.vx = Math.max(b.vx, 12) * 1.08
        hit = 'wreath'
      }
    } else if (b.vx > 0) {
      const half = o.w / 2, dx = b.x - o.x
      let top = 0
      if (Math.abs(dx) < half + 0.4) top = o.t === 'gift' ? o.h : o.h * (1 - Math.max(0, Math.abs(dx) - 0.3) / half)
      if (top > 0 && b.y < top && b.x < o.x + half) {
        b.x = o.x - half - 0.5
        b.vx = 0
        b.vy = Math.min(b.vy, 0)
        hit = o.t
      }
    }
  }
  let stopped = false
  if (b.y <= BALL_R) {
    b.y = BALL_R
    if (Math.abs(b.vy) > 3.5) { b.vy = -b.vy * 0.42; b.vx *= 0.78 }
    else { b.vy = 0; b.vx = Math.max(0, b.vx - 9 * h); if (b.vx <= 0.05) { b.vx = 0; stopped = true } }
  }
  return { hit, stopped }
}

/** Le Père Noël enjambe un obstacle posé juste devant lui avant le coup suivant. */
export function nextStart(course: Obstacle[], x: number) {
  let sx = x
  for (const o of course) if (o.t !== 'wreath' && o.x - o.w / 2 - sx < 5 && o.x + o.w / 2 > sx - 1) sx = o.x + o.w / 2 + 1
  return sx
}
