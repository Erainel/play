import { characterPhoto, type Character } from './data'

// Personnages du mode local, comme dans la table « characters » :
// Pierrot et Rosy (photos dans public/characters), puis des personnages de démonstration sans photo.
export const DEMO_CHARACTERS: Character[] = [
  { id: 1, name: 'Pierrot', photoUrl: characterPhoto('app:pierrot.webp'), unlockAfterDays: 0 },
  { id: 2, name: 'Rosy', photoUrl: characterPhoto('app:rosy.webp'), unlockAfterDays: 0 },
  { id: 3, name: 'Capucine', photoUrl: null, unlockAfterDays: 2 },
  { id: 4, name: 'Dorian', photoUrl: null, unlockAfterDays: 3 },
  { id: 5, name: 'Elsa', photoUrl: null, unlockAfterDays: 5 },
  { id: 6, name: 'Félix', photoUrl: null, unlockAfterDays: 7 },
  { id: 7, name: 'Gaïa', photoUrl: null, unlockAfterDays: 10 },
  { id: 8, name: 'Hugo', photoUrl: null, unlockAfterDays: 14 },
]
