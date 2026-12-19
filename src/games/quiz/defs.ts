import type { GameDef } from '../types'
import { formatSeconds } from '../format'
import { QUIZ_PENALTY_MS, quizWinRule } from './useQuizRun'
import Tri from './Tri'
import Associe from './Associe'
import Ordre from './Ordre'

const common = {
  scoreLabel: 'Chrono',
  lowerIsBetter: true,
  requiresCharacter: false,
  winRule: quizWinRule,
  formatScore: (v: number) => formatSeconds(v, 1),
} as const

export const tri: GameDef = {
  ...common,
  id: 'tri',
  name: 'Tri express',
  tagline: 'Rangez chaque carte dans la bonne catégorie.',
  rules: `Une carte à la fois : touchez la bonne catégorie, le plus vite possible. Chaque erreur ajoute ${QUIZ_PENALTY_MS / 1000} s.`,
  Component: Tri,
}

export const associe: GameDef = {
  ...common,
  id: 'associe',
  name: 'Associations',
  tagline: 'Reliez chaque terme à sa définition.',
  rules: `Touchez un terme puis sa définition. Chaque mauvaise paire ajoute ${QUIZ_PENALTY_MS / 1000} s.`,
  Component: Associe,
}

export const ordre: GameDef = {
  ...common,
  id: 'ordre',
  name: 'Remise en ordre',
  tagline: 'Retrouvez l’ordre des étapes.',
  rules: `Touchez les étapes dans le bon ordre. Chaque erreur ajoute ${QUIZ_PENALTY_MS / 1000} s.`,
  Component: Ordre,
}
