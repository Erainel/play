import type { GameDef } from '../types'
import Piolets from './Piolets'
import { PICKS, TIME_LIMIT } from './logic'

/** Seuil de réussite : d'après la simulation, atteint une fois sur deux avec des lancers à ±50 ms près. */
export const PIOLETS_WIN = 18

export const piolets: GameDef = {
  id: 'piolets',
  name: 'Ascension glacée',
  tagline: 'Plantez les piolets, faites grimper votre coéquipier.',
  rules: `Votre personnage rebondit sur un trampoline au pied d'un mur de glace ; un autre personnage, tiré au hasard, l'escalade. Touchez l'écran pour lancer un piolet : il se plante dans le mur à la hauteur où vous êtes à cet instant. S'il arrive dans la zone verte, le grimpeur saute dessus ; trop haut, il ne l'atteint pas ; trop bas, il ne sert à rien. Chaque rebond a sa propre hauteur. ${PICKS} piolets, ${TIME_LIMIT} s.`,
  scoreLabel: 'Hauteur',
  lowerIsBetter: false,
  requiresCharacter: true,
  winRule: `Grimper à ${PIOLETS_WIN} m ou plus avec les ${PICKS} piolets`,
  formatScore: (v) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} m`,
  Component: Piolets,
}
