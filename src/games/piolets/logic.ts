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
/** Temps total pour planter les piolets. */
export const TIME_LIMIT = 40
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
