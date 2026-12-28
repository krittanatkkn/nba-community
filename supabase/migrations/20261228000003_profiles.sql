-- Public profiles and private roles. Email stays in auth.users and is never copied here.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (
    char_length(display_name) between 1 and 40
    and display_name = btrim(display_name)
    and display_name !~ '[[:cntrl:]]'
  ),
  favourite_team_id bigint references public.teams (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_favourite_team_id_idx on public.profiles (favourite_team_id);

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('moderator')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
revoke all on public.profiles, public.user_roles from anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant update (handle, display_name, favourite_team_id) on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select, insert, update, delete on public.profiles, public.user_roles to service_role;

create policy "Anyone can read profiles"
on public.profiles for select to anon, authenticated
using (true);

create policy "Members can update their own profile"
on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Members can see their own roles"
on public.user_roles for select to authenticated
using ((select auth.uid()) = user_id);

create function private.is_moderator() returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'moderator'
  )
$$;
revoke execute on function private.is_moderator() from public;
grant execute on function private.is_moderator() to authenticated;

-- Moderators can see whether the sync is healthy.
grant select on public.sync_runs to authenticated;
create policy "Moderators can read the sync log"
on public.sync_runs for select to authenticated
using ((select private.is_moderator()));

create function private.touch_profile() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;
create trigger profiles_touch before update on public.profiles
for each row execute function private.touch_profile();

-- New members get a random handle. Nothing is taken from the email or provider.
create function private.create_profile() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, handle, display_name)
  values (new.id, 'fan_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), 'New fan');
  return new;
end
$$;
revoke execute on function private.create_profile() from public;
create trigger create_profile_for_new_user after insert on auth.users
for each row execute function private.create_profile();
