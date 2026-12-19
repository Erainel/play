-- Personnages à débloquer : Isa (avec photo), puis Audrey, Rom et Thérèse (photos à venir).
-- Les personnages de démonstration restants sont retirés.
update public.characters set name = 'Isa',     photo_path = 'app:isa.webp', unlock_after_days = 2, sort_order = 3 where id = 3;
update public.characters set name = 'Audrey',  photo_path = null,           unlock_after_days = 3, sort_order = 4 where id = 4;
update public.characters set name = 'Rom',     photo_path = null,           unlock_after_days = 5, sort_order = 5 where id = 5;
update public.characters set name = 'Thérèse', photo_path = null,           unlock_after_days = 7, sort_order = 6 where id = 6;
delete from public.characters where id in (7, 8);
