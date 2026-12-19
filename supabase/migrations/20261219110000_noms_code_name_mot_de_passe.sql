-- Nouveaux noms : « Mots liés » devient « Code Name », « Trois indices » devient « Mot de passe ».
update public.games set name = 'Code Name' where id = 'mots';
update public.games set name = 'Mot de passe' where id = 'indices';
