import type { GameDef } from '../types'
import { formatSeconds } from '../format'
import Calcul from './Calcul'

export const CALCUL_QUESTIONS = 10
export const CALCUL_PENALTY_MS = 3000
export const CALCUL_WIN_MS = 45_000

export const calcul: GameDef = {
  id: 'calcul',
  name: 'Calcul mental',
  tagline: '10 calculs, le plus vite possible.',
  rules: `Dix calculs de difficulté croissante. Tapez le résultat puis OK. Chaque erreur ajoute ${CALCUL_PENALTY_MS / 1000} secondes.`,
  scoreLabel: 'Chrono',
  lowerIsBetter: true,
  requiresCharacter: false,
  winRule: `Terminer en moins de ${CALCUL_WIN_MS / 1000} s, pénalités comprises`,
  formatScore: (v) => formatSeconds(v, 2),
  Component: Calcul,
}
