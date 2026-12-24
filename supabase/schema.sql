-- Christmas Dev Challenge 2026 — Schéma Supabase & politiques RLS
-- À exécuter dans le SQL Editor de votre projet Supabase.

create extension if not exists "pgcrypto";

-- 1. Profils utilisateurs (rôles : admin, jury, participant)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role text not null default 'participant' check (role in ('admin', 'jury', 'participant')),
  specialty text,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists last_seen_at timestamptz;

-- 2. Invitations jury (uniquement créées par un admin)
create table if not exists public.jury_invitations (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null unique,
  specialty text,
  status text not null default 'invite' check (status in ('invite', 'actif')),
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Soumissions des participants (1 soumission par participant pour l'édition 2026)
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null unique references public.profiles (id) on delete cascade,
  project_title text not null,
  description text default '',
  live_url text not null,
  github_url text not null,
  stack text[] not null default '{}',
  status text not null default 'soumis' check (status in ('soumis', 'en_evaluation', 'evalue')),
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Critères d'évaluation (extensibles par l'admin)
create table if not exists public.criteria (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  max_score integer not null default 20 check (max_score > 0 and max_score <= 100),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

insert into public.criteria (name, description, max_score, is_default)
values
  ('Présentation du sapin', 'Qualité visuelle, mise en scène, ambiance et soin du rendu final.', 20, false),
  ('Créativité', 'Originalité du concept, interactions, animations ou approche 2D/3D.', 20, false),
  ('Ergonomie', 'Fluidité, lisibilité, accessibilité et confort sur mobile et desktop.', 20, false)
on conflict (name) do nothing;

update public.criteria
set is_default = false
where is_default = true;

-- 5. Évaluations du jury
create table if not exists public.evaluations (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions (id) on delete cascade,
  jury_id uuid not null references public.profiles (id) on delete cascade,
  scores jsonb not null default '{}'::jsonb,
  comment text not null default '',
  status text not null default 'brouillon' check (status in ('brouillon', 'soumise')),
  updated_at timestamptz not null default now(),
  unique (submission_id, jury_id)
);

-- 6. Paramètres globaux de l'édition
create table if not exists public.challenge_settings (
  edition text primary key default '2026',
  results_published boolean not null default false,
  submission_deadline timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.challenge_settings
  add column if not exists submission_deadline timestamptz;

insert into public.challenge_settings (edition, results_published, submission_deadline)
values ('2026', false, '2026-12-24 23:59:59+01')
on conflict (edition) do nothing;

update public.challenge_settings
set submission_deadline = '2026-12-24 23:59:59+01'
where edition = '2026'
  and (
    submission_deadline is null
    or submission_deadline = '2026-12-23 23:59:59+01'
  );

-- Helper RLS pour lire le rôle courant
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Dernière connexion Auth, lisible uniquement par un administrateur
create or replace function public.admin_last_sign_ins()
returns table (user_id uuid, last_sign_in_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select users.id, users.last_sign_in_at
  from auth.users as users
  where public.current_user_role() = 'admin';
$$;

grant execute on function public.admin_last_sign_ins() to authenticated;

-- Trigger automatique à la création d'un utilisateur Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  invited_role text;
begin
  -- Seules les invitations créées par un admin (ou app_metadata.role) attribuent 'jury' ou 'admin'.
  -- Une inscription classique crée toujours un 'participant'.
  if exists (select 1 from public.jury_invitations where lower(email) = lower(new.email)) then
    invited_role := 'jury';
    update public.jury_invitations set status = 'actif' where lower(email) = lower(new.email);
  elsif new.raw_app_meta_data ->> 'role' in ('admin', 'jury') then
    invited_role := new.raw_app_meta_data ->> 'role';
  else
    invited_role := 'participant';
  end if;

  insert into public.profiles (id, full_name, email, role, specialty)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    invited_role,
    new.raw_user_meta_data ->> 'specialty'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Profils des comptes déjà créés avant l'exécution de ce script
insert into public.profiles (id, full_name, email, role, specialty)
select
  users.id,
  coalesce(users.raw_user_meta_data ->> 'full_name', split_part(users.email, '@', 1)),
  users.email,
  case
    when exists (
      select 1 from public.jury_invitations invitations
      where lower(invitations.email) = lower(users.email)
    ) then 'jury'
    when users.raw_app_meta_data ->> 'role' in ('admin', 'jury') then users.raw_app_meta_data ->> 'role'
    else 'participant'
  end,
  users.raw_user_meta_data ->> 'specialty'
from auth.users as users
where users.email is not null
on conflict (id) do nothing;

-- Activation RLS
alter table public.profiles enable row level security;
alter table public.jury_invitations enable row level security;
alter table public.submissions enable row level security;
alter table public.criteria enable row level security;
alter table public.evaluations enable row level security;
alter table public.challenge_settings enable row level security;

-- Politiques : profiles
drop policy if exists "Lecture profil soi-même ou admin/jury" on public.profiles;
create policy "Lecture profil soi-même ou admin/jury"
  on public.profiles for select
  using (
    auth.uid() = id
    or public.current_user_role() in ('admin', 'jury')
    or exists (
      select 1 from public.challenge_settings
      where edition = '2026' and results_published = true
    )
  );

drop policy if exists "Création profil soi-même" on public.profiles;
create policy "Création profil soi-même"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'participant');

drop policy if exists "Mise à jour profil soi-même ou admin" on public.profiles;
create policy "Mise à jour profil soi-même ou admin"
  on public.profiles for update
  using (auth.uid() = id or public.current_user_role() = 'admin')
  with check (
    public.current_user_role() = 'admin'
    or (auth.uid() = id and role = public.current_user_role())
  );

drop policy if exists "Admin supprime les profils" on public.profiles;
create policy "Admin supprime les profils"
  on public.profiles for delete
  using (public.current_user_role() = 'admin' and id <> auth.uid());

-- Politiques : jury_invitations (admin uniquement)
drop policy if exists "Admin gère les invitations jury" on public.jury_invitations;
create policy "Admin gère les invitations jury"
  on public.jury_invitations for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Politiques : submissions
drop policy if exists "Lecture soumissions : admin, jury ou propriétaire" on public.submissions;
create policy "Lecture soumissions : admin, jury ou propriétaire"
  on public.submissions for select
  using (
    participant_id = auth.uid()
    or public.current_user_role() in ('admin', 'jury')
    or exists (select 1 from public.challenge_settings where edition = '2026' and results_published = true)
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

drop policy if exists "Admin supprime les soumissions" on public.submissions;
create policy "Admin supprime les soumissions"
  on public.submissions for delete
  using (public.current_user_role() = 'admin');

-- Politiques : criteria
drop policy if exists "Lecture critères pour tous les connectés" on public.criteria;
create policy "Lecture critères pour tous les connectés"
  on public.criteria for select
  using (auth.uid() is not null);

drop policy if exists "Admin gère les critères" on public.criteria;
create policy "Admin gère les critères"
  on public.criteria for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Politiques : evaluations
drop policy if exists "Lecture évaluations : admin, jury ou résultats publiés" on public.evaluations;
create policy "Lecture évaluations : admin, jury ou résultats publiés"
  on public.evaluations for select
  using (
    jury_id = auth.uid()
    or public.current_user_role() in ('admin', 'jury')
    or exists (select 1 from public.challenge_settings where edition = '2026' and results_published = true)
  );

drop policy if exists "Jury ou admin crée/modifie ses évaluations" on public.evaluations;
create policy "Jury ou admin crée/modifie ses évaluations"
  on public.evaluations for all
  using (jury_id = auth.uid() or public.current_user_role() = 'admin')
  with check (
    (jury_id = auth.uid() and public.current_user_role() in ('jury', 'admin'))
    or public.current_user_role() = 'admin'
  );

-- Politiques : challenge_settings
drop policy if exists "Lecture paramètres pour tous les connectés" on public.challenge_settings;
create policy "Lecture paramètres pour tous les connectés"
  on public.challenge_settings for select
  using (auth.uid() is not null);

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

drop policy if exists "Admin modifie les paramètres" on public.challenge_settings;
create policy "Admin modifie les paramètres"
  on public.challenge_settings for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Droits Data API : sans GRANT, même service_role reçoit 42501.
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on table public.profiles to authenticated, service_role;
grant select, insert, update, delete on table public.jury_invitations to authenticated, service_role;
grant select, insert, update, delete on table public.submissions to authenticated, service_role;
grant select, insert, update, delete on table public.criteria to authenticated, service_role;
grant select, insert, update, delete on table public.evaluations to authenticated, service_role;
grant select, insert, update, delete on table public.challenge_settings to authenticated, service_role;
grant select on table public.challenge_settings to anon;

grant execute on function public.current_user_role() to authenticated, service_role;
grant execute on function public.public_submission_deadline() to anon, authenticated, service_role;
grant execute on function public.admin_last_sign_ins() to authenticated;

-- Après exécution, promeus ton compte administrateur :
-- update public.profiles set role = 'admin' where lower(email) = lower('TON_EMAIL');
