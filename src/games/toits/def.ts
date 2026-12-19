import type { GameDef } from '../types'
import Toits from './Toits'

export const TOITS_LIVES = 3
export const TOITS_TIME = 120

/** Score : 100 par cadeau, 50 par bonhomme écrasé ; à l'arrivée, +1000, +10 par seconde restante et +300 par vie. */
export function toitsScore(gifts: number, stomps: number, won: boolean, timeLeft: number, lives: number) {
  return gifts * 100 + stomps * 50 + (won ? 1000 + Math.floor(timeLeft) * 10 + lives * 300 : 0)
}

export const toits: GameDef = {
  id: 'toits',
  name: 'La Tournée des toits',
  tagline: "Courez d'un toit à l'autre jusqu'au traîneau.",
  rules: `Sautez d'immeuble en immeuble pour rejoindre le traîneau avant la fin du temps (${TOITS_TIME} s). Ramassez les cadeaux, écrasez les bonshommes de neige en leur sautant dessus, ne tombez pas dans la rue. ${TOITS_LIVES} vies, avec une lanterne à mi-parcours pour repartir.`,
  scoreLabel: 'Points',
  lowerIsBetter: false,
  requiresCharacter: true,
  winRule: 'Atteindre le traîneau',
  formatScore: (v) => `${v.toLocaleString('fr-FR')} pts`,
  Component: Toits,
}
