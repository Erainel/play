-- play · schéma initial
-- Comptes (pseudo + code à 6 chiffres), jeux du jour, scores, classements, personnages,
-- verrouillage temporaire après 3 codes erronés.

-- ---------------------------------------------------------------------------
-- Profils : un par compte Supabase Auth, créé automatiquement à l'inscription.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudo text not null unique check (pseudo ~ '^[a-z0-9_.-]{3,20}$'),
  created_at timestamptz not null default now()
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, pseudo)
  values (new.id, lower(new.raw_user_meta_data ->> 'pseudo'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Catalogue des jeux (le code de chaque jeu vit dans l'app, sous src/games).
-- ---------------------------------------------------------------------------
create table public.games (
  id text primary key,
  name text not null,
  score_unit text not null default '',          -- ex. 'ms', 'pts'
  lower_is_better boolean not null default false, -- true pour un chrono
  requires_character boolean not null default false
);

insert into public.games (id, name, score_unit, lower_is_better, requires_character) values
  ('reflexe', 'Réflexe éclair', 'ms', true, true);

-- Le jeu de chaque jour. Sans ligne pour un jour, l'app fait tourner les jeux du catalogue.
create table public.daily_games (
  day date primary key,
  game_id text not null references public.games (id)
);

-- ---------------------------------------------------------------------------
-- Personnages : débloqués après N jours réussis. Photo dans le bucket « characters ».
-- ---------------------------------------------------------------------------
create table public.characters (
  id serial primary key,
  name text not null,
  photo_path text,                -- chemin dans le bucket storage « characters »
  unlock_after_days int not null default 0 check (unlock_after_days >= 0),
  sort_order int not null default 0
);

-- ---------------------------------------------------------------------------
-- Scores : une ligne par partie. Rejouer = nouvelle ligne ; le classement garde la meilleure.
-- ---------------------------------------------------------------------------
create table public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  day date not null,
  game_id text not null references public.games (id),
  value numeric not null,
  won boolean not null default false,
  character_id int references public.characters (id),
  created_at timestamptz not null default now()
);

create index scores_day_game_idx on public.scores (day, game_id);
create index scores_user_idx on public.scores (user_id, day);

-- Une partie ne peut être enregistrée que pour le jour en cours (heure de Paris).
create function public.scores_check_day()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.day <> (now() at time zone 'Europe/Paris')::date then
    raise exception 'Seul le jeu du jour peut être enregistré';
  end if;
  return new;
end;
$$;

create trigger scores_check_day
  before insert on public.scores
  for each row execute function public.scores_check_day();

-- Top 10 d'une journée : meilleur score de chaque joueur, trié selon le jeu.
create function public.leaderboard(p_day date, p_limit int default 10)
returns table (rank bigint, user_id uuid, pseudo text, value numeric, game_id text)
language sql
stable
security definer
set search_path = ''
as $$
  with game as (
    select g.id, g.lower_is_better
    from public.games g
    join public.scores s on s.game_id = g.id and s.day = p_day
    limit 1
  ),
  best as (
    select distinct on (s.user_id)
      s.user_id, s.value, s.game_id, s.created_at
    from public.scores s, game
    where s.day = p_day and s.game_id = game.id
    order by s.user_id,
      case when game.lower_is_better then s.value end asc,
      case when not game.lower_is_better then s.value end desc,
      s.created_at asc
  )
  select
    row_number() over (
      order by
        case when game.lower_is_better then b.value end asc,
        case when not game.lower_is_better then b.value end desc,
        b.created_at asc
    ) as rank,
    b.user_id, p.pseudo, b.value, b.game_id
  from best b
  join public.profiles p on p.id = b.user_id
  cross join game
  order by rank
  limit least(p_limit, 50);
$$;

-- Jours réussis du joueur connecté (pour le calendrier et les déblocages).
create view public.my_won_days
with (security_invoker = true)
as
  select distinct day
  from public.scores
  where user_id = auth.uid() and won;

-- ---------------------------------------------------------------------------
-- Verrouillage après 3 codes erronés (15 minutes).
-- ---------------------------------------------------------------------------
create table public.login_attempts (
  pseudo text primary key,
  failed_count int not null default 0,
  locked_until timestamptz
);

-- État du verrou pour un pseudo (appelable sans être connecté).
create function public.login_status(p_pseudo text)
returns table (locked_until timestamptz, remaining int)
language sql
stable
security definer
set search_path = ''
as $$
  select
    case when a.locked_until > now() then a.locked_until end,
    case when a.locked_until > now() then 0 else 3 - coalesce(a.failed_count, 0) end
  from (select 1) x
  left join public.login_attempts a on a.pseudo = lower(p_pseudo);
$$;

-- Signale un code erroné ; au 3e, verrouille 15 minutes.
create function public.report_login_failure(p_pseudo text)
returns table (locked_until timestamptz, remaining int)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.login_attempts;
begin
  insert into public.login_attempts as a (pseudo, failed_count)
  values (lower(p_pseudo), 1)
  on conflict (pseudo) do update
    set failed_count = case when a.locked_until is not null and a.locked_until <= now() then 1 else a.failed_count + 1 end,
        locked_until = case when a.locked_until is not null and a.locked_until <= now() then null else a.locked_until end
  returning * into v;

  if v.failed_count >= 3 then
    update public.login_attempts
      set locked_until = now() + interval '15 minutes', failed_count = 0
      where pseudo = v.pseudo
      returning * into v;
  end if;

  return query select
    case when v.locked_until > now() then v.locked_until end,
    case when v.locked_until > now() then 0 else 3 - v.failed_count end;
end;
$$;

-- Remet le compteur à zéro après une connexion réussie (joueur connecté uniquement).
create function public.report_login_success()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.login_attempts
  where pseudo = (select pseudo from public.profiles where id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Sécurité au niveau des lignes
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.daily_games enable row level security;
alter table public.characters enable row level security;
alter table public.scores enable row level security;
alter table public.login_attempts enable row level security; -- aucune politique : accès via fonctions seulement

create policy "profils lisibles par tous" on public.profiles for select using (true);
create policy "catalogue lisible" on public.games for select using (true);
create policy "jeux du jour lisibles" on public.daily_games for select using (true);
create policy "personnages lisibles" on public.characters for select using (true);
create policy "mes scores lisibles" on public.scores for select to authenticated using (user_id = auth.uid());
create policy "j'enregistre mes scores" on public.scores for insert to authenticated with check (user_id = auth.uid());

revoke all on function public.report_login_success() from anon;
grant execute on function public.login_status(text) to anon, authenticated;
grant execute on function public.report_login_failure(text) to anon, authenticated;
grant execute on function public.leaderboard(date, int) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Photos des personnages : bucket public en lecture, écriture réservée au tableau de bord.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('characters', 'characters', true)
on conflict (id) do nothing;
