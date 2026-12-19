// Cible de fléchettes réglementaire : 20 secteurs, doubles et triples, bull à 25 et 50.
export const NUMBERS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
/** Rayons en millimètres (cible de 340 mm). */
export const RINGS = { bull: 6.35, outerBull: 15.9, tripleIn: 99, tripleOut: 107, doubleIn: 162, doubleOut: 170 }

export interface Hit { points: number; label: string }

/** Points d'une fléchette plantée en (x, y) mm depuis le centre, y vers le haut. */
export function scoreAt(x: number, y: number): Hit {
  const r = Math.hypot(x, y)
  if (r <= RINGS.bull) return { points: 50, label: 'Bull' }
  if (r <= RINGS.outerBull) return { points: 25, label: '25' }
  if (r > RINGS.doubleOut) return { points: 0, label: 'Raté' }
  const a = ((Math.atan2(x, y) * 180) / Math.PI + 360 + 9) % 360
  const n = NUMBERS[Math.floor(a / 18)]
  if (r >= RINGS.tripleIn && r <= RINGS.tripleOut) return { points: 3 * n, label: `T${n}` }
  if (r >= RINGS.doubleIn) return { points: 2 * n, label: `D${n}` }
  return { points: n, label: String(n) }
}
