-- Nouveaux mini-jeux : Fléchettes et Trois indices (voir src/games/registry.ts).
insert into public.games (id, name, score_unit, lower_is_better, requires_character) values
  ('flechettes', 'Fléchettes',    'pts', false, false),
  ('indices',    'Trois indices', 'pts', false, true)
on conflict (id) do update
  set name = excluded.name, score_unit = excluded.score_unit,
      lower_is_better = excluded.lower_is_better, requires_character = excluded.requires_character;
