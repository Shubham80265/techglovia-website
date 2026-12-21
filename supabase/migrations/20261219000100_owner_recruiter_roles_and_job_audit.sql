-- Owner and recruiter access model with private job ownership stamps.
create or replace function private.is_techglovia_admin()
returns boolean language sql stable security definer set search_path = '' set row_security = 'off'
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
    and exists (select 1 from public.admin_sessions s where s.user_id = auth.uid() and s.session_id = auth.jwt() ->> 'session_id' and s.revoked_at is null);
$$;
create or replace function private.is_techglovia_staff()
returns boolean language sql stable security definer set search_path = '' set row_security = 'off'
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','recruiter'), false)
    and exists (select 1 from public.admin_sessions s where s.user_id = auth.uid() and s.session_id = auth.jwt() ->> 'session_id' and s.revoked_at is null);
$$;

create table if not exists public.job_admin_metadata (
  job_id uuid primary key references public.jobs(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  created_by_name text, created_by_email text,
  created_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  updated_by_name text, updated_by_email text,
  updated_at timestamptz not null default now()
);
create table if not exists public.job_admin_activity (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null, job_title text not null,
  action text not null check (action in ('created','updated','deleted')),
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text, actor_email text,
  occurred_at timestamptz not null default now(),
  details jsonb not null default '{}'::jsonb
);
create index if not exists job_admin_activity_job_idx on public.job_admin_activity(job_id,occurred_at desc);
create index if not exists job_admin_activity_time_idx on public.job_admin_activity(occurred_at desc);
alter table public.job_admin_metadata enable row level security;
alter table public.job_admin_activity enable row level security;
drop policy if exists "Owners read job admin metadata" on public.job_admin_metadata;
create policy "Owners read job admin metadata" on public.job_admin_metadata for select to authenticated using (private.is_techglovia_admin());
drop policy if exists "Owners read job admin activity" on public.job_admin_activity;
create policy "Owners read job admin activity" on public.job_admin_activity for select to authenticated using (private.is_techglovia_admin());

create or replace function private.touch_job_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := clock_timestamp(); return new; end;
$$;
drop trigger if exists touch_job_updated_at on public.jobs;
create trigger touch_job_updated_at before update on public.jobs for each row execute function private.touch_job_updated_at();

create or replace function private.capture_job_admin_activity()
returns trigger language plpgsql security definer set search_path = '' set row_security = 'off'
as $$
declare
  v_actor uuid := auth.uid();
  v_email text := nullif(auth.jwt() ->> 'email','');
  v_name text := coalesce(nullif(auth.jwt() -> 'app_metadata' ->> 'display_name',''),nullif(auth.jwt() -> 'user_metadata' ->> 'full_name',''),nullif(auth.jwt() ->> 'email',''),'System');
  v_id uuid; v_title text; v_action text;
begin
  if tg_op='DELETE' then
    v_id:=old.id; v_title:=old.title; v_action:='deleted';
    insert into public.job_admin_activity(job_id,job_title,action,actor_id,actor_name,actor_email) values(v_id,v_title,v_action,v_actor,v_name,v_email);
    return old;
  elsif tg_op='INSERT' then
    v_id:=new.id; v_title:=new.title; v_action:='created';
    insert into public.job_admin_metadata(job_id,created_by,created_by_name,created_by_email,updated_by,updated_by_name,updated_by_email)
    values(v_id,v_actor,v_name,v_email,v_actor,v_name,v_email)
    on conflict(job_id) do update set updated_by=excluded.updated_by,updated_by_name=excluded.updated_by_name,updated_by_email=excluded.updated_by_email,updated_at=clock_timestamp();
  else
    v_id:=new.id; v_title:=new.title; v_action:='updated';
    insert into public.job_admin_metadata(job_id,created_by,created_by_name,created_by_email,updated_by,updated_by_name,updated_by_email)
    values(v_id,v_actor,v_name,v_email,v_actor,v_name,v_email)
    on conflict(job_id) do update set updated_by=excluded.updated_by,updated_by_name=excluded.updated_by_name,updated_by_email=excluded.updated_by_email,updated_at=clock_timestamp();
  end if;
  insert into public.job_admin_activity(job_id,job_title,action,actor_id,actor_name,actor_email) values(v_id,v_title,v_action,v_actor,v_name,v_email);
  return new;
end;
$$;
drop trigger if exists capture_job_admin_activity on public.jobs;
create trigger capture_job_admin_activity after insert or update or delete on public.jobs for each row execute function private.capture_job_admin_activity();

insert into public.job_admin_metadata(job_id,created_at,updated_at) select id,created_at,updated_at from public.jobs on conflict(job_id) do nothing;

drop policy if exists "Admin registers own device session" on public.admin_sessions;
create policy "Staff registers own device session" on public.admin_sessions for insert to authenticated
with check (user_id=auth.uid() and session_id=auth.jwt()->>'session_id' and coalesce((auth.jwt()->'app_metadata'->>'role') in ('admin','recruiter'),false));
drop policy if exists "Admin reads own session or all sessions" on public.admin_sessions;
create policy "Staff reads own session or owner reads all" on public.admin_sessions for select to authenticated using (user_id=auth.uid() or private.is_techglovia_admin());
drop policy if exists "Admin updates sessions" on public.admin_sessions;
create policy "Staff updates own session or owner updates all" on public.admin_sessions for update to authenticated
using (private.is_techglovia_admin() or (user_id=auth.uid() and session_id=auth.jwt()->>'session_id' and revoked_at is null))
with check (private.is_techglovia_admin() or (user_id=auth.uid() and session_id=auth.jwt()->>'session_id'));
drop policy if exists "Admin writes own audit events" on public.admin_audit_events;
create policy "Staff writes own audit events" on public.admin_audit_events for insert to authenticated
with check (user_id=auth.uid() and session_id=auth.jwt()->>'session_id' and private.is_techglovia_staff());
drop policy if exists "Admin reads audit events" on public.admin_audit_events;
create policy "Owners read audit events" on public.admin_audit_events for select to authenticated using (private.is_techglovia_admin());

drop policy if exists "Admins manage jobs" on public.jobs;
create policy "Owners manage all jobs" on public.jobs for all to authenticated using (private.is_techglovia_admin()) with check (private.is_techglovia_admin());
drop policy if exists "Recruiters read jobs" on public.jobs;
create policy "Recruiters read jobs" on public.jobs for select to authenticated using (private.is_techglovia_staff());
drop policy if exists "Recruiters create jobs" on public.jobs;
create policy "Recruiters create jobs" on public.jobs for insert to authenticated with check (private.is_techglovia_staff());
drop policy if exists "Recruiters edit jobs" on public.jobs;
create policy "Recruiters edit jobs" on public.jobs for update to authenticated using (private.is_techglovia_staff()) with check (private.is_techglovia_staff());
