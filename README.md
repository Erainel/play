# play

Progressive web app de mini-jeux : un jeu par jour, des scores, un classement quotidien,
un calendrier des jours réussis et des personnages à débloquer.

- **Front** : React + TypeScript + Vite, installable (PWA), thème « Aurore » clair/sombre.
- **Back** : Supabase (Auth, Postgres, Storage).
- **Hébergement** : GitHub Pages, déployé par GitHub Actions à chaque push sur `main`.

## Démarrer

```bash
npm install
npm run dev
```

L'app lit `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` (voir `.env.example`) ;
à défaut, elle utilise les valeurs du projet. La clé publishable est publique par nature.

### Mode local ou Supabase

`VITE_DATA_MODE` choisit où vivent comptes et scores :

- `local` (défaut pour l'instant) : comptes (code haché), scores, calendrier et classement
  sont stockés dans le navigateur. Le classement ne montre que les comptes de l'appareil,
  et les personnages sont des personnages de démonstration sans photo.
- `supabase` : base partagée. À activer une fois la migration appliquée et « Confirm email »
  désactivé.

## Mini-jeux

| id | Jeu | Score | Gagné si |
|---|---|---|---|
| `reflexe` | Réflexe éclair | chrono moyen | moyenne < 450 ms |
| `calcul` | Calcul mental | chrono + 3 s par erreur | < 45 s |
| `attrape` | Attrape-perso (personnage requis) | points | ≥ 140 pts |
| `tri` | Tri express | chrono + 5 s par erreur | ≤ 1 erreur |
| `associe` | Associations | chrono + 5 s par erreur | ≤ 1 erreur |
| `ordre` | Remise en ordre | chrono + 5 s par erreur | ≤ 1 erreur |

Les trois derniers reprennent les exercices « Classer », « Associer » et « Remettre dans
l'ordre » du calendrier de l'Avent Data & IA (contenu dans `src/games/quiz/content.ts`).
Sans jeu fixé pour le jour, chaque jeu revient tous les six jours. Le profil donne accès à
un mode entraînement (`#/essai/<id>`), non enregistré.

## Base de données

Le schéma est dans `supabase/migrations/`. Côté projet Supabase :

- **Authentication › Providers › Email** : désactiver « Confirm email » (les comptes
  utilisent un pseudo, l'e-mail est une adresse interne qui ne reçoit rien).
- Les photos des personnages vont dans le bucket public `characters` ; une ligne par
  personnage dans la table `characters` (`name`, `photo_path`, `unlock_after_days`).
- Le jeu de chaque jour se fixe dans `daily_games` ; sans ligne, l'app fait tourner les jeux.

## Ajouter un mini-jeu

1. Créer `src/games/<id>/` avec un composant qui reçoit `seed`, `character`, `characters` et `onFinish`.
2. L'ajouter à `src/games/registry.ts`.
3. Insérer la ligne correspondante dans la table `games`.
