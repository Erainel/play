-- Sécurité : retire aux visiteurs (anon) et aux joueurs connectés (authenticated) des droits techniques
-- accordés par défaut par Supabase et inutiles à l'app : vider une table, créer des déclencheurs ou des références.
-- Les droits de lecture et d'écriture dont l'app a besoin (SELECT, INSERT sur scores…) ne changent pas.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
-- Même règle pour les tables créées plus tard.
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;
-- Idem pour le droit de maintenance (VACUUM, ANALYZE…), accordé par défaut par Postgres 17.
revoke maintain on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke maintain on tables from anon, authenticated;
