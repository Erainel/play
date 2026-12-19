-- Pierrot et Rosy remplacent les deux premiers personnages de démonstration, débloqués d'office.
-- « app:… » désigne une photo livrée avec l'app (public/characters), voir characterPhoto() dans src/lib/data.ts.
update public.characters set name = 'Pierrot', photo_path = 'app:pierrot.webp', unlock_after_days = 0, sort_order = 1 where id = 1;
update public.characters set name = 'Rosy',    photo_path = 'app:rosy.webp',    unlock_after_days = 0, sort_order = 2 where id = 2;
update public.characters set unlock_after_days = 2 where id = 3;
