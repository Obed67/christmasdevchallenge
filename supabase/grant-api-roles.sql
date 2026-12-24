-- À exécuter une fois dans le SQL Editor Supabase.
-- Sans ces GRANT, l'API renvoie 42501 permission denied, y compris pour service_role.

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on table public.profiles to authenticated, service_role;
grant select, insert, update, delete on table public.jury_invitations to authenticated, service_role;
grant select, insert, update, delete on table public.submissions to authenticated, service_role;
grant select, insert, update, delete on table public.criteria to authenticated, service_role;
grant select, insert, update, delete on table public.evaluations to authenticated, service_role;
grant select, insert, update, delete on table public.challenge_settings to authenticated, service_role;
grant select on table public.challenge_settings to anon;
grant execute on function public.public_submission_deadline() to anon, authenticated, service_role;

grant execute on function public.current_user_role() to authenticated, service_role;
grant execute on function public.admin_last_sign_ins() to authenticated;
