-- Nouveaux mini-jeux : Home run de Noël, Empilage de cadeaux, Photo de groupe (le plus grand score gagne).
insert into public.games (id, name, score_unit, lower_is_better, requires_character) values
  ('homerun',  'Home run de Noël',    'm',       false, true),
  ('empilage', 'Empilage de cadeaux', 'paquets', false, false),
  ('photo',    'Photo de groupe',     'visages', false, false)
on conflict (id) do update
  set name = excluded.name, score_unit = excluded.score_unit,
      lower_is_better = excluded.lower_is_better, requires_character = excluded.requires_character;
