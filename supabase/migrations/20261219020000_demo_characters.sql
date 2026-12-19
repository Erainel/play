-- Personnages de démonstration (sans photo), en attendant les vrais personnages et leurs photos.
-- Mêmes noms et paliers que src/lib/demoCharacters.ts (mode local).
insert into public.characters (id, name, unlock_after_days, sort_order) values
  (1, 'Aurore',   0,  1),
  (2, 'Basile',   0,  2),
  (3, 'Capucine', 0,  3),
  (4, 'Dorian',   3,  4),
  (5, 'Elsa',     5,  5),
  (6, 'Félix',    7,  6),
  (7, 'Gaïa',     10, 7),
  (8, 'Hugo',     14, 8)
on conflict (id) do nothing;
select setval(pg_get_serial_sequence('public.characters', 'id'), greatest((select max(id) from public.characters), 1));
