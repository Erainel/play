-- Messages personnels : affichés une seule fois à un joueur, après le résultat d'une partie.
-- Le texte des messages n'est jamais dans le code ni dans le dépôt : il est inséré directement en base.
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
alter table public.messages enable row level security;
-- Aucun accès direct : seules les deux fonctions ci-dessous, limitées au joueur connecté.
revoke all on public.messages from anon, authenticated;

create or replace function public.pending_message()
returns table (id bigint, body text)
language sql stable security definer set search_path = public as $$
  select m.id, m.body from public.messages m
  where m.user_id = auth.uid() and m.seen_at is null
  order by m.created_at limit 1
$$;

create or replace function public.mark_message_seen(p_id bigint)
returns void
language sql security definer set search_path = public as $$
  update public.messages set seen_at = now() where id = p_id and user_id = auth.uid() and seen_at is null
$$;

revoke execute on function public.pending_message() from public, anon;
revoke execute on function public.mark_message_seen(bigint) from public, anon;
grant execute on function public.pending_message() to authenticated;
grant execute on function public.mark_message_seen(bigint) to authenticated;
