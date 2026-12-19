import { lazy } from 'react'
import type { GameDef } from '../types'

export const KART_LAPS = 2
export const KART_RACERS = 6
/** Réussi si l'on finit sur le podium. */
export const KART_PODIUM = 3

const fmt = (ms: number) => {
  const t = ms / 1000, m = Math.floor(t / 60), s = t - m * 60
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2).replace('.', ',')}`
}

export const kart: GameDef = {
  id: 'kart',
  name: 'Kart des neiges',
  tagline: `${KART_LAPS} tours de circuit contre ${KART_RACERS - 1} rivaux.`,
  rules: `Votre kart accélère tout seul : dirigez-le avec ◀ ▶ (ou les flèches) et freinez dans les virages serrés. Passez dans les cadeaux verts pour gagner un objet et lancez-le avec « Objet » (ou Espace) : boule de neige, boule téléguidée, comète bleue (frappe le premier), clémentine (posée derrière vous), traîneau-fusée ou chocolat chaud (accélération). ${KART_LAPS} tours, podium obligatoire.`,
  scoreLabel: 'Temps',
  lowerIsBetter: true,
  requiresCharacter: true,
  winRule: `Finir dans les ${KART_PODIUM} premiers`,
  formatScore: fmt,
  // Chargé à la demande : la 3D (three.js) ne pèse que lorsqu'on joue à ce jeu.
  Component: lazy(() => import('./Kart')),
}
export { fmt as formatKartTime }
