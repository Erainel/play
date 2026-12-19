import type { GameDef } from '../types'
import Penalty from './Penalty'

export const PENALTY_SHOTS = 5
export const PENALTY_WIN = 3

export const penalty: GameDef = {
  id: 'penalty',
  name: 'Tir au but',
  tagline: '5 tirs pour marquer face au gardien.',
  rules: `Arrêtez le curseur de puissance, puis celui de précision. Plus ils sont proches du vert, au centre, plus le tir a de chances d'entrer. ${PENALTY_SHOTS} tirs.`,
  scoreLabel: 'Buts',
  lowerIsBetter: false,
  requiresCharacter: true,
  winRule: `Marquer au moins ${PENALTY_WIN} buts sur ${PENALTY_SHOTS}`,
  formatScore: (v) => `${v} but${v > 1 ? 's' : ''}`,
  Component: Penalty,
}
