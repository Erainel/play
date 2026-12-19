// Circuit enneigé (tracé repris du calendrier de l'avent) et outils de position sur la piste.
import * as THREE from 'three'

const S = 1.9
const CTRL: [number, number][] = [[0, 0], [140, -25], [250, 5], [300, 95], [255, 185], [160, 190], [110, 130], [40, 165], [-45, 225], [-160, 205], [-225, 120], [-215, 25], [-140, -45], [-65, -35]]
export const N = 1400
export const HALF = 15 // demi-largeur de la route
export const WALL = HALF + 9 // talus de neige

const curve = new THREE.CatmullRomCurve3(CTRL.map(([x, z]) => new THREE.Vector3(x * S, 0, z * S)), true, 'centripetal')
export const P: THREE.Vector3[] = []
export const TG: THREE.Vector3[] = []
export const NM: THREE.Vector3[] = []
for (let i = 0; i < N; i++) {
  const p = curve.getPointAt(i / N), t = curve.getTangentAt(i / N)
  P.push(p); TG.push(t); NM.push(new THREE.Vector3(-t.z, 0, t.x))
}
export const TRACK_LEN = curve.getLength()

/** Indice du point de piste le plus proche, en cherchant autour d'une estimation. */
export function nearestIdx(x: number, z: number, hint: number) {
  let best = hint, bd = Infinity
  for (let o = -60; o <= 60; o += 2) { const i = (hint + o + N) % N, p = P[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i } }
  for (let o = -2; o <= 2; o++) { const i = (best + o + N) % N, p = P[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i } }
  return best
}
/** Décalage latéral (signé) d'un point par rapport à l'axe de la piste. */
export const lateral = (x: number, z: number, i: number) => (x - P[i].x) * NM[i].x + (z - P[i].z) * NM[i].z
/** Point de la piste à l'indice i, décalé de off sur le côté. */
export const at = (i: number, off: number) => { const k = ((i % N) + N) % N; return { x: P[k].x + NM[k].x * off, z: P[k].z + NM[k].z * off } }
export const angDiff = (a: number, b: number) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d }
