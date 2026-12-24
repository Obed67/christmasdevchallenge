-- À exécuter une fois dans le SQL Editor Supabase.
-- Aucun critère n'est verrouillé : tous peuvent être gérés comme les autres.

update public.criteria
set is_default = false
where is_default = true;
