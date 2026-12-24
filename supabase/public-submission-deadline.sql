-- À exécuter une fois dans le SQL Editor Supabase.
-- Met la date limite au 24 décembre 2026 à 23h59 (heure du Bénin)
-- et permet à la page d'accueil de lire cette valeur.

update public.challenge_settings
set submission_deadline = '2026-12-24 23:59:59+01'
where edition = '2026'
  and (
    submission_deadline is null
    or submission_deadline = '2026-12-23 23:59:59+01'
    or submission_deadline = '2026-12-23T22:59:59.000Z'
  );

grant usage on schema public to anon;
grant select on table public.challenge_settings to anon;

drop policy if exists "Lecture publique de la date limite" on public.challenge_settings;
create policy "Lecture publique de la date limite"
  on public.challenge_settings for select
  using (true);

create or replace function public.public_submission_deadline()
returns timestamptz
language sql
stable
security definer
set search_path = public
as $$
  select submission_deadline
  from public.challenge_settings
  where edition = '2026'
$$;

grant execute on function public.public_submission_deadline() to anon, authenticated, service_role;
