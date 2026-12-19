-- Droits d'accès de l'API pour les rôles de l'appli.
-- Les projets Supabase récents n'ouvrent plus automatiquement les nouvelles tables à anon / authenticated :
-- sans ces droits, l'API répond « permission denied » avant même d'appliquer les politiques RLS.
-- Les politiques RLS de la migration initiale restent la vraie barrière (lignes visibles, scores à soi).

grant usage on schema public to anon, authenticated;

-- Lecture publique : catalogue, jeu du jour, personnages, pseudos.
grant select on public.games, public.daily_games, public.characters, public.profiles to anon, authenticated;

-- Scores : un joueur connecté lit et ajoute les siens (RLS : user_id = auth.uid()).
grant select, insert on public.scores to authenticated;
grant select on public.my_won_days to authenticated;

-- login_attempts : aucun accès direct, seulement via les fonctions security definer.

-- Remise à zéro du compteur d'échecs : joueur connecté uniquement.
revoke execute on function public.report_login_success() from public, anon;
grant execute on function public.report_login_success() to authenticated;
