-- Nouveaux mini-jeux du catalogue (voir src/games/registry.ts).
insert into public.games (id, name, score_unit, lower_is_better, requires_character) values
  ('calcul',  'Calcul mental',    'ms',  true,  false),
  ('attrape', 'Attrape-perso',    'pts', false, true),
  ('penalty', 'Tir au but',       'buts', false, true),
  ('mots',    'Mots liés',        'tuiles', false, false)
on conflict (id) do update
  set name = excluded.name, score_unit = excluded.score_unit,
      lower_is_better = excluded.lower_is_better, requires_character = excluded.requires_character;
