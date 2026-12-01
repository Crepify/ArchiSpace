-- ArchiSpace — Dedicated Supabase Schema (Project: ydzdiesqshvjxtvdnexl)
-- Enforces sole owner access for architrenjeev@gmail.com across Auth, Postgres RLS, and Storage.

create extension if not exists pgcrypto;

-- 1. Single-row owner lock
create table if not exists public.archispace_owner (
  singleton boolean primary key default true check (singleton),
  email text not null check (email = lower(trim(email)))
);

insert into public.archispace_owner (singleton, email)
values (true, 'architrenjeev@gmail.com')
on conflict (singleton) do update set email = excluded.email;

alter table public.archispace_owner enable row level security;
revoke all on public.archispace_owner from anon, authenticated;

-- 2. Auth signup lock: reject any user signup whose email != architrenjeev@gmail.com
create or replace function public.enforce_sole_archispace_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  allowed_email text;
begin
  select email into allowed_email from public.archispace_owner where singleton = true;
  if lower(trim(coalesce(new.email, ''))) <> allowed_email then
    raise exception 'ArchiSpace owner authentication is restricted strictly to %', allowed_email;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_sole_archispace_owner on auth.users;
create trigger trg_enforce_sole_archispace_owner
before insert on auth.users
for each row execute function public.enforce_sole_archispace_owner();

-- 3. Server-verified owner check
create or replace function public.is_archispace_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.role() = 'authenticated'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = (
      select email from public.archispace_owner where singleton = true
    )
    and exists (
      select 1
      from auth.users u
      where u.id = auth.uid()
        and lower(u.email) = (select email from public.archispace_owner where singleton = true)
        and u.email_confirmed_at is not null
    );
$$;

revoke all on function public.is_archispace_owner() from public;
grant execute on function public.is_archispace_owner() to anon, authenticated;

-- 4. Private owner workspace (marks, relative curves, attendance, tasks, private notes)
create table if not exists public.archispace_workspace (
  id text primary key default 'owner' check (id = 'owner'),
  data jsonb not null default '{}'::jsonb,
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.archispace_workspace enable row level security;
revoke all on public.archispace_workspace from anon;
grant select, insert, update, delete on public.archispace_workspace to authenticated;

drop policy if exists "only_owner_workspace" on public.archispace_workspace;
create policy "only_owner_workspace"
  on public.archispace_workspace
  for all
  to authenticated
  using (public.is_archispace_owner())
  with check (public.is_archispace_owner());

-- 5. Live Public Site Content CMS (public read, owner-only write)
create table if not exists public.archispace_site_content (
  id text primary key default 'live' check (id = 'live'),
  profile jsonb not null default '{}'::jsonb,
  projects jsonb not null default '[]'::jsonb,
  certificates jsonb not null default '[]'::jsonb,
  hackathons jsonb not null default '[]'::jsonb,
  now_status jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.archispace_site_content enable row level security;
grant select on public.archispace_site_content to anon, authenticated;
grant insert, update, delete on public.archispace_site_content to authenticated;

drop policy if exists "public_read_site_content" on public.archispace_site_content;
create policy "public_read_site_content"
  on public.archispace_site_content
  for select
  to anon, authenticated
  using (true);

drop policy if exists "owner_write_site_content" on public.archispace_site_content;
create policy "owner_write_site_content"
  on public.archispace_site_content
  for all
  to authenticated
  using (public.is_archispace_owner())
  with check (public.is_archispace_owner());

-- 6. Secret Read-Only Shares
create table if not exists public.archispace_shares (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  title text not null check (char_length(title) between 1 and 140),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz
);

alter table public.archispace_shares enable row level security;
revoke all on public.archispace_shares from anon;
grant select, insert, update, delete on public.archispace_shares to authenticated;

drop policy if exists "only_owner_shares" on public.archispace_shares;
create policy "only_owner_shares"
  on public.archispace_shares
  for all
  to authenticated
  using (public.is_archispace_owner())
  with check (public.is_archispace_owner());

create or replace function public.read_archispace_share(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_hash text;
  v_row public.archispace_shares;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return null;
  end if;

  v_hash := encode(extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');

  select *
    into v_row
    from public.archispace_shares s
   where s.token_hash = v_hash
     and s.revoked_at is null
     and (s.expires_at is null or s.expires_at > now())
   limit 1;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'title', v_row.title,
    'items', v_row.items,
    'created_at', v_row.created_at,
    'expires_at', v_row.expires_at
  );
end;
$$;

revoke all on function public.read_archispace_share(text) from public;
grant execute on function public.read_archispace_share(text) to anon, authenticated;

-- 7. Certificates Public Storage Bucket (public read, owner-only write)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'certificates',
  'certificates',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public_read_certificates_bucket" on storage.objects;
create policy "public_read_certificates_bucket"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'certificates');

drop policy if exists "owner_write_certificates_bucket" on storage.objects;
create policy "owner_write_certificates_bucket"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'certificates' and public.is_archispace_owner());

drop policy if exists "owner_update_certificates_bucket" on storage.objects;
create policy "owner_update_certificates_bucket"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'certificates' and public.is_archispace_owner())
  with check (bucket_id = 'certificates' and public.is_archispace_owner());

drop policy if exists "owner_delete_certificates_bucket" on storage.objects;
create policy "owner_delete_certificates_bucket"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'certificates' and public.is_archispace_owner());

