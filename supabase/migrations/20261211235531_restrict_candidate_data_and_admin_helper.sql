-- Restrict candidate records and move the admin helper out of the exposed public schema.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.is_techglovia_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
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
revoke all on function private.is_techglovia_admin() from public, anon, authenticated;
grant execute on function private.is_techglovia_admin() to authenticated;

drop policy if exists "Candidates read own profile" on public.candidates;
drop policy if exists "Candidates update own profile" on public.candidates;
create policy "Admins read candidates" on public.candidates
  for select to authenticated using (private.is_techglovia_admin());
create policy "Admins update candidates" on public.candidates
  for update to authenticated
  using (private.is_techglovia_admin())
  with check (private.is_techglovia_admin());

drop policy if exists "Admins manage jobs" on public.jobs;
create policy "Admins manage jobs" on public.jobs for all to authenticated
  using (private.is_techglovia_admin())
  with check (private.is_techglovia_admin());

drop policy if exists "Admins review employer enquiries" on public.employer_enquiries;
create policy "Admins review employer enquiries" on public.employer_enquiries
  for select to authenticated using (private.is_techglovia_admin());

drop policy if exists "Admin reads own session or all sessions" on public.admin_sessions;
create policy "Admin reads own session or all sessions" on public.admin_sessions
  for select to authenticated
  using (user_id = auth.uid() or private.is_techglovia_admin());

drop policy if exists "Admin updates sessions" on public.admin_sessions;
create policy "Admin updates sessions" on public.admin_sessions
  for update to authenticated
  using (
    private.is_techglovia_admin()
    or (user_id = auth.uid() and session_id = auth.jwt() ->> 'session_id' and revoked_at is null)
  )
  with check (
    private.is_techglovia_admin()
    or (user_id = auth.uid() and session_id = auth.jwt() ->> 'session_id')
  );

drop policy if exists "Admin writes own audit events" on public.admin_audit_events;
create policy "Admin writes own audit events" on public.admin_audit_events
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and session_id = auth.jwt() ->> 'session_id'
    and private.is_techglovia_admin()
  );

drop policy if exists "Admin reads audit events" on public.admin_audit_events;
create policy "Admin reads audit events" on public.admin_audit_events
  for select to authenticated using (private.is_techglovia_admin());

drop policy if exists "Candidate reads own resume or admin reads" on storage.objects;
create policy "Candidate reads own resume or admin reads" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'candidate-resumes'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or private.is_techglovia_admin()
    )
  );

drop function if exists public.is_techglovia_admin();
