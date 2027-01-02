-- TechGlovia current Supabase bootstrap schema.
-- Use this for a fresh project. It reflects the no-login candidate submission flow.
-- Never expose a Supabase service-role key in browser code.
-- Resume uploads are anonymous INSERT-only into a private bucket; administrators alone can read them.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('IT','Non-IT','Other')),
  location text,
  country text not null default 'Canada',
  employment_type text default 'Full-time',
  description text,
  requirements jsonb not null default '[]'::jsonb,
  skills jsonb not null default '[]'::jsonb,
  source_key text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text not null,
  location text not null,
  country text not null,
  recruitment_area text not null,
  experience text,
  desired_role text,
  work_authorization text,
  resume_path text not null,
  consent_at timestamptz not null,
  application_ref text,
  tracking_token_hash text,
  application_status text not null default 'Received'
    check (application_status in ('Received','Under Review','Shortlisted','Interview','Selected','Not Selected')),
  status_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.employer_enquiries (
  id uuid primary key default gen_random_uuid(),
  contact_name text not null,
  company_name text not null,
  email text not null,
  phone text,
  country text not null,
  hiring_type text,
  roles text not null,
  details text not null,
  consent_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null unique,
  device text,
  browser text,
  os text,
  user_agent text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id)
);

create table if not exists public.admin_audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists jobs_active_created_idx on public.jobs(is_active, created_at desc);
create unique index if not exists jobs_source_key_unique on public.jobs(source_key) where source_key is not null;
create index if not exists candidates_created_idx on public.candidates(created_at desc);
create unique index if not exists candidates_application_ref_unique on public.candidates(application_ref) where application_ref is not null;
create index if not exists candidates_application_status_created_idx on public.candidates(application_status, created_at desc);
create index if not exists admin_sessions_user_id_idx on public.admin_sessions(user_id);
create index if not exists admin_sessions_revoked_at_idx on public.admin_sessions(revoked_at) where revoked_at is null;
create index if not exists admin_audit_events_created_idx on public.admin_audit_events(created_at desc);
create index if not exists admin_audit_events_user_id_idx on public.admin_audit_events(user_id);
create index if not exists admin_sessions_revoked_by_idx on public.admin_sessions(revoked_by);

alter table public.jobs enable row level security;
alter table public.candidates enable row level security;
alter table public.employer_enquiries enable row level security;
alter table public.admin_sessions enable row level security;
alter table public.admin_audit_events enable row level security;

