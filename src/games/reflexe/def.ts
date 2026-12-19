import type { GameDef } from '../types'
import Reflexe from './Reflexe'

export const WIN_THRESHOLD_MS = 450

export const reflexe: GameDef = {
  id: 'reflexe',
  name: 'Réflexe éclair',
  tagline: "Touchez la cible dès qu'elle apparaît.",
  rules: "Cinq manches. Attendez que la cible apparaisse, puis touchez-la le plus vite possible. Toucher trop tôt ajoute une pénalité d'une seconde à la manche.",
  scoreLabel: 'Chrono',
  lowerIsBetter: true,
  requiresCharacter: true,
  winRule: `Moyenne sous ${WIN_THRESHOLD_MS} ms`,
  formatScore: (v) => `${(v / 1000).toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} s`,
  Component: Reflexe,
}
