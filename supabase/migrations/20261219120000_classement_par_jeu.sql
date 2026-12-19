-- 1. Classement d'un jour pour UN jeu précis : le jeu du jour.
--    (L'ancienne version prenait le premier jeu ayant des scores ce jour-là : si le jeu du jour avait
--    changé en cours de journée, elle pouvait afficher les scores d'un autre jeu.)
create or replace function public.leaderboard(p_day date, p_game_id text, p_limit int default 10)
returns table (rank bigint, user_id uuid, pseudo text, value numeric, game_id text)
language sql
stable
security definer
set search_path = ''
as $$
  with game as (
    select g.id, g.lower_is_better from public.games g where g.id = p_game_id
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
grant execute on function public.leaderboard(date, text, int) to anon, authenticated;

-- 2. Jeu du jour figé : la première fois qu'un jour (passé ou présent) est demandé, le jeu proposé par
--    l'app (rotation) est enregistré dans daily_games et ne change plus, même si on ajoute des jeux ensuite.
--    Les jours futurs ne sont pas figés.
create or replace function public.daily_game(p_day date, p_fallback text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v text;
begin
  select game_id into v from public.daily_games where day = p_day;
  if v is not null then return v; end if;
  if not exists (select 1 from public.games where id = p_fallback) then return null; end if;
  if p_day <= (now() at time zone 'Europe/Paris')::date then
    insert into public.daily_games (day, game_id) values (p_day, p_fallback) on conflict (day) do nothing;
    select game_id into v from public.daily_games where day = p_day;
    return v;
  end if;
  return p_fallback;
end;
$$;
revoke execute on function public.daily_game(date, text) from public;
grant execute on function public.daily_game(date, text) to anon, authenticated;

-- 3. Aujourd'hui (19 décembre 2026), le jeu du jour affiché est le Memory.
insert into public.daily_games (day, game_id) values ('2026-12-19', 'memory') on conflict (day) do nothing;
