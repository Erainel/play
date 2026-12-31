import type { GameDef } from '../types'
import Empilage from './Empilage'

/** Seuil de réussite : d'après la simulation, atteint une fois sur deux avec un lâcher à ±60 ms près . */
export const EMPILAGE_WIN = 10

export const empilage: GameDef = {
  id: 'empilage',
  name: 'Empilage de cadeaux',
  tagline: 'Montez la plus haute pile de paquets.',
  rules: "Un paquet va et vient au-dessus de la pile : touchez l'écran pour le lâcher. Ce qui dépasse tombe, et le paquet suivant est plus étroit. Une pose parfaite garde la largeur ; trois d'affilée élargissent la pile. Le paquet va de plus en plus vite ; la partie s'arrête au premier paquet qui tombe à côté.",
  scoreLabel: 'Paquets',
  lowerIsBetter: false,
  requiresCharacter: false,
  winRule: `Empiler ${EMPILAGE_WIN} paquets ou plus`,
  formatScore: (v) => `${v} paquet${v > 1 ? 's' : ''}`,
  Component: Empilage,
}
