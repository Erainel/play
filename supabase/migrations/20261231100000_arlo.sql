-- Nouveau personnage à débloquer : Arlo, 3 jours après Fred (photo livrée avec l'app : public/characters/).
insert into public.characters (id, name, photo_path, unlock_after_days, sort_order)
values (8, 'Arlo', 'app:arlo.webp', 13, 8)
on conflict (id) do update set name = excluded.name, photo_path = excluded.photo_path,
  unlock_after_days = excluded.unlock_after_days, sort_order = excluded.sort_order;
select setval(pg_get_serial_sequence('public.characters', 'id'), greatest(8, (select max(id) from public.characters)));
