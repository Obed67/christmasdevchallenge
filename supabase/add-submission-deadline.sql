-- À exécuter une fois dans le SQL Editor si le schéma du challenge est déjà en place.

alter table public.challenge_settings
  add column if not exists submission_deadline timestamptz;

update public.challenge_settings
set submission_deadline = '2026-12-24 23:59:59+01'
where edition = '2026'
  and (
    submission_deadline is null
    or submission_deadline = '2026-12-23 23:59:59+01'
  );

drop policy if exists "Participant crée sa soumission" on public.submissions;
create policy "Participant crée sa soumission"
  on public.submissions for insert
  with check (
    participant_id = auth.uid()
    and public.current_user_role() in ('participant', 'admin')
    and (
      public.current_user_role() = 'admin'
      or exists (
        select 1
        from public.challenge_settings
        where edition = '2026'
          and (submission_deadline is null or now() <= submission_deadline)
      )
    )
  );

drop policy if exists "Participant modifie sa soumission ou admin" on public.submissions;
create policy "Participant modifie sa soumission ou admin"
  on public.submissions for update
  using (participant_id = auth.uid() or public.current_user_role() = 'admin')
  with check (
    public.current_user_role() = 'admin'
    or (
      participant_id = auth.uid()
      and exists (
        select 1
        from public.challenge_settings
        where edition = '2026'
          and (submission_deadline is null or now() <= submission_deadline)
      )
    )
  );
