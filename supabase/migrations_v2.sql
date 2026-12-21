-- =============================================================================
-- PROMAX JOBS UGANDA — Additive V2 Schema Migration (Non-Destructive)
-- Preserves all existing tables, rows, and RLS policies:
--   profiles, jobs, applications, employer_requests
-- Run ONLY the sections you need in your Supabase SQL Editor.
-- Never drops tables or weakens existing policies.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Optional additive columns for employer_requests (safe if already present)
-- -----------------------------------------------------------------------------
alter table if exists public.employer_requests
  add column if not exists referral_code text not null default '';

-- -----------------------------------------------------------------------------
-- 2. Allow 'draft' status in jobs table if check constraint permits update
--    (Skip this block if your existing jobs table already allows 'draft'.)
-- -----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.table_constraints
    where table_schema = 'public' and table_name = 'jobs' and constraint_name = 'jobs_status_check'
  ) then
    alter table public.jobs drop constraint jobs_status_check;
    alter table public.jobs add constraint jobs_status_check
      check (status in ('draft', 'pending', 'approved', 'rejected', 'closed', 'removed'));
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 3. Platform Settings (public read for branding/announcements, admin write)
-- -----------------------------------------------------------------------------
create table if not exists public.platform_settings (
  id text primary key default 'global' check (id = 'global'),
  app_name text not null default 'PROMAX JOBS UGANDA',
  slogan text not null default 'Connecting Uganda to Jobs.',
  homepage_announcement text not null default '',
  maintenance_announcement text not null default '',
  contact_email text not null default 'amuzahpromax@gmail.com',
  contact_phone text not null default '+256 743 938 194',
  about_text text not null default 'Promax Jobs Uganda connects genuine Ugandan employers with job seekers across every district of Uganda. Job applications are always free.',
  terms_url text not null default '',
  privacy_url text not null default '',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.platform_settings enable row level security;

drop policy if exists "platform_settings_select_public" on public.platform_settings;
create policy "platform_settings_select_public" on public.platform_settings
  for select using (true);

drop policy if exists "platform_settings_write_admin" on public.platform_settings;
create policy "platform_settings_write_admin" on public.platform_settings
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.platform_settings (id) values ('global') on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 4. Administrator Activity Log (strictly admin-only)
-- -----------------------------------------------------------------------------
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text not null default '',
  action text not null check (char_length(action) between 2 and 120),
  target_type text not null default 'system' check (target_type in ('employer', 'job', 'user', 'settings', 'category', 'campaign', 'report', 'ad', 'system')),
  target_id text not null default '',
  details text not null default '' check (char_length(details) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_logs_created on public.admin_activity_logs(created_at desc);

alter table public.admin_activity_logs enable row level security;

drop policy if exists "admin_logs_select_admin" on public.admin_activity_logs;
create policy "admin_logs_select_admin" on public.admin_activity_logs
  for select using (public.is_admin());

drop policy if exists "admin_logs_insert_admin" on public.admin_activity_logs;
create policy "admin_logs_insert_admin" on public.admin_activity_logs
  for insert with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. Employer Invitation Campaigns (admin-managed recruitment messages)
-- -----------------------------------------------------------------------------
create table if not exists public.employer_invitations (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  target_sector text not null default 'All Businesses' check (char_length(target_sector) <= 80),
  message text not null check (char_length(message) between 10 and 2000),
  referral_code text not null unique check (referral_code ~ '^[a-zA-Z0-9_-]{3,40}$'),
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.employer_invitations enable row level security;

drop policy if exists "invitations_select_public_active" on public.employer_invitations;
create policy "invitations_select_public_active" on public.employer_invitations
  for select using (is_active = true or public.is_admin());

drop policy if exists "invitations_write_admin" on public.employer_invitations;
create policy "invitations_write_admin" on public.employer_invitations
  for all using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. Secure Admin Account Suspension RPC (blocks self-suspension)
-- -----------------------------------------------------------------------------
create or replace function public.admin_set_user_suspension(
  target_user_id uuid,
  suspend boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required.';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'Administrators cannot suspend or modify their own account.';
  end if;

  update public.profiles
  set is_suspended = suspend
  where id = target_user_id;

  insert into public.admin_activity_logs (actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    case when suspend then 'Suspended user account' else 'Reactivated user account' end,
    'user',
    target_user_id::text,
    'Executed via admin_set_user_suspension RPC'
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- REFERENCE ONLY (DO NOT UNCOMMENT if you already have review_employer_request):
-- Expected RPC used by the frontend Admin Control Centre:
--   review_employer_request(p_request_id uuid, p_decision text, p_admin_note text)
-- Make sure your existing review_employer_request RPC verifies public.is_admin(),
-- updates public.employer_requests.status ('approved' or 'rejected'),
-- and promotes profiles.role = 'employer' only upon approval.
-- -----------------------------------------------------------------------------
