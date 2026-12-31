// Home run de Noël : frappe, vol, bonus et roulade. Unités : mètres et secondes.
import { rng } from '../../lib/random'

/** Hauteur idéale de frappe (m) et tolérance : au-delà, la batte ne touche pas la balle. */
export const STRIKE_Y = 4.5
/** Position de la balle devant le batteur (m) : c'est de là qu'on mesure la distance. */
export const BALL_X = 5
export const TOLERANCE = 2
/** Largeur de la cloche de puissance, en part de la tolérance : plus c'est petit, plus le « pile dans le mille » compte. */
export const POWER_SIGMA = 0.3
/** Chute de la balle : hauteur de départ, vitesse initiale, accélération. */
export const DROP_Y = 22
const DROP_V0 = 0.5
const DROP_G = 8

const G = 9.8
const ROLL = 3.2
const ROLL_ICE = 0.45

export type BonusKind = 'gift' | 'star' | 'cloud' | 'snowman' | 'ice' | 'drift'
export interface Bonus { kind: BonusKind; x: number; y: number; w: number }
/** pow : puissance de la frappe (0 à 1) ; les bonus en dépendent, pour qu'une frappe parfaite reste la meilleure. */
export interface Ball { x: number; y: number; vx: number; vy: number; spin: number; rolling: boolean; pow: number }

/** Hauteur de la balle qui tombe, t secondes après le début de sa chute. */
export function dropY(t: number) {
  return DROP_Y - (DROP_V0 * t + 0.5 * DROP_G * t * t)
}

/** Instant (s) où la balle passe à la hauteur idéale de frappe. */
export const STRIKE_T = (-DROP_V0 + Math.sqrt(DROP_V0 * DROP_V0 + 2 * DROP_G * (DROP_Y - STRIKE_Y))) / DROP_G

/** Qualité de la frappe (0 à 1) selon l'écart de hauteur au moment du coup ; null = raté. */
export function hitQuality(err: number): number | null {
  const e = Math.abs(err)
  if (e > TOLERANCE) return null
  return 1 - e / TOLERANCE
}

/**
 * Départ de la balle. err > 0 : frappe trop tôt (balle encore haute) → chandelle ;
 * err < 0 : trop tard → balle rasante. Au centre : 36°, pleine puissance.
 */
export function launch(err: number): Ball | null {
  const q = hitQuality(err)
  if (q === null) return null
  const k = Math.max(-1, Math.min(1, err / TOLERANCE))
  const angle = ((36 + k * 32) * Math.PI) / 180
  // Puissance en cloche (gaussienne) : seule une frappe pile au centre envoie la balle très loin.
  const power = Math.exp(-0.5 * (err / (TOLERANCE * POWER_SIGMA)) ** 2)
  const speed = 16 + 44 * power
  return { x: BALL_X, y: STRIKE_Y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, spin: 0, rolling: false, pow: 0.4 + 0.6 * power }
}

/** Disposition des bonus du jour : la même pour tous les joueurs et pour les 3 coups. */
export function makeField(seed: number): Bonus[] {
  const r = rng(seed ^ 0x5eba11)
  const out: Bonus[] = []
  let x = 35 + r() * 15
  while (x < 2500) {
    const p = r()
    if (p < 0.3) out.push({ kind: 'gift', x, y: 6 + r() * 20, w: 2.4 })
    else if (p < 0.42) out.push({ kind: 'star', x, y: 10 + r() * 22, w: 2.4 })
    else if (p < 0.54) out.push({ kind: 'cloud', x, y: 8 + r() * 18, w: 3 })
    else if (p < 0.72) out.push({ kind: 'snowman', x, y: 0, w: 1.4 })
    else if (p < 0.9) { const w = 12 + r() * 14; out.push({ kind: 'ice', x: x + w / 2, y: 0, w: w / 2 }); x += w }
    else out.push({ kind: 'drift', x, y: 0, w: 1.6 })
    x += 18 + r() * 26
  }
  return out
}

/**
 * Avance la balle de dt secondes. `used` : bonus déjà touchés pendant ce coup (un bonus ne sert qu'une fois).
 * Renvoie le bonus touché, s'il y en a un, et si la balle est arrêtée.
 */
export function step(b: Ball, field: Bonus[], used: Set<number>, dt: number): { hit?: BonusKind; stopped: boolean } {
  let hit: BonusKind | undefined
  const onIce = field.some((f) => f.kind === 'ice' && Math.abs(b.x - f.x) <= f.w)
  if (!b.rolling) {
    b.vy -= G * dt
    b.x += b.vx * dt
    b.y += b.vy * dt
    if (b.y <= 0) {
      b.y = 0
      if (Math.abs(b.vy) > 3) {
        b.vy = -b.vy * 0.38
        b.vx *= onIce ? 0.95 : 0.78
      } else {
        b.vy = 0
        b.rolling = true
      }
    }
  } else {
    b.vx = Math.max(0, b.vx - (onIce ? ROLL_ICE : ROLL) * dt)
    b.x += b.vx * dt
  }
  b.spin += b.vx * dt * 0.35
  for (let i = 0; i < field.length; i++) {
    const f = field[i]
    if (used.has(i) || Math.abs(b.x - f.x) > f.w + 1.2) continue
    if (f.kind === 'gift' || f.kind === 'star' || f.kind === 'cloud') {
      if (Math.hypot(b.x - f.x, b.y - f.y) > f.w) continue
      used.add(i)
      hit = f.kind
      b.rolling = false
      if (f.kind === 'gift') { b.vy = Math.max(b.vy, 0) * 0.3 + 15 * b.pow; b.vx *= 1.05 }
      else if (f.kind === 'star') { b.vx += 15 * b.pow; b.vy = Math.max(b.vy, 2) + 3 * b.pow }
      else { b.vx *= 0.5; b.vy *= 0.3 }
    } else if (f.kind === 'snowman') {
      if (b.y > 3.2 || Math.abs(b.x - f.x) > f.w || b.vx <= 0) continue
      used.add(i)
      hit = 'snowman'
      b.rolling = false
      b.y = Math.max(b.y, 0.1)
      b.vy = 16 * b.pow
      b.vx = Math.max(b.vx, 13 * b.pow)
    } else if (f.kind === 'drift') {
      if (b.y > 1.6 || Math.abs(b.x - f.x) > f.w) continue
      used.add(i)
      hit = 'drift'
      b.vx = 0; b.vy = 0; b.y = 0; b.rolling = true
    } else if (f.kind === 'ice' && b.rolling && b.vx > 0) {
      used.add(i)
      hit = 'ice'
    }
  }
  return { hit, stopped: b.rolling && b.vx <= 0 }
}

/** Joue un coup complet (simulation, tests) : distance parcourue en mètres. */
export function simulate(err: number, field: Bonus[]): number {
  const b = launch(err)
  if (!b) return 0
  const used = new Set<number>()
  for (let i = 0; i < 20000; i++) if (step(b, field, used, 1 / 240).stopped) break
  return Math.max(0, b.x - BALL_X)
}
