import type { GameDef } from '../types'
import { formatPoints } from '../format'
import Attrape from './Attrape'

export const ATTRAPE_DURATION_MS = 30_000
export const ATTRAPE_HIT = 10
export const ATTRAPE_MISS = -5
export const ATTRAPE_WIN = 140

export const attrape: GameDef = {
  id: 'attrape',
  name: 'Attrape-perso',
  tagline: 'Attrapez votre personnage, évitez les autres.',
  rules: `30 secondes. Des têtes surgissent : touchez celles de votre personnage (+${ATTRAPE_HIT}) et évitez les autres (${ATTRAPE_MISS}).`,
  scoreLabel: 'Points',
  lowerIsBetter: false,
  requiresCharacter: true,
  winRule: `Atteindre ${ATTRAPE_WIN} points`,
  formatScore: formatPoints,
  Component: Attrape,
}
