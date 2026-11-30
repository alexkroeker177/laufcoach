create schema if not exists privat;
revoke all on schema privat from public, anon;
grant usage on schema privat to authenticated;
alter function public.ist_team() set schema privat;
alter function public.ist_admin() set schema privat;
