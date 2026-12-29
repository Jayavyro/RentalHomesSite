-- Google Analytics now covers visitor tracking.
drop table public.sessions;
alter table public.leads alter column session_id drop not null;
