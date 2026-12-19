-- Nouveau mini-jeu : Memory (nombre de cartes retournées, le plus petit gagne).
insert into public.games (id, name, score_unit, lower_is_better, requires_character) values
  ('memory', 'Memory', 'retournements', true, false)
on conflict (id) do update
  set name = excluded.name, score_unit = excluded.score_unit,
      lower_is_better = excluded.lower_is_better, requires_character = excluded.requires_character;
