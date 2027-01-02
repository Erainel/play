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

- `supabase` (défaut) : comptes, scores, calendrier et classement partagés via la base.
- `local` : tout est stocké dans le navigateur (code haché), pratique pour développer hors ligne.
  Le classement ne montre alors que les comptes de l'appareil.

## Mini-jeux

| id | Jeu | Score | Gagné si |
|---|---|---|---|
| `reflexe` | Réflexe éclair | chrono moyen | moyenne ≤ 550 ms |
| `calcul` | Calcul mental (série tirée à chaque partie) | chrono + 3 s par erreur | ≤ 45 s |
| `attrape` | Attrape-perso (personnage requis) | points | ≥ 140 pts |
| `penalty` | Tir au but (personnage requis) | buts sur 5 tirs | ≥ 3 buts |
| `mots` | Code Name : un indice, 3 ou 4 tuiles liées parmi 20, arrêt à la première erreur ; grilles tirées à chaque partie | tuiles trouvées (10 manches max) | ≥ 12 tuiles |
| `boules` | Bataille de boules de neige contre un autre personnage (personnage requis) | points : 1000 + 100 par vie + bonus de rapidité si victoire, sinon 100 par boule placée | ensevelir l'adversaire |
| `drive` | Le Drive du Père Noël : 5 coups de sucre d'orge, parcours tiré du jour (personnage requis) | mètres au total | ≥ 2 000 m |
| `toits` | La Tournée des toits : plateforme d'immeuble en immeuble jusqu'au traîneau (personnage requis) | points (cadeaux, bonshommes, temps et vies restants) | atteindre le traîneau avec au moins 36 cadeaux sur 43 |
| `flechettes` | Fléchettes : on lance d'un glissement du doigt, 3 volées de 3 | points | ≥ 150 points |
| `indices` | Mot de passe : un partenaire (personnage) fait deviner 5 mots, jusqu'à 3 mots-indices chacun ; banque de 1000 mots dans `src/games/indices/banque.txt` (`node scripts/indices.mjs` la vérifie et régénère `data.json`) ; mots tirés à chaque partie | 3, 2 ou 1 point par mot selon l'indice | ≥ 3 mots trouvés |
| `kart` | Kart des neiges : course 3D de 2 tours contre 5 rivaux (têtes des personnages débloqués), objets à ramasser dans les cadeaux (boule de neige, boule téléguidée, comète bleue, clémentine, traîneau-fusée, chocolat chaud) | Temps de course (le plus court gagne) | Finir dans les 3 premiers |
| `memory` | Memory : 20 cartes, 10 paires de têtes des personnages débloqués (complétées par des figures de Noël) ; jeu mélangé à chaque partie | Nombre de cartes retournées (le plus petit gagne, minimum 20) | ≤ 46 retournements |
| `homerun` | Home run de Noël : la balle (tête d'un autre personnage) tombe, on frappe dans la zone verte ; bonus du jour en vol (cadeau, étoile filante, nuage de neige) et au sol (bonhomme de neige, verglas, congère) ; 3 coups (personnage requis) | mètres cumulés | ≥ 1 000 m |
| `empilage` | Empilage de cadeaux : lâcher le paquet qui va et vient, ce qui dépasse tombe ; 3 poses parfaites d'affilée élargissent la pile | paquets empilés | ≥ 10 paquets |
| `photo` | Photo de groupe : 8 personnages bougent sans arrêt, déclencher quand le plus regardent l'objectif ; 5 photos de 6 s, poses tirées à chaque partie | visages réussis sur 40 | ≥ 24 |
| `piolets` | Ascension glacée : le lanceur rebondit sur un trampoline et plante 12 piolets dans un mur de glace, le grimpeur saute de l'un à l'autre s'ils sont à portée (pas encore dans la rotation, entraînement admin seulement) | mètres grimpés | ≥ 18 m |

Le compte `romain` est administrateur (`profiles.is_admin`, fixé uniquement par migration) : son profil donne accès à l'entraînement sur tous les mini-jeux, avec tous les personnages (`#/essai/<id>`), sans enregistrer les scores.

Notifications push (désactivées par défaut, bouton dans le profil) : un joueur est prévenu quand un autre le dépasse au classement du jour, au plus une fois toutes les 30 min. À chaque score, le déclencheur `scores_notify_overtaken` appelle la fonction Edge `push-overtaken` (`supabase/functions/push-overtaken`), qui obtient les destinataires par `push_targets` et envoie en Web Push. La clé privée VAPID est uniquement dans les secrets Supabase (`VAPID_PRIVATE_KEY`). Sur iPhone et iPad (iOS 16.4 ou plus), il faut avoir installé l'app sur l'écran d'accueil.

Sans jeu fixé pour le jour, les jeux tournent dans l’ordre de `GAMES` (`src/games/registry.ts`) : chacun revient tous les N jours (N = nombre de jeux). Seul le jeu du jour
est jouable (pas de mode entraînement).

Installation : à la première ouverture, un bandeau propose d'installer l'app (`src/components/Install.tsx`).
Sur Android et Chrome, le bouton ouvre la boîte d'installation du navigateur ; sur iPhone, il explique le geste
Partager → « Sur l'écran d'accueil » ; depuis WhatsApp, Messenger, etc., il invite à ouvrir le lien dans le navigateur.
« Plus tard » le cache 7 jours ; la même aide reste dans le profil tant que l'app n'est pas installée.

## Base de données

Le schéma est dans `supabase/migrations/`, à appliquer dans l'ordre (déjà fait sur le projet) :
schéma et sécurité, catalogue des jeux, personnages de démonstration, droits d'accès de l'API.
Les projets Supabase récents n'ouvrent pas les nouvelles tables aux rôles `anon` / `authenticated` :
toute nouvelle table lue par l'appli a besoin d'un `grant` en plus de ses politiques RLS.

Côté projet Supabase :

- **Authentication › Providers › Email** : désactiver « Confirm email » (les comptes
  utilisent un pseudo, l'e-mail est une adresse interne qui ne reçoit rien).
- Les photos des personnages vont dans le bucket public `characters` ; une ligne par
  personnage dans la table `characters` (`name`, `photo_path`, `unlock_after_days`).
  Personnages : Pierrot et Rosy (d'office), Isa (2 jours), Audrey (3), Rom (5), Thérèse (7), Fred (10), Arlo (13), Cathy (16). Les photos sont dans `public/characters` (chemin `app:<fichier>` dans `photo_path`), pour les neuf personnages.
- Le jeu de chaque jour se fixe dans `daily_games` ; sans ligne, l'app fait tourner les jeux.

## Ajouter un mini-jeu

1. Créer `src/games/<id>/` avec un composant qui reçoit `seed`, `character`, `characters` et `onFinish`.
2. L'ajouter à `src/games/registry.ts`.
3. Insérer la ligne correspondante dans la table `games`.
