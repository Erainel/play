import type { ComponentType, LazyExoticComponent } from 'react'
import type { Character } from '../lib/data'

export interface GameResult {
  /** Valeur du score (ex. millisecondes pour un chrono). */
  value: number
  /** Partie gagnée : coche la case du calendrier. */
  won: boolean
}

export interface GameProps {
  /** Graine du jour : tous les joueurs ont la même partie. */
  seed: number
  character: Character | null
  /** Tous les personnages (débloqués ou non), pour les jeux qui en affichent d'autres. */
  /** Personnages débloqués par le joueur : adversaires, gardiens, leurres… */
  characters: Character[]
  onFinish: (result: GameResult) => void
}

export interface GameDef {
  id: string
  name: string
  tagline: string
  rules: string
  /** Libellé du type de score, ex. « Chrono ». */
  scoreLabel: string
  lowerIsBetter: boolean
  requiresCharacter: boolean
  /** Condition de victoire, en clair. */
  winRule: string
  formatScore: (value: number) => string
  /** Composant du jeu ; peut être chargé à la demande (React.lazy) pour les jeux lourds. */
  Component: ComponentType<GameProps> | LazyExoticComponent<ComponentType<GameProps>>
}
