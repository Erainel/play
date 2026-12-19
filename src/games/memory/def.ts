import type { GameDef } from '../types'
import Memory from './Memory'

export const MEMORY_PAIRS = 10
/** Défi réussi en 46 retournements ou moins (le minimum possible est 20). */
export const MEMORY_WIN = 46

export const memory: GameDef = {
  id: 'memory',
  name: 'Memory',
  tagline: `${MEMORY_PAIRS} paires de têtes à retrouver.`,
  rules: `${MEMORY_PAIRS * 2} cartes face cachée, ${MEMORY_PAIRS} paires. Touchez deux cartes : si elles sont identiques, la paire est validée, sinon elles se retournent. Chaque carte retournée compte 1 point : moins vous en retournez, meilleur est votre score.`,
  scoreLabel: 'Retournements',
  lowerIsBetter: true,
  requiresCharacter: false,
  winRule: `Trouver toutes les paires en ${MEMORY_WIN} retournements au plus`,
  formatScore: (v) => `${v} retournement${v > 1 ? 's' : ''}`,
  Component: Memory,
}
