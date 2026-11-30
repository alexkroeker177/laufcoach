create type public.termin_status as enum ('aktiv', 'abgesagt', 'umgebucht');

create table public.termine (
  id uuid primary key default gen_random_uuid(),
  invitee_uri text not null unique,
  event_uri text not null,
  event_typ_uri text,
  event_name text not null,
  start_zeit timestamptz not null,
  end_zeit timestamptz not null,
  name text not null,
  email text not null,
  antwort text,
  utm_source text,
  utm_campaign text,
  utm_content text,
  quelle text generated always as (coalesce(utm_source, 'organisch')) stored,
  status public.termin_status not null,
  abgesagt_von text,
  absagegrund text,
  alter_invitee_uri text,
  neuer_invitee_uri text,
  lead_id uuid references public.leads (id) on delete set null,
  calendly_erstellt_am timestamptz,
  erstellt_am timestamptz not null default now(),
  aktualisiert_am timestamptz not null default now(),
  check (end_zeit > start_zeit)
);

create index termine_lead_id_idx on public.termine (lead_id);
create index termine_email_idx on public.termine (email);
create index termine_start_zeit_idx on public.termine (start_zeit desc);
create index leads_email_idx on public.leads (email, created_at);

alter table public.termine enable row level security;

create function public.calendly_termin_speichern(
  p_invitee_uri text,
  p_event_uri text,
  p_event_typ_uri text,
  p_event_name text,
  p_start_zeit timestamptz,
  p_end_zeit timestamptz,
  p_name text,
  p_email text,
  p_antwort text,
  p_utm_source text,
  p_utm_campaign text,
  p_utm_content text,
  p_status public.termin_status,
  p_abgesagt_von text,
  p_absagegrund text,
  p_alter_invitee_uri text,
  p_neuer_invitee_uri text,
  p_calendly_erstellt_am timestamptz
)
returns public.termin_status
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
  v_lead_id uuid;
  v_status public.termin_status;
begin
  select l.id into v_lead_id
  from public.leads l
  where l.email = v_email
  order by l.created_at asc
  limit 1;

  insert into public.termine as t (
    invitee_uri, event_uri, event_typ_uri, event_name, start_zeit, end_zeit,
    name, email, antwort, utm_source, utm_campaign, utm_content, status,
    abgesagt_von, absagegrund, alter_invitee_uri, neuer_invitee_uri,
    lead_id, calendly_erstellt_am
  )
  values (
    p_invitee_uri, p_event_uri, p_event_typ_uri, p_event_name, p_start_zeit, p_end_zeit,
    p_name, v_email, p_antwort, p_utm_source, p_utm_campaign, p_utm_content, p_status,
    p_abgesagt_von, p_absagegrund, p_alter_invitee_uri, p_neuer_invitee_uri,
    v_lead_id, p_calendly_erstellt_am
  )
  on conflict (invitee_uri) do update set
    status = case when t.status = 'aktiv' then excluded.status else t.status end,
    event_typ_uri = coalesce(t.event_typ_uri, excluded.event_typ_uri),
    antwort = coalesce(t.antwort, excluded.antwort),
    abgesagt_von = coalesce(t.abgesagt_von, excluded.abgesagt_von),
    absagegrund = coalesce(t.absagegrund, excluded.absagegrund),
    alter_invitee_uri = coalesce(t.alter_invitee_uri, excluded.alter_invitee_uri),
    neuer_invitee_uri = coalesce(t.neuer_invitee_uri, excluded.neuer_invitee_uri),
    lead_id = coalesce(t.lead_id, excluded.lead_id),
    aktualisiert_am = now()
  returning t.status into v_status;

  return v_status;
end;
$$;

revoke execute on function public.calendly_termin_speichern(
  text, text, text, text, timestamptz, timestamptz, text, text, text,
  text, text, text, public.termin_status, text, text, text, text, timestamptz
) from public, anon, authenticated;

grant execute on function public.calendly_termin_speichern(
  text, text, text, text, timestamptz, timestamptz, text, text, text,
  text, text, text, public.termin_status, text, text, text, text, timestamptz
) to service_role;
