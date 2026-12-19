// Niveau de « La Tournée des toits » : une rue enneigée vue de profil, d'immeuble en immeuble jusqu'au traîneau.
export const T = 48
export const ROWS = 13

/** Immeubles : première colonne, largeur, rangée du toit (0 = haut de l'écran). */
const BUILDINGS: [number, number, number][] = [
  [0, 14, 10], [17, 8, 9], [27, 10, 10], [40, 6, 8], [48, 12, 9], [63, 8, 7], [74, 10, 9], [87, 14, 10],
  [104, 6, 8], [112, 5, 6], [120, 10, 9], [133, 8, 10], [144, 6, 8], [153, 24, 9],
]
/** Cheminées : colonne (2 de large), hauteur en tuiles. */
const CHIMNEYS: [number, number][] = [[8, 1], [31, 2], [52, 1], [78, 2], [92, 1], [124, 2], [158, 1]]
/** Guirlandes suspendues sur lesquelles on peut monter : colonnes de début et fin, rangée. */
const LEDGES: [number, number, number][] = [[20, 23, 5], [55, 58, 5], [95, 98, 6], [136, 139, 6], [113, 115, 2]]
/** Cadeaux : [colonne, rangée] de la case qu'ils occupent. */
const GIFTS: [number, number][] = [
  [5, 8], [6, 8], [7, 8], [15, 7], [16, 6], [20, 4], [21, 4], [22, 4], [23, 4], [29, 8], [30, 8], [38, 6], [41, 6], [44, 6],
  [50, 7], [56, 4], [57, 4], [61, 5], [62, 5], [65, 5], [68, 5], [72, 5], [80, 6], [85, 6], [86, 6], [90, 8], [96, 5], [97, 5],
  [102, 6], [106, 6], [111, 4], [113, 1], [114, 1], [115, 1], [118, 4], [126, 6], [131, 6], [137, 5], [138, 5], [146, 6], [151, 6], [160, 6], [163, 7],
]
/** Bonshommes de neige qui patrouillent : colonne de départ. */
const SNOWMEN = [11, 30, 34, 57, 66, 81, 94, 98, 107, 122, 128, 137, 147, 160, 165]

export const CHECKPOINT = 90
export const SLEIGH = 169
export const LW = 177

export interface Level {
  solid: Uint8Array // 1 toit/façade, 2 cheminée, 3 guirlande
  top: Int8Array // rangée du toit par colonne, -1 = rue
  buildings: { c0: number; c1: number; top: number }[]
  gifts: { c: number; r: number; taken: boolean }[]
  snowmen: number[]
}

export function makeLevel(): Level {
  const solid = new Uint8Array(LW * ROWS)
  const top = new Int8Array(LW).fill(-1)
  for (const [c0, w, t] of BUILDINGS) for (let c = c0; c < c0 + w; c++) { top[c] = t; for (let r = t; r < ROWS; r++) solid[r * LW + c] = 1 }
  for (const [c, h] of CHIMNEYS) for (const cc of [c, c + 1]) for (let k = 1; k <= h; k++) solid[(top[cc] - k) * LW + cc] = 2
  for (const [c0, c1, r] of LEDGES) for (let c = c0; c <= c1; c++) solid[r * LW + c] = 3
  return {
    solid,
    top,
    buildings: BUILDINGS.map(([c0, w, t]) => ({ c0, c1: c0 + w - 1, top: t })),
    gifts: GIFTS.map(([c, r]) => ({ c, r, taken: false })),
    snowmen: SNOWMEN,
  }
}

export function isSolid(l: Level, c: number, r: number) {
  if (c < 0 || c >= LW) return true
  if (r < 0 || r >= ROWS) return false
  return l.solid[r * LW + c] > 0
}

export interface Body { x: number; y: number; vx: number; vy: number; w: number; h: number }

/** Déplace un corps et le bloque contre les tuiles pleines. */
export function moveBody(l: Level, o: Body, dt: number) {
  let ground = false, wall = 0
  o.x += o.vx * dt
  const r0 = Math.floor(o.y / T), r1 = Math.floor((o.y + o.h - 1) / T)
  if (o.vx > 0) { const c = Math.floor((o.x + o.w - 1) / T); for (let r = r0; r <= r1; r++) if (isSolid(l, c, r)) { o.x = c * T - o.w; o.vx = 0; wall = 1; break } }
  else if (o.vx < 0) { const c = Math.floor(o.x / T); for (let r = r0; r <= r1; r++) if (isSolid(l, c, r)) { o.x = (c + 1) * T; o.vx = 0; wall = -1; break } }
  o.y += o.vy * dt
  const c0 = Math.floor(o.x / T), c1 = Math.floor((o.x + o.w - 1) / T)
  if (o.vy > 0) { const r = Math.floor((o.y + o.h - 1) / T); for (let c = c0; c <= c1; c++) if (isSolid(l, c, r)) { o.y = r * T - o.h; o.vy = 0; ground = true; break } }
  else if (o.vy < 0) { const r = Math.floor(o.y / T); for (let c = c0; c <= c1; c++) if (isSolid(l, c, r)) { o.y = (r + 1) * T; o.vy = 0; break } }
  return { ground, wall }
}
