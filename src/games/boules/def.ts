import type { GameDef } from '../types'
import Boules from './Boules'

export const BOULES_MY_HP = 5
export const BOULES_OP_HP = 8

/** Score : victoire = 1000 + 100 par vie restante + bonus de rapidité ; défaite = 100 par boule placée. */
export function boulesScore(won: boolean, myHp: number, opHp: number, seconds: number) {
  if (!won) return (BOULES_OP_HP - opHp) * 100
  return 1000 + myHp * 100 + Math.round(Math.max(0, 90 - seconds) * 5)
}

export const boules: GameDef = {
  id: 'boules',
  name: 'Bataille de boules de neige',
  tagline: 'Ensevelissez votre adversaire sous la neige.',
  rules: `Faites tomber les ${BOULES_OP_HP} vies de l'adversaire avant qu'il ne prenne vos ${BOULES_MY_HP}. Il esquive, il anticipe et s'énerve quand il perd. Les forts de neige arrêtent les boules, mais fondent après 3 impacts.`,
  scoreLabel: 'Points',
  lowerIsBetter: false,
  requiresCharacter: true,
  winRule: "Ensevelir l'adversaire (1000 points et plus)",
  formatScore: (v) => `${v} pts`,
  Component: Boules,
}
