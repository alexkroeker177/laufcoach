create type public.app_role as enum ('admin', 'employee');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'employee',
  display_name text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: eigenes Profil lesen"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  vorname text not null check (length(trim(vorname)) > 0),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  ziel text not null,
  laufstand text not null,
  zeit text not null,
  verletzungen text,
  laeufertyp text not null,
  newsletter boolean not null default false
);

create index leads_created_at_idx on public.leads (created_at desc);

alter table public.leads enable row level security;

create policy "leads: Funnel darf eintragen"
  on public.leads for insert
  to anon, authenticated
  with check (true);
