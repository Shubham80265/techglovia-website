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
create policy "Anyone can read active jobs" on public.jobs for select using (is_active = true);
-- Admins are identified by app_metadata.role = 'admin'. Set this securely from Supabase Auth dashboard/server.
create or replace function public.is_techglovia_admin()
returns boolean language sql stable as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;
create policy "Admins manage jobs" on public.jobs for all using (public.is_techglovia_admin()) with check (public.is_techglovia_admin());

-- A candidate can read their own profile; admins can review profiles.
create policy "Candidates read own profile" on public.candidates for select using (auth.uid() = user_id or public.is_techglovia_admin());
create policy "Candidates insert own profile" on public.candidates for insert with check (auth.uid() = user_id);
create policy "Candidates update own profile" on public.candidates for update using (auth.uid() = user_id or public.is_techglovia_admin()) with check (auth.uid() = user_id or public.is_techglovia_admin());

-- Employer enquiries are insert-only for the public; admins can review them.
create policy "Public can submit employer enquiries" on public.employer_enquiries for insert with check (true);
create policy "Admins review employer enquiries" on public.employer_enquiries for select using (public.is_techglovia_admin());

-- Private resume bucket. Each candidate uploads only inside their own user-id folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('candidate-resumes', 'candidate-resumes', false, 5242880, array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;
create policy "Candidate uploads own resume" on storage.objects for insert to authenticated
with check (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Candidate reads own resume or admin reads" on storage.objects for select to authenticated
using (bucket_id = 'candidate-resumes' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_techglovia_admin()));
create policy "Candidate updates own resume" on storage.objects for update to authenticated
using (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = auth.uid()::text);

-- Admin access: in Supabase Auth, set app_metadata.role to "admin" for the designated admin user.
-- Do not put a service_role key in this website's frontend.