create or replace function private.is_techglovia_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
set row_security = off
as $$
  select
    coalesce(((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin', false)
    and exists (
      select 1 from public.admin_sessions s
      where s.user_id = (select auth.uid())
        and s.session_id = (select auth.jwt() ->> 'session_id')
        and s.revoked_at is null
    );
$$;
revoke all on function private.is_techglovia_admin() from public;
grant execute on function private.is_techglovia_admin() to anon, authenticated;

-- Jobs: public visitors see only active listings; authorized administrators manage all listings.
drop policy if exists "Anyone can read active jobs" on public.jobs;
drop policy if exists "Admins manage jobs" on public.jobs;
drop policy if exists "Read active jobs or admins" on public.jobs;
drop policy if exists "Admins insert jobs" on public.jobs;
drop policy if exists "Admins update jobs" on public.jobs;
drop policy if exists "Admins delete jobs" on public.jobs;
create policy "Read active jobs or admins" on public.jobs
  for select to anon, authenticated
  using (is_active or private.is_techglovia_admin());
create policy "Admins insert jobs" on public.jobs
  for insert to authenticated with check (private.is_techglovia_admin());
create policy "Admins update jobs" on public.jobs
  for update to authenticated using (private.is_techglovia_admin())
  with check (private.is_techglovia_admin());
create policy "Admins delete jobs" on public.jobs
  for delete to authenticated using (private.is_techglovia_admin());

-- Candidates: no candidate account is created. Anonymous submissions can insert only unowned records.
drop policy if exists "Candidates read own profile" on public.candidates;
drop policy if exists "Candidates insert own profile" on public.candidates;
drop policy if exists "Candidates update own profile" on public.candidates;
drop policy if exists "Admins read candidates" on public.candidates;
drop policy if exists "Admins update candidates" on public.candidates;
drop policy if exists "Public candidate submissions" on public.candidates;
create policy "Public candidate submissions" on public.candidates
  for insert to anon, authenticated with check (user_id is null);
create policy "Admins read candidates" on public.candidates
  for select to authenticated using (private.is_techglovia_admin());
create policy "Admins update candidates" on public.candidates
  for update to authenticated using (private.is_techglovia_admin())
  with check (private.is_techglovia_admin());

-- Employer enquiry form: public INSERT only; administrators can review.
drop policy if exists "Public can submit employer enquiries" on public.employer_enquiries;
drop policy if exists "Admins review employer enquiries" on public.employer_enquiries;
create policy "Public can submit employer enquiries" on public.employer_enquiries
  for insert to anon, authenticated with check (true);
create policy "Admins review employer enquiries" on public.employer_enquiries
  for select to authenticated using (private.is_techglovia_admin());

-- Admin device sessions and audit trail.
drop policy if exists "Admin registers own device session" on public.admin_sessions;
drop policy if exists "Admin reads own session or all sessions" on public.admin_sessions;
drop policy if exists "Admin updates sessions" on public.admin_sessions;
create policy "Admin registers own device session" on public.admin_sessions
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and session_id = (select auth.jwt() ->> 'session_id')
    and coalesce(((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin', false)
  );
create policy "Admin reads own session or all sessions" on public.admin_sessions
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_techglovia_admin());
create policy "Admin updates sessions" on public.admin_sessions
  for update to authenticated
  using (
    private.is_techglovia_admin()
    or (user_id = (select auth.uid()) and session_id = (select auth.jwt() ->> 'session_id') and revoked_at is null)
  )
  with check (
    private.is_techglovia_admin()
    or (user_id = (select auth.uid()) and session_id = (select auth.jwt() ->> 'session_id'))
  );

drop policy if exists "Admin writes own audit events" on public.admin_audit_events;
drop policy if exists "Admin reads audit events" on public.admin_audit_events;
create policy "Admin writes own audit events" on public.admin_audit_events
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and session_id = (select auth.jwt() ->> 'session_id')
    and private.is_techglovia_admin()
  );
create policy "Admin reads audit events" on public.admin_audit_events
  for select to authenticated using (private.is_techglovia_admin());

grant select on public.jobs to anon, authenticated;
grant insert, update, delete on public.jobs to authenticated;
grant insert on public.candidates to anon, authenticated;
grant select, update on public.candidates to authenticated;
grant insert on public.employer_enquiries to anon, authenticated;
grant select on public.employer_enquiries to authenticated;
grant select, insert, update on public.admin_sessions to authenticated;
grant select, insert on public.admin_audit_events to authenticated;

-- Private resume bucket. Public users may upload only into submissions/; no public reads.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'candidate-resumes','candidate-resumes',false,5242880,
  array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do nothing;

drop policy if exists "Candidate uploads own resume" on storage.objects;
drop policy if exists "Candidate reads own resume or admin reads" on storage.objects;
drop policy if exists "Candidate updates own resume" on storage.objects;
drop policy if exists "Public candidate resume submissions" on storage.objects;
drop policy if exists "Admins read candidate resumes" on storage.objects;
create policy "Public candidate resume submissions" on storage.objects
  for insert to anon with check (
    bucket_id = 'candidate-resumes'
    and (storage.foldername(name))[1] = 'submissions'
  );
create policy "Admins read candidate resumes" on storage.objects
  for select to authenticated using (
    bucket_id = 'candidate-resumes' and private.is_techglovia_admin()
  );

-- Public tracking endpoint returns only reference/status/timestamp, never candidate PII.
-- SECURITY DEFINER is intentional so an anonymous applicant can verify their own high-entropy access code.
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
set row_security = off
as $$
  select c.application_ref, c.application_status, c.status_updated_at
  from public.candidates c
  where c.application_ref = upper(trim(p_reference))
    and c.tracking_token_hash = encode(extensions.digest(upper(trim(p_access_code)), 'sha256'), 'hex')
  limit 1;
$$;
revoke all on function public.track_candidate_application(text,text) from public;
grant execute on function public.track_candidate_application(text,text) to anon, authenticated;
