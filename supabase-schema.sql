-- Run this in Supabase SQL Editor before publishing.
create extension if not exists pgcrypto;

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('IT','Non-IT','Other')),
  location text,
  employment_type text default 'Full-time',
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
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

alter table public.jobs enable row level security;
alter table public.candidates enable row level security;
alter table public.employer_enquiries enable row level security;

-- Public visitors can see active job listings only.
drop policy if exists "Anyone can read active jobs" on public.jobs;
create policy "Anyone can read active jobs" on public.jobs for select using (is_active = true);
-- Admins are identified by app_metadata.role = 'admin'. Set this securely from Supabase Auth dashboard/server.
create or replace function public.is_techglovia_admin()
returns boolean language sql stable as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;
drop policy if exists "Admins manage jobs" on public.jobs;
create policy "Admins manage jobs" on public.jobs for all using (public.is_techglovia_admin()) with check (public.is_techglovia_admin());

-- A candidate can read their own profile; admins can review profiles.
drop policy if exists "Candidates read own profile" on public.candidates;
create policy "Candidates read own profile" on public.candidates for select using (auth.uid() = user_id or public.is_techglovia_admin());
drop policy if exists "Candidates insert own profile" on public.candidates;
create policy "Candidates insert own profile" on public.candidates for insert with check (auth.uid() = user_id);
drop policy if exists "Candidates update own profile" on public.candidates;
create policy "Candidates update own profile" on public.candidates for update using (auth.uid() = user_id or public.is_techglovia_admin()) with check (auth.uid() = user_id or public.is_techglovia_admin());

-- Employer enquiries are insert-only for the public; admins can review them.
drop policy if exists "Public can submit employer enquiries" on public.employer_enquiries;
create policy "Public can submit employer enquiries" on public.employer_enquiries for insert with check (true);
drop policy if exists "Admins review employer enquiries" on public.employer_enquiries;
create policy "Admins review employer enquiries" on public.employer_enquiries for select using (public.is_techglovia_admin());

-- Private resume bucket. Each candidate uploads only inside their own user-id folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('candidate-resumes', 'candidate-resumes', false, 5242880, array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;
drop policy if exists "Candidate uploads own resume" on storage.objects;
create policy "Candidate uploads own resume" on storage.objects for insert to authenticated
with check (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Candidate reads own resume or admin reads" on storage.objects;
create policy "Candidate reads own resume or admin reads" on storage.objects for select to authenticated
using (bucket_id = 'candidate-resumes' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_techglovia_admin()));
drop policy if exists "Candidate updates own resume" on storage.objects;
create policy "Candidate updates own resume" on storage.objects for update to authenticated
using (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = auth.uid()::text);

-- Admin access: in Supabase Auth, set app_metadata.role to "admin" for the designated admin user.
-- Do not put a service_role key in this website's frontend.


-- TechGlovia Admin Portal: job editor, per-device session registry and audit history.
alter table public.jobs add column if not exists country text not null default 'Canada';
alter table public.jobs add column if not exists requirements jsonb not null default '[]'::jsonb;
alter table public.jobs add column if not exists skills jsonb not null default '[]'::jsonb;
alter table public.jobs add column if not exists updated_at timestamptz not null default now();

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
create index if not exists admin_sessions_user_id_idx on public.admin_sessions(user_id);
create index if not exists admin_sessions_active_idx on public.admin_sessions(revoked_at) where revoked_at is null;

create table if not exists public.admin_audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_events_created_idx on public.admin_audit_events(created_at desc);

alter table public.admin_sessions enable row level security;
alter table public.admin_audit_events enable row level security;

-- A session is an administrator only while its own device-session record remains active.
create or replace function public.is_techglovia_admin()
returns boolean
language sql stable security definer
set search_path = public, auth
set row_security = off
as $$
  select
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
    and exists (
      select 1 from public.admin_sessions s
      where s.user_id = auth.uid()
        and s.session_id = auth.jwt() ->> 'session_id'
        and s.revoked_at is null
    );
$$;

drop policy if exists "Admins manage jobs" on public.jobs;
create policy "Admins manage jobs" on public.jobs for all
  using (public.is_techglovia_admin()) with check (public.is_techglovia_admin());

drop policy if exists "Admin registers own device session" on public.admin_sessions;
create policy "Admin registers own device session" on public.admin_sessions
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and session_id = auth.jwt() ->> 'session_id'
    and coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
  );
drop policy if exists "Admin reads own session or all sessions" on public.admin_sessions;
create policy "Admin reads own session or all sessions" on public.admin_sessions
  for select to authenticated
  using (user_id = auth.uid() or public.is_techglovia_admin());
drop policy if exists "Admin updates sessions" on public.admin_sessions;
create policy "Admin updates sessions" on public.admin_sessions
  for update to authenticated
  using (
    public.is_techglovia_admin()
    or (user_id = auth.uid() and session_id = auth.jwt() ->> 'session_id' and revoked_at is null)
  )
  with check (
    public.is_techglovia_admin()
    or (user_id = auth.uid() and session_id = auth.jwt() ->> 'session_id')
  );

