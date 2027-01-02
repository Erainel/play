// Ascension glacée : règles et physique (en mètres, en secondes).

export const PICKS = 12
/** Écart maximal entre les pieds du grimpeur et le piolet suivant : au-delà, il ne peut pas l'atteindre. */
export const REACH = 2.5
/** En dessous de cet écart, le piolet est trop bas (ou sous le grimpeur) : il ne sert à rien. */
export const MIN_GAP = 0.2
/** À partir de cet écart, le saut est « parfait ». */
export const PERFECT_GAP = 2.2
/** Le trampoline suit le grimpeur, 2 m sous ses pieds. */
export const BASE_BELOW = 2
/** Gravité du lanceur sur le trampoline. */
export const G = 30
/** Temps de vol d'un piolet jusqu'au mur. */
export const FLIGHT = 0.28

/** Hauteur de rebond (au-dessus du trampoline) : toujours plus haut que la portée, on ne peut pas viser le sommet. */
export const newApex = (rand: () => number) => 4.9 + rand() * 1.8

/** Rebond : hauteur au-dessus du trampoline à l'instant t (0 ≤ t ≤ durée du rebond). */
export function bounceHeight(apex: number, t: number) {
  const v0 = Math.sqrt(2 * G * apex)
  return Math.max(0, v0 * t - (G * t * t) / 2)
}
export const bounceDuration = (apex: number) => (2 * Math.sqrt(2 * G * apex)) / G

export type Verdict = 'perfect' | 'ok' | 'far' | 'low'
/** gap : hauteur du piolet planté moins la hauteur des pieds du grimpeur. */
export function judge(gap: number): Verdict {
  if (gap > REACH) return 'far'
  if (gap < MIN_GAP) return 'low'
  return gap >= PERFECT_GAP ? 'perfect' : 'ok'
}

/**
 * Enchaînement du grimpeur : depuis sa prise actuelle, il saute sur le piolet libre le plus haut à sa portée,
 * et recommence tant qu'il en trouve un. Les piolets trop hauts restent plantés et peuvent servir plus tard.
 * Renvoie les indices des piolets utilisés, dans l'ordre des sauts.
 */
export function chain(grip: number, picks: { y: number; used: boolean }[]): number[] {
  const path: number[] = []
  let cur = grip
  for (;;) {
    let best = -1
    picks.forEach((p, i) => { if (!p.used && !path.includes(i) && p.y - cur >= MIN_GAP && p.y - cur <= REACH && (best < 0 || p.y > picks[best].y)) best = i })
    if (best < 0) return path
    path.push(best); cur = picks[best].y
  }
}
