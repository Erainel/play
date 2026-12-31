-- Compte administrateur : accès à l'entraînement sur tous les mini-jeux (scores non enregistrés).
-- Aucune politique ni aucun droit ne permet aux joueurs de modifier leur profil : seul ce script fixe ce drapeau.
alter table public.profiles add column if not exists is_admin boolean not null default false;
update public.profiles set is_admin = (pseudo = 'romain');
