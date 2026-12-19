import type { GameDef } from '../types'
import Indices from './Indices'

export const INDICES_WORDS = 5
export const INDICES_WIN = 3

export const indices: GameDef = {
  id: 'indices',
  name: 'Trois indices',
  tagline: 'Votre partenaire vous fait deviner des mots.',
  rules: `Choisissez votre partenaire : il donne un mot-indice, vous écrivez votre réponse. Raté ? Il donne un deuxième indice, puis un troisième. ${INDICES_WORDS} mots à trouver : 3 points au premier indice, 2 au deuxième, 1 au troisième.`,
  scoreLabel: 'Points',
  lowerIsBetter: false,
  requiresCharacter: true,
  winRule: `Trouver au moins ${INDICES_WIN} mots sur ${INDICES_WORDS}`,
  formatScore: (v) => `${v} pt${v > 1 ? 's' : ''}`,
  Component: Indices,
}