-- 8. Anonymous Section-G / Batch Crowd-Pool for Relative Grading (μ & σ)
create table if not exists public.archispace_crowd_marks (
  id uuid primary key default gen_random_uuid(),
  term text not null default '2026-27 Odd Sem' check (char_length(term) between 3 and 40),
  course_code text not null check (course_code ~ '^[0-9]{2}[A-Z]{3}[0-9]{3}$'),
  section text not null default 'G' check (char_length(section) between 1 and 12),
  projected_total numeric(5,2) not null check (projected_total between 0 and 100),
  midterm_pct numeric(5,2) check (midterm_pct is null or (midterm_pct between 0 and 100)),
  fingerprint_hash text not null check (fingerprint_hash ~ '^[0-9a-f]{64}$'),
  updated_at timestamptz not null default now(),
  unique (term, course_code, fingerprint_hash)
);

alter table public.archispace_crowd_marks enable row level security;
revoke all on public.archispace_crowd_marks from anon;
grant select, insert, update, delete on public.archispace_crowd_marks to authenticated;

drop policy if exists "Owner manages crowd marks" on public.archispace_crowd_marks;
create policy "Owner manages crowd marks"
  on public.archispace_crowd_marks
  for all
  to authenticated
  using (public.is_archispace_owner())
  with check (public.is_archispace_owner());

-- 9. 404 Error Found — Private Collaboration & Mentorship Inbox
create table if not exists public.archispace_collab_invites (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null check (char_length(trim(sender_name)) between 2 and 80),
  sender_contact text not null check (char_length(trim(sender_contact)) between 3 and 120),
  role_type text not null default 'Hackathon Teammate' check (char_length(trim(role_type)) between 2 and 50),
  project_interest text not null default 'CivicEye' check (char_length(trim(project_interest)) between 2 and 60),
  pitch text not null check (char_length(trim(pitch)) between 10 and 1200),
  status text not null default 'unread' check (status in ('unread', 'reviewed', 'archived')),
  created_at timestamptz not null default now()
);

alter table public.archispace_collab_invites enable row level security;
revoke all on public.archispace_collab_invites from anon;
grant select, insert, update, delete on public.archispace_collab_invites to authenticated;

drop policy if exists "Owner manages collab invites" on public.archispace_collab_invites;
create policy "Owner manages collab invites"
  on public.archispace_collab_invites
  for all
  to authenticated
  using (public.is_archispace_owner())
  with check (public.is_archispace_owner());

-- 10. Engineering Build Logs / Field Notes (Public Read + Sole-Owner Write)
create table if not exists public.archispace_build_logs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  tag text not null default 'BACKEND · ML',
  read_time text not null default '3 MIN READ',
  summary text not null,
  body text not null,
  code_snippet text not null default '',
  published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.archispace_build_logs enable row level security;
grant select on public.archispace_build_logs to anon, authenticated;
grant insert, update, delete on public.archispace_build_logs to authenticated;

drop policy if exists "Public reads published build logs" on public.archispace_build_logs;
create policy "Public reads published build logs"
  on public.archispace_build_logs
  for select
  to anon, authenticated
  using (published = true or public.is_archispace_owner());

drop policy if exists "Owner manages build logs" on public.archispace_build_logs;
create policy "Owner manages build logs"
  on public.archispace_build_logs
  for all
  to authenticated
  using (public.is_archispace_owner())
  with check (public.is_archispace_owner());

-- ------------------------------------------------------------
-- 11. BUILDER TELEMETRY GUESTBOOK & POMODORO STUDY SESSIONS
-- ------------------------------------------------------------
create table if not exists public.archispace_guestbook (
  id uuid primary key default gen_random_uuid(),
  handle text not null check (char_length(trim(handle)) between 2 and 40),
  role_badge text not null default 'Builder' check (char_length(trim(role_badge)) <= 40),
  message text not null check (char_length(trim(message)) between 3 and 240),
  sig_hash text not null,
  approved boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.archispace_guestbook enable row level security;
revoke all on public.archispace_guestbook from anon, authenticated;
grant select on public.archispace_guestbook to anon, authenticated;
grant update, delete on public.archispace_guestbook to authenticated;

drop policy if exists "Public reads approved guestbook" on public.archispace_guestbook;
create policy "Public reads approved guestbook"
  on public.archispace_guestbook
  for select
  to anon, authenticated
  using (approved = true or public.is_archispace_owner());

drop policy if exists "Owner moderates guestbook" on public.archispace_guestbook;
create policy "Owner moderates guestbook"
  on public.archispace_guestbook
  for all
  to authenticated
  using (public.is_archispace_owner())
  with check (public.is_archispace_owner());

create or replace function public.sign_archispace_guestbook(
  p_handle text,
  p_message text,
  p_badge text default 'Builder'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_sig text;
begin
  v_sig := substr(md5(trim(p_handle) || ':' || trim(p_message) || ':' || extract(epoch from now())::text), 1, 10);
  insert into public.archispace_guestbook (handle, role_badge, message, sig_hash, approved)
  values (trim(p_handle), coalesce(nullif(trim(p_badge), ''), 'Builder'), trim(p_message), v_sig, true)
  returning id into v_id;
  return v_id;
end;
$$;

grant execute on function public.sign_archispace_guestbook(text, text, text) to anon, authenticated;

create table if not exists public.archispace_study_sessions (
  id uuid primary key default gen_random_uuid(),
  course_code text not null check (char_length(trim(course_code)) <= 24),
  duration_mins int not null check (duration_mins between 1 and 240),
  notes text not null default '',
  completed_at timestamptz not null default now()
);

alter table public.archispace_study_sessions enable row level security;
revoke all on public.archispace_study_sessions from anon, authenticated;
grant select, insert, update, delete on public.archispace_study_sessions to authenticated;

drop policy if exists "Sole owner study sessions" on public.archispace_study_sessions;
create policy "Sole owner study sessions"
  on public.archispace_study_sessions
  for all
  to authenticated
  using (public.is_archispace_owner())
  with check (public.is_archispace_owner());