drop policy if exists "Admin writes own audit events" on public.admin_audit_events;
create policy "Admin writes own audit events" on public.admin_audit_events
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and session_id = auth.jwt() ->> 'session_id'
    and public.is_techglovia_admin()
  );
drop policy if exists "Admin reads audit events" on public.admin_audit_events;
create policy "Admin reads audit events" on public.admin_audit_events
  for select to authenticated using (public.is_techglovia_admin());

-- Important: create the first administrator in Supabase Auth, then set app_metadata.role = 'admin'.
-- Never expose the Supabase service_role key in frontend code.

-- Make the site's original featured listings manageable from the portal.
alter table public.jobs add column if not exists source_key text;
create unique index if not exists jobs_source_key_unique on public.jobs(source_key) where source_key is not null;

insert into public.jobs (source_key,title,category,location,country,employment_type,description,requirements,skills,is_active)
values
('featured-senior-java-developer-canada','Senior Java Developer','IT','Canada','Canada','Employment type to be confirmed',
'We are seeking a highly skilled Senior Java Developer to join our growing recruitment network. You will design, develop, and lead innovative solutions using modern Java technologies, while leveraging AI tools to build scalable and high-performance applications.',
'["6+ years of professional software engineering experience","3+ years of hands-on full-stack development","Experience building scalable, customer-facing applications","Strong leadership and mentorship skills","Passion for innovation and continuous learning"]'::jsonb,
'[["Backend","Core Java, Spring Boot, Microservices"],["Databases","SQL Server, PostgreSQL, Oracle, MongoDB"],["Frontend","JavaScript, TypeScript, React / Angular (plus)"],["DevOps & Cloud","Docker, Kubernetes, AWS / Azure / GCP"],["AI/ML Tools","GitHub Copilot, Devin, Claude Code, Cursor (plus)"],["Other","GitHub, Performance Tuning, Strong Problem-Solving"]]'::jsonb,true),
('featured-data-engineer-toronto','Data Engineer','IT','Toronto, Ontario, Canada','Canada','Full-Time',
'Join the Safety and Customer Care team supporting large-scale human and AI interactions. You will own data modeling and pipelines that power associate and AI agent platforms, ensuring reliable data, accurate reporting, and actionable business insights.',
'["Bachelor’s degree in Computer Science, Engineering, Mathematics, Statistics, or a related field","4+ years of experience in data engineering, ideally with large-scale distributed systems","Strong skills in Spark, Python, and SQL performance tuning","Experience with AWS, Hadoop/S3, Hive, Presto, and Airflow","Understanding of ETL, workflow orchestration, and data warehousing","Collaborative mindset and strong problem-solving skills"]'::jsonb,
'[["Data Engineering","Data modeling, scalable pipelines"],["Programming","Python, SQL, Spark"],["Cloud & Data","AWS, Hadoop/S3, Hive, Presto"],["Orchestration","Airflow, ETL, data warehousing"]]'::jsonb,true),
('featured-devops-engineer-canada','DevOps Engineer','IT','Canada','Canada','Full-Time',
'We are looking for a skilled DevOps Engineer to manage continuous integration and continuous delivery processes for cloud-native and traditional IT applications. You will support deployment automation, release management, infrastructure administration, and reliable production releases.',
'["Bachelor’s degree in an engineering discipline","8+ years of overall IT experience and at least 4 years working with CI/CD pipelines","Experience with IBM UrbanCode Deploy, Subversion, CloudBees, Jenkins, Bitbucket (Git), and Nexus","Knowledge of release and change management processes","Familiarity with Scrum and Agile methodologies","Strong troubleshooting, automation, and communication skills"]'::jsonb,
'[["CI/CD","Jenkins, CloudBees, IBM UrbanCode Deploy"],["Source Control","Git, Bitbucket, Subversion"],["Build & Release","Maven, Gradle, Nexus"],["Methods","Agile, Scrum, release management"]]'::jsonb,true),
('featured-qa-analyst-toronto','QA Analyst','IT','Toronto, Ontario, Canada','Canada','Employment type to be confirmed',
'Help ensure the quality, reliability, and performance of software applications. You will work closely with development and product teams, combining manual testing, automation, API validation, and AI-assisted QA practices.',
'["Bachelor’s degree in Computer Science, Engineering, or a related field, or equivalent experience","4+ years of experience in software quality assurance","Knowledge of functional, integration, regression, and UAT testing","Experience with SQL, REST/SOAP APIs, and test automation using Playwright","Familiarity with Jira, TestRail, Bitbucket, CI/CD, and Agile methodologies","Excellent communication and problem-solving skills"]'::jsonb,
'[["Testing","Functional, integration, regression, UAT"],["Automation","Playwright, test frameworks"],["API & Data","REST, SOAP, SQL"],["Tools","Jira, TestRail, Bitbucket, Octopus"]]'::jsonb,true)
on conflict (source_key) where source_key is not null do nothing;
