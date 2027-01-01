-- Notifications push : prévenir les joueurs dépassés au classement du jour (au plus une fois toutes les 30 min).
create extension if not exists pg_net;

-- Téléphones abonnés (un par appareil). Aucun accès direct : uniquement via les fonctions ci-dessous.
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
-- Dernier envoi par joueur (limite de fréquence).
create table if not exists public.push_state (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  last_sent_at timestamptz not null
);
-- Scores déjà traités : chaque score ne déclenche des notifications qu'une seule fois.
create table if not exists public.push_processed (
  score_id bigint primary key,
  processed_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
alter table public.push_state enable row level security;
alter table public.push_processed enable row level security;
revoke all on public.push_subscriptions, public.push_state, public.push_processed from anon, authenticated;

-- Joueur connecté : enregistrer / retirer l'abonnement de son appareil.
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void language sql security definer set search_path = '' as $$
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth
$$;
create or replace function public.delete_push_subscription(p_endpoint text)
returns void language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid()
$$;

-- Fonction d'envoi (service uniquement) : à qui envoyer quoi pour un nouveau score.
create or replace function public.push_targets(p_score_id bigint)
returns table (endpoint text, p256dh text, auth text, title text, body text)
language plpgsql security definer set search_path = '' as $$
declare
  s public.scores; lib boolean; g_name text; who text; prev numeric;
begin
  insert into public.push_processed (score_id) values (p_score_id) on conflict do nothing;
  if not found then return; end if;
  select * into s from public.scores sc where sc.id = p_score_id and sc.created_at > now() - interval '5 minutes';
  if not found then return; end if;
  select g.lower_is_better, g.name into lib, g_name from public.games g where g.id = s.game_id;
  select p.pseudo into who from public.profiles p where p.id = s.user_id;
  -- Meilleur score précédent du joueur ce jour-là : s'il ne s'améliore pas, il ne dépasse personne.
  select case when lib then min(sc.value) else max(sc.value) end into prev
  from public.scores sc where sc.user_id = s.user_id and sc.day = s.day and sc.game_id = s.game_id and sc.id <> s.id;
  if prev is not null and ((lib and s.value >= prev) or (not lib and s.value <= prev)) then return; end if;

  return query
  with best as (
    select distinct on (sc.user_id) sc.user_id, sc.value, sc.created_at
    from public.scores sc where sc.day = s.day and sc.game_id = s.game_id
    order by sc.user_id, case when lib then sc.value end asc, case when not lib then sc.value end desc, sc.created_at asc
  ), ranked as (
    select b.user_id, b.value, row_number() over (
      order by case when lib then b.value end asc, case when not lib then b.value end desc, b.created_at asc) as rank
    from best b
  ), overtaken as (
    -- Devant (ou à égalité) avant ce score, strictement derrière après.
    select r.user_id, r.rank from ranked r
    where r.user_id <> s.user_id
      and ((lib and s.value < r.value) or (not lib and s.value > r.value))
      and (prev is null or (lib and prev >= r.value) or (not lib and prev <= r.value))
  ), allowed as (
    insert into public.push_state as ps (user_id, last_sent_at)
    select o.user_id, now() from overtaken o
    where exists (select 1 from public.push_subscriptions x where x.user_id = o.user_id)
    on conflict (user_id) do update set last_sent_at = now() where ps.last_sent_at < now() - interval '30 minutes'
    returning ps.user_id
  )
  select x.endpoint, x.p256dh, x.auth, 'Classement du jour'::text,
    format('%s vient de vous dépasser à %s : vous êtes maintenant %s%s.', who, g_name, o.rank, case when o.rank = 1 then 'er' else 'e' end)
  from allowed a
  join overtaken o on o.user_id = a.user_id
  join public.push_subscriptions x on x.user_id = a.user_id;
end $$;

-- Fonction d'envoi (service uniquement) : oublier un appareil désabonné ou expiré.
create or replace function public.push_forget(p_endpoint text)
returns void language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions where endpoint = p_endpoint
$$;

revoke execute on function public.save_push_subscription(text, text, text), public.delete_push_subscription(text),
  public.push_targets(bigint), public.push_forget(text) from public, anon, authenticated;
grant execute on function public.save_push_subscription(text, text, text), public.delete_push_subscription(text) to authenticated;
grant execute on function public.push_targets(bigint), public.push_forget(text) to service_role;

-- À chaque nouveau score, on appelle la fonction d'envoi (asynchrone : n'affecte jamais l'enregistrement du score).
create or replace function public.notify_overtaken()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin
    perform net.http_post(
      url := 'https://inzyxcinrmxztmwhovgv.supabase.co/functions/v1/push-overtaken',
      body := jsonb_build_object('score_id', new.id),
      headers := '{"Content-Type": "application/json"}'::jsonb);
  exception when others then null;
  end;
  return new;
end $$;
revoke execute on function public.notify_overtaken() from public, anon, authenticated;
drop trigger if exists scores_notify_overtaken on public.scores;
create trigger scores_notify_overtaken after insert on public.scores
  for each row execute function public.notify_overtaken();
