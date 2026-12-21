create table if not exists public.candidate_tracking_secrets (
  candidate_id uuid primary key references public.candidates(id) on delete cascade,
  encrypted_code bytea not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.candidate_tracking_secrets enable row level security;
revoke all on public.candidate_tracking_secrets from anon, authenticated, public;

do $$
begin
  if not exists (select 1 from vault.decrypted_secrets where name = 'candidate_tracking_encryption_key') then
    perform vault.create_secret(encode(gen_random_bytes(32), 'hex'), 'candidate_tracking_encryption_key', 'Encryption key for owner-only candidate tracking codes');
  end if;
end $$;

create or replace function public.store_candidate_tracking_secret(p_candidate_id uuid, p_access_code text)
returns void language plpgsql security definer set search_path = ''
as $$
declare encryption_key text;
begin
  if p_access_code !~ '^[A-F0-9]{32}$' then raise exception 'Invalid access code'; end if;
  select decrypted_secret into encryption_key from vault.decrypted_secrets where name = 'candidate_tracking_encryption_key' limit 1;
  if encryption_key is null then raise exception 'Encryption key unavailable'; end if;
  insert into public.candidate_tracking_secrets(candidate_id, encrypted_code, updated_at)
  values (p_candidate_id, extensions.pgp_sym_encrypt(p_access_code, encryption_key), now())
  on conflict (candidate_id) do update set encrypted_code = excluded.encrypted_code, updated_at = now();
end;
$$;

create or replace function public.read_candidate_tracking_secret(p_candidate_id uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare encryption_key text; stored_code bytea;
begin
  select encrypted_code into stored_code from public.candidate_tracking_secrets where candidate_id = p_candidate_id;
  if stored_code is null then return null; end if;
  select decrypted_secret into encryption_key from vault.decrypted_secrets where name = 'candidate_tracking_encryption_key' limit 1;
  if encryption_key is null then raise exception 'Encryption key unavailable'; end if;
  return extensions.pgp_sym_decrypt(stored_code, encryption_key);
end;
$$;

revoke all on function public.store_candidate_tracking_secret(uuid,text) from public, anon, authenticated;
revoke all on function public.read_candidate_tracking_secret(uuid) from public, anon, authenticated;
grant execute on function public.store_candidate_tracking_secret(uuid,text) to service_role;
grant execute on function public.read_candidate_tracking_secret(uuid) to service_role;
