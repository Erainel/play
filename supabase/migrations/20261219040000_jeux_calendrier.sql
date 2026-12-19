-- Mini-jeux repris du calendrier de l'avent (voir src/games/registry.ts).
insert into public.games (id, name, score_unit, lower_is_better, requires_character) values
  ('boules', 'Bataille de boules de neige', 'pts', false, true),
  ('drive',  'Le Drive du Père Noël',       'm',   false, true),
  ('toits',  'La Tournée des toits',        'pts', false, true)
on conflict (id) do update
  set name = excluded.name, score_unit = excluded.score_unit,
      lower_is_better = excluded.lower_is_better, requires_character = excluded.requires_character;
