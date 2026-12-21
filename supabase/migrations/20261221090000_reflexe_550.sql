-- Réflexe éclair : objectif assoupli de 450 à 550 ms de moyenne (src/games/reflexe/def.ts).
-- Les parties déjà jouées sont réévaluées avec la nouvelle règle (jours réussis, personnages débloqués).
update public.scores set won = true where game_id = 'reflexe' and not won and value <= 550;
