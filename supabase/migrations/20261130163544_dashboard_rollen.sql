create function public.ist_team()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = (select auth.uid())
  );
$$;

create function public.ist_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke execute on function public.ist_team() from public, anon;
revoke execute on function public.ist_admin() from public, anon;
grant execute on function public.ist_team() to authenticated;
grant execute on function public.ist_admin() to authenticated;

alter table public.leads
  add column nachname text,
  add column utm_source text,
  add column utm_campaign text,
  add column utm_content text,
  add column herkunft text not null default 'quiz'
    check (herkunft in ('quiz', 'import-2026-10'));

create index leads_utm_content_idx on public.leads (utm_content);

create policy "leads: Team darf lesen"
  on public.leads for select
  to authenticated
  using ((select public.ist_team()));

alter table public.termine
  add column teilnahme text check (teilnahme in ('stattgefunden', 'nicht_erschienen')),
  add column herkunft text not null default 'calendly'
    check (herkunft in ('calendly', 'import-2026-10'));

create policy "termine: Team darf lesen"
  on public.termine for select
  to authenticated
  using ((select public.ist_team()));

create table public.anzeigen (
  anzeige_id text primary key,
  name text not null,
  format text not null,
  utm_content text not null unique,
  ausgaben_eur numeric(10, 2) not null check (ausgaben_eur >= 0),
  leads_laut_meta integer not null check (leads_laut_meta >= 0),
  zeitraum text not null
);

alter table public.anzeigen enable row level security;

create policy "anzeigen: nur Admin"
  on public.anzeigen for select
  to authenticated
  using ((select public.ist_admin()));

create table public.verkaeufe (
  id uuid primary key default gen_random_uuid(),
  datum date not null,
  kunde text not null,
  email text not null,
  produkt text not null,
  preis_eur numeric(10, 2) not null check (preis_eur >= 0),
  zahlungsart text not null,
  bezahlt_eur numeric(10, 2) not null check (bezahlt_eur >= 0),
  lead_id uuid references public.leads (id) on delete set null,
  herkunft text not null default 'import-2026-10',
  unique (email, datum, produkt)
);

create index verkaeufe_lead_id_idx on public.verkaeufe (lead_id);

alter table public.verkaeufe enable row level security;

create policy "verkaeufe: nur Admin"
  on public.verkaeufe for select
  to authenticated
  using ((select public.ist_admin()));

revoke insert, update, delete, truncate on public.anzeigen from anon, authenticated;
revoke insert, update, delete, truncate on public.verkaeufe from anon, authenticated;
revoke all on public.anzeigen from anon;
revoke all on public.verkaeufe from anon;
