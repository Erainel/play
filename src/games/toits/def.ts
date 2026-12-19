import type { GameDef } from '../types'
import Toits from './Toits'

export const TOITS_LIVES = 3
export const TOITS_TIME = 120
/** Cadeaux à ramasser pour réussir, sur les 43 du niveau : on peut en oublier 7. */
export const TOITS_GIFTS_WIN = 36

/** Score : 100 par cadeau, 50 par bonhomme écrasé ; au traîneau, +1000, +10 par seconde restante et +300 par vie. */
export function toitsScore(gifts: number, stomps: number, won: boolean, timeLeft: number, lives: number) {
  return gifts * 100 + stomps * 50 + (won ? 1000 + Math.floor(timeLeft) * 10 + lives * 300 : 0)
}

export const toits: GameDef = {
  id: 'toits',
  name: 'La Tournée des toits',
  tagline: "Courez d'un toit à l'autre jusqu'au traîneau.",
  rules: `Sautez d'immeuble en immeuble pour rejoindre le traîneau avant la fin du temps (${TOITS_TIME} s). Ramassez au moins ${TOITS_GIFTS_WIN} cadeaux sur 43 (on peut en oublier quelques-uns), écrasez les bonshommes de neige en leur sautant dessus, ne tombez pas dans la rue. ${TOITS_LIVES} vies, avec une lanterne à mi-parcours pour repartir.`,
  scoreLabel: 'Points',
  lowerIsBetter: false,
  requiresCharacter: true,
  winRule: `Atteindre le traîneau avec au moins ${TOITS_GIFTS_WIN} cadeaux`,
  formatScore: (v) => `${v.toLocaleString('fr-FR')} pts`,
  Component: Toits,
}
