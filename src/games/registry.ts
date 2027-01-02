import type { GameDef } from './types'
import { dayNumber } from '../lib/dates'
import { reflexe } from './reflexe/def'
import { calcul } from './calcul/def'
import { attrape } from './attrape/def'
import { penalty } from './penalty/def'
import { mots } from './mots/def'
import { boules } from './boules/def'
import { drive } from './drive/def'
import { toits } from './toits/def'
import { flechettes } from './flechettes/def'
import { indices } from './indices/def'
import { kart } from './kart/def'
import { memory } from './memory/def'
import { homerun } from './homerun/def'
import { empilage } from './empilage/def'
import { photo } from './photo/def'
import { piolets } from './piolets/def'

/**
 * Tous les mini-jeux disponibles, dans l'ordre de rotation des jours. Ajouter un jeu = l'ajouter ici
 * (et dans la table games). Les jours déjà joués sont fixés en base (daily_games) : changer cet ordre
 * ne modifie que les jours à venir. Le 1er janvier 2027 correspond à l'indice 0 (Réflexe), quelle que
 * soit la longueur de la liste (voir ROTATION_START).
 */
export const GAMES: GameDef[] = [
  reflexe, calcul, piolets, attrape, homerun,
  penalty, mots, boules, empilage,
  drive, toits, flechettes, photo,
  indices, kart, memory,
]

/** Jeux prêts mais pas encore dans la rotation des jours : jouables seulement en entraînement admin. */
export const UPCOMING_GAMES: GameDef[] = []

export function getGame(id: string): GameDef | undefined {
  return GAMES.find((g) => g.id === id) ?? UPCOMING_GAMES.find((g) => g.id === id)
}

/** Jour d'indice 0 de la rotation. */
const ROTATION_START = dayNumber('2027-01-01')

/** Jeu par défaut d'un jour quand la base n'en fixe pas : chaque jeu revient tous les GAMES.length jours. */
export function fallbackGameFor(day: string): GameDef {
  const n = GAMES.length
  return GAMES[(((dayNumber(day) - ROTATION_START) % n) + n) % n]
}
