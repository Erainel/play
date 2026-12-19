import type { GameDef } from '../types'
import Mots from './Mots'

export const MOTS_ROUNDS = 10
export const MOTS_TILES = 20
export const MOTS_WIN = 12

export const mots: GameDef = {
  id: 'mots',
  name: 'Mots liés',
  tagline: 'Un indice, trouvez les tuiles qui vont avec.',
  rules: `Un mot-indice et ${MOTS_TILES} tuiles. Touchez les 3 ou 4 tuiles liées à l'indice. Une seule erreur et la partie s'arrête. ${MOTS_ROUNDS} manches au plus.`,
  scoreLabel: 'Tuiles',
  lowerIsBetter: false,
  requiresCharacter: false,
  winRule: `Trouver au moins ${MOTS_WIN} tuiles`,
  formatScore: (v) => `${v} tuile${v > 1 ? 's' : ''}`,
  Component: Mots,
}
