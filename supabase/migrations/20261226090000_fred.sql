-- Nouveau personnage à débloquer : Fred (photo livrée avec l'app : public/characters/).
insert into public.characters (id, name, photo_path, unlock_after_days, sort_order)
values (7, 'Fred', 'app:fred.webp', 10, 7)
on conflict (id) do update set name = excluded.name, photo_path = excluded.photo_path,
  unlock_after_days = excluded.unlock_after_days, sort_order = excluded.sort_order;
-- La séquence d'identifiants suit les insertions explicites.
select setval(pg_get_serial_sequence('public.characters', 'id'), greatest(7, (select max(id) from public.characters)));
