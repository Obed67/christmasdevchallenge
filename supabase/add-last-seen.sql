-- À exécuter une fois dans le SQL Editor si le schéma du challenge est déjà en place.

alter table public.profiles add column if not exists last_seen_at timestamptz;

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
