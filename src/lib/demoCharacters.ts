import type { Character } from './data'

// Personnages de démonstration (sans photo) pour le mode local.
// Les vrais personnages, avec leur photo, viendront de la table « characters ».
export const DEMO_CHARACTERS: Character[] = [
  { id: 1, name: 'Aurore', photoUrl: null, unlockAfterDays: 0 },
  { id: 2, name: 'Basile', photoUrl: null, unlockAfterDays: 0 },
  { id: 3, name: 'Capucine', photoUrl: null, unlockAfterDays: 0 },
  { id: 4, name: 'Dorian', photoUrl: null, unlockAfterDays: 3 },
  { id: 5, name: 'Elsa', photoUrl: null, unlockAfterDays: 5 },
  { id: 6, name: 'Félix', photoUrl: null, unlockAfterDays: 7 },
  { id: 7, name: 'Gaïa', photoUrl: null, unlockAfterDays: 10 },
  { id: 8, name: 'Hugo', photoUrl: null, unlockAfterDays: 14 },
]
