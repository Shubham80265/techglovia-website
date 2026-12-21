-- Add private candidate application tracking without exposing candidate PII.
alter table public.candidates
  add column if not exists application_ref text,
  add column if not exists tracking_token_hash text,
  add column if not exists application_status text not null default 'Received',
  add column if not exists status_updated_at timestamptz not null default now();

alter table public.candidates
  drop constraint if exists candidates_application_status_check;
alter table public.candidates
  add constraint candidates_application_status_check
  check (application_status in ('Received','Under Review','Shortlisted','Interview','Selected','Not Selected'));

create unique index if not exists candidates_application_ref_unique
  on public.candidates(application_ref)
  where application_ref is not null;
create index if not exists candidates_application_status_created_idx
  on public.candidates(application_status, created_at desc);

create or replace function public.track_candidate_application(
  p_reference text,
  p_access_code text
)
returns table (
  application_ref text,
  application_status text,
  status_updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
set row_security = 'off'
as $$
  select c.application_ref, c.application_status, c.status_updated_at
  from public.candidates c
  where c.application_ref = upper(trim(coalesce(p_reference, '')))
    and c.tracking_token_hash = encode(sha256(convert_to(upper(trim(coalesce(p_access_code, ''))), 'UTF8')), 'hex')
    and length(trim(coalesce(p_reference, ''))) between 8 and 64
    and length(trim(coalesce(p_access_code, ''))) = 32
  limit 1;
$$;

revoke all on function public.track_candidate_application(text,text) from public;
grant execute on function public.track_candidate_application(text,text) to anon, authenticated;
