// Empilage de cadeaux : logique pure (positions, découpe), partagée par le jeu et la simulation.

export const STACK_W = 720
export const BASE_W = 260
export const BOX_H = 46
/** Écart (px) en dessous duquel la pose est parfaite : la boîte s'aligne et garde sa largeur. */
export const PERFECT = 5

/** Vitesse de la boîte (px/s) au n-ième étage (0 = premier). */
export function speedFor(n: number) {
  return Math.min(800, 400 + n * 24)
}

/** Centre de la boîte mobile t secondes après son apparition : aller-retour sur toute la largeur. */
export function boxX(t: number, n: number, w: number) {
  const min = w / 2 - 40, max = STACK_W - w / 2 + 40, span = max - min
  const d = (t * speedFor(n) + (n % 2 ? span : 0)) % (2 * span)
  return min + (d < span ? d : 2 * span - d)
}

/** Pose d'une boîte de centre x et largeur w sur une boîte de centre px et largeur pw. */
export function place(x: number, w: number, px: number, pw: number): { x: number; w: number; perfect: boolean; cut?: { x: number; w: number } } | null {
  if (Math.abs(x - px) <= PERFECT) return { x: px, w, perfect: true }
  const l = Math.max(x - w / 2, px - pw / 2), r = Math.min(x + w / 2, px + pw / 2)
  if (r - l <= 0) return null
  const nx = (l + r) / 2, nw = r - l
  const cutW = w - nw
  const cutX = x > px ? r + cutW / 2 : l - cutW / 2
  return { x: nx, w: nw, perfect: false, cut: { x: cutX, w: cutW } }
}
