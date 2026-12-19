-- Nouveau mini-jeu : Kart des neiges (temps en ms, le plus court gagne).
insert into public.games (id, name, score_unit, lower_is_better, requires_character) values
  ('kart', 'Kart des neiges', 'ms', true, true)
on conflict (id) do update
  set name = excluded.name, score_unit = excluded.score_unit,
      lower_is_better = excluded.lower_is_better, requires_character = excluded.requires_character;
