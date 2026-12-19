import type { GameDef } from '../types'
import Drive from './Drive'

export const DRIVE_SHOTS = 5
/** Seuil de réussite : d'après la simulation, il faut viser juste à presque tous les coups. */
export const DRIVE_WIN = 2000

export const drive: GameDef = {
  id: 'drive',
  name: 'Le Drive du Père Noël',
  tagline: 'Envoyez la boule le plus loin possible.',
  rules: `Votre personnage tape une boule de Noël avec son sucre d'orge : ${DRIVE_SHOTS} coups, chacun repart de l'endroit où la boule s'est arrêtée. Bloquez l'angle, puis la puissance. Cadeaux et sapins arrêtent la boule, les couronnes la font rebondir.`,
  scoreLabel: 'Distance',
  lowerIsBetter: false,
  requiresCharacter: true,
  winRule: `Dépasser ${DRIVE_WIN} m au total`,
  formatScore: (v) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} m`,
  Component: Drive,
}
