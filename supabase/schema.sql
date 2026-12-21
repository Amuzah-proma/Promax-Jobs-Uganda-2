-- =============================================================================
-- PROMAX JOBS UGANDA — Supabase PostgreSQL Schema, RLS Policies & Storage Setup
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- Zero mock accounts or fake vacancies are inserted.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Core Helper Functions
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------

-- 2a. User accounts & roles (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique check (char_length(email) between 5 and 200),
  display_name text not null check (char_length(display_name) between 1 and 120),
  role text not null default 'seeker' check (role in ('seeker', 'employer', 'admin')),
  phone text not null default '' check (char_length(phone) <= 40),
  location text not null default 'Kampala' check (char_length(location) <= 80),
  photo_url text not null default '' check (char_length(photo_url) <= 500),
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2b. Job seeker profiles (private PII & CV metadata)
create table if not exists public.seeker_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  headline text not null default '' check (char_length(headline) <= 160),
  phone text not null default '' check (char_length(phone) <= 40),
  location text not null default 'Kampala' check (char_length(location) <= 80),
  education text not null default '' check (char_length(education) <= 300),
  experience_years integer not null default 0 check (experience_years between 0 and 60),
  skills text[] not null default '{}' check (coalesce(array_length(skills, 1), 0) <= 20),
  summary text not null default '' check (char_length(summary) <= 2000),
  cv_file_name text not null default '' check (char_length(cv_file_name) <= 180),
  cv_storage_path text not null default '' check (char_length(cv_storage_path) <= 600),
  cv_external_link text not null default '' check (char_length(cv_external_link) <= 500),
  availability text not null default 'immediate' check (availability in ('immediate', 'two_weeks', 'one_month', 'not_looking')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2c. Employer organization & verification records
create table if not exists public.employers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  company_name text not null check (char_length(company_name) between 2 and 150),
  industry text not null check (char_length(industry) between 2 and 100),
  location text not null check (char_length(location) between 2 and 80),
  address text not null default '' check (char_length(address) <= 240),
  website text not null default '' check (char_length(website) <= 300),
  business_reg_number text not null default '' check (char_length(business_reg_number) <= 80),
  contact_email text not null check (char_length(contact_email) between 5 and 200),
  contact_phone text not null default '' check (char_length(contact_phone) <= 40),
  description text not null default '' check (char_length(description) <= 2000),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'rejected', 'suspended')),
  rejection_reason text not null default '' check (char_length(rejection_reason) <= 500),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2d. Job categories
create table if not exists public.categories (
  id text primary key check (id ~ '^[a-z0-9-]+$' and char_length(id) between 2 and 80),
  name text not null unique check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$' and char_length(slug) between 2 and 80),
  description text not null default '' check (char_length(description) <= 300),
  is_active boolean not null default true,
  sort_order integer not null default 1 check (sort_order between 0 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2e. Job vacancies (only status = 'approved' is publicly visible)
create table if not exists public.jobs (
  id text primary key default ('job-' || replace(gen_random_uuid()::text, '-', '')),
  employer_id uuid not null references public.profiles(id) on delete cascade,
  company_name text not null check (char_length(company_name) between 2 and 150),
  company_verified boolean not null default false,
  title text not null check (char_length(title) between 3 and 150),
  category text not null check (char_length(category) between 2 and 80),
  location text not null check (char_length(location) between 2 and 80),
  work_mode text not null check (work_mode in ('On-site', 'Remote', 'Hybrid')),
  employment_type text not null check (employment_type in ('Full-time', 'Part-time', 'Contract', 'Internship')),
  salary_min numeric not null default 0 check (salary_min >= 0),
  salary_max numeric not null default 0 check (salary_max >= salary_min),
  salary_currency text not null default 'UGX' check (salary_currency in ('UGX', 'USD')),
  show_salary boolean not null default true,
  description text not null check (char_length(description) between 20 and 5000),
  requirements text not null default '' check (char_length(requirements) <= 3000),
  responsibilities text not null default '' check (char_length(responsibilities) <= 3000),
  deadline text not null default '' check (char_length(deadline) <= 30),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'closed', 'removed')),
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  demo_label text not null default '' check (char_length(demo_label) <= 120),
  rejection_reason text not null default '' check (char_length(rejection_reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_jobs_status on public.jobs(status);
create index if not exists idx_jobs_category on public.jobs(category);
create index if not exists idx_jobs_location on public.jobs(location);
create index if not exists idx_jobs_employer on public.jobs(employer_id);

-- 2f. Job applications (private to applicant, job's employer, and admin)
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id text not null references public.jobs(id) on delete cascade,
  job_title text not null check (char_length(job_title) between 2 and 150),
  company_name text not null check (char_length(company_name) between 2 and 150),
  seeker_id uuid not null references public.profiles(id) on delete cascade,
  employer_id uuid not null references public.profiles(id) on delete cascade,
  applicant_name text not null check (char_length(applicant_name) between 2 and 120),
  applicant_email text not null check (char_length(applicant_email) between 5 and 200),
  applicant_phone text not null check (char_length(applicant_phone) between 5 and 40),
  applicant_location text not null default 'Kampala' check (char_length(applicant_location) <= 80),
  cover_letter text not null check (char_length(cover_letter) between 10 and 4000),
  cv_file_name text not null default '' check (char_length(cv_file_name) <= 180),
  cv_storage_path text not null default '' check (char_length(cv_storage_path) <= 600),
  cv_external_link text not null default '' check (char_length(cv_external_link) <= 500),
  cv_summary text not null default '' check (char_length(cv_summary) <= 2000),
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'shortlisted', 'interview', 'rejected', 'hired', 'withdrawn')),
  employer_notes text not null default '' check (char_length(employer_notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, seeker_id)
);

create index if not exists idx_applications_seeker on public.applications(seeker_id);
create index if not exists idx_applications_employer on public.applications(employer_id);
create index if not exists idx_applications_job on public.applications(job_id);

-- 2g. Saved / bookmarked jobs
create table if not exists public.saved_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  job_id text not null references public.jobs(id) on delete cascade,
  job_title text not null default '' check (char_length(job_title) <= 150),
  company_name text not null default '' check (char_length(company_name) <= 150),
  location text not null default '' check (char_length(location) <= 80),
  category text not null default '' check (char_length(category) <= 80),
  employment_type text not null default '' check (char_length(employment_type) <= 40),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, job_id)
);

-- 2h. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  message text not null check (char_length(message) between 2 and 500),
  type text not null default 'system' check (type in ('application', 'verification', 'job_status', 'system')),
  link_page text not null default '' check (char_length(link_page) <= 60),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id);

-- 2i. Advertisements (admin-managed)
create table if not exists public.advertisements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  sponsor_name text not null check (char_length(sponsor_name) between 2 and 100),
  description text not null default '' check (char_length(description) <= 300),
  cta_label text not null default 'Learn More' check (char_length(cta_label) <= 40),
  target_url text not null default '' check (char_length(target_url) <= 400),
  placement text not null check (placement in ('home_banner', 'browse_sidebar', 'career_banner')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2j. Fraud & safety reports
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  job_id text not null references public.jobs(id) on delete cascade,
  job_title text not null default '' check (char_length(job_title) <= 150),
  reason text not null check (reason in ('payment_request', 'fake_company', 'misleading_details', 'expired_vacancy', 'harassment', 'other')),
  details text not null check (char_length(details) between 10 and 1500),
  status text not null default 'open' check (status in ('open', 'investigating', 'resolved', 'dismissed')),
  resolution_note text not null default '' check (char_length(resolution_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2k. Payments (admin-managed; job seeker applications are strictly free)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id text not null check (char_length(user_id) between 1 and 128),
  plan_name text not null default '' check (char_length(plan_name) <= 80),
  amount numeric not null default 0 check (amount >= 0),
  currency text not null default 'UGX' check (currency in ('UGX', 'USD')),
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed', 'waived')),
  reference text not null default '' check (char_length(reference) <= 120),
  notes text not null default '' check (char_length(notes) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2l. Subscriptions (admin-managed)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  employer_id text not null unique check (char_length(employer_id) between 1 and 128),
  plan_tier text not null default 'free_pilot' check (plan_tier in ('free_pilot', 'standard', 'enterprise')),
  status text not null default 'active' check (status in ('active', 'expired', 'cancelled')),
  max_active_jobs integer not null default 10 check (max_active_jobs between 0 and 500),
  expires_at text not null default '' check (char_length(expires_at) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. Security-Definer Role Helpers (prevent RLS recursion)
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_suspended = false
  );
$$;

create or replace function public.is_approved_employer(check_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.employers
    where owner_id = check_uid
      and verification_status = 'approved'
  );
$$;

-- -----------------------------------------------------------------------------
-- 4. Updated-At & Safe User Onboarding Triggers
-- -----------------------------------------------------------------------------
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_seeker_profiles_updated on public.seeker_profiles;
create trigger trg_seeker_profiles_updated before update on public.seeker_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_employers_updated on public.employers;
create trigger trg_employers_updated before update on public.employers
  for each row execute function public.set_updated_at();

drop trigger if exists trg_categories_updated on public.categories;
create trigger trg_categories_updated before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_jobs_updated on public.jobs;
create trigger trg_jobs_updated before update on public.jobs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_applications_updated on public.applications;
create trigger trg_applications_updated before update on public.applications
  for each row execute function public.set_updated_at();

drop trigger if exists trg_ads_updated on public.advertisements;
create trigger trg_ads_updated before update on public.advertisements
  for each row execute function public.set_updated_at();

drop trigger if exists trg_reports_updated on public.reports;
create trigger trg_reports_updated before update on public.reports
  for each row execute function public.set_updated_at();

drop trigger if exists trg_payments_updated on public.payments;
create trigger trg_payments_updated before update on public.payments
  for each row execute function public.set_updated_at();

drop trigger if exists trg_subscriptions_updated on public.subscriptions;
create trigger trg_subscriptions_updated before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- Automatically create public.profiles when a user registers via Supabase Auth.
-- Strictly blocks self-assigned admin role; only amuzahpromax@gmail.com bootstraps as admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  final_role text;
  display_name_val text;
begin
  requested_role := lower(coalesce(new.raw_user_meta_data->>'role', 'seeker'));
  if lower(new.email) = 'amuzahpromax@gmail.com' then
    final_role := 'admin';
  elsif requested_role = 'employer' then
    final_role := 'employer';
  else
    final_role := 'seeker';
  end if;

  display_name_val := left(
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
      split_part(new.email, '@', 1)
    ),
    120
  );

  insert into public.profiles (id, email, display_name, role, is_suspended)
  values (new.id, lower(new.email), display_name_val, final_role, false)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Guard sensitive profile/employer/job/application columns on non-admin updates
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.id := old.id;
    new.email := old.email;
    new.role := old.role;
    new.is_suspended := old.is_suspended;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_cols on public.profiles;
create trigger trg_protect_profile_cols
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

create or replace function public.protect_employer_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.owner_id := old.owner_id;
    new.is_demo := old.is_demo;
    if old.verification_status = 'rejected' and new.verification_status = 'pending' then
      new.rejection_reason := '';
    else
      new.verification_status := old.verification_status;
      new.rejection_reason := old.rejection_reason;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_employer_cols on public.employers;
create trigger trg_protect_employer_cols
  before update on public.employers
  for each row execute function public.protect_employer_columns();

create or replace function public.protect_job_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if old.status = 'removed' then
      raise exception 'Removed vacancies can only be modified by an administrator.';
    end if;
    new.employer_id := old.employer_id;
    new.company_name := old.company_name;
    new.company_verified := old.company_verified;
    new.is_featured := old.is_featured;
    new.is_demo := old.is_demo;
    new.demo_label := old.demo_label;
    new.rejection_reason := old.rejection_reason;
    if new.status <> 'closed' then
      new.status := 'pending';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_job_cols on public.jobs;
create trigger trg_protect_job_cols
  before update on public.jobs
  for each row execute function public.protect_job_columns();

create or replace function public.protect_application_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.job_id := old.job_id;
    new.job_title := old.job_title;
    new.company_name := old.company_name;
    new.seeker_id := old.seeker_id;
    new.employer_id := old.employer_id;
    new.applicant_name := old.applicant_name;
    new.applicant_email := old.applicant_email;
    new.applicant_phone := old.applicant_phone;
    new.applicant_location := old.applicant_location;
    new.cover_letter := old.cover_letter;
    new.cv_file_name := old.cv_file_name;
    new.cv_storage_path := old.cv_storage_path;
    new.cv_external_link := old.cv_external_link;
    new.cv_summary := old.cv_summary;
    if auth.uid() = old.seeker_id and auth.uid() <> old.employer_id then
      if new.status <> 'withdrawn' then
        raise exception 'Seekers may only withdraw their own application.';
      end if;
      new.employer_notes := old.employer_notes;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_application_cols on public.applications;
create trigger trg_protect_application_cols
  before update on public.applications
  for each row execute function public.protect_application_columns();

-- -----------------------------------------------------------------------------
-- 5. Enable Row Level Security (RLS) on EVERY Table
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.seeker_profiles enable row level security;
alter table public.employers enable row level security;
alter table public.categories enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.notifications enable row level security;
alter table public.advertisements enable row level security;
alter table public.reports enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;

-- PROFILES
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles_insert_own" on public.profiles
  for insert with check (
    id = auth.uid() and (
      role in ('seeker', 'employer') or public.is_admin()
    )
  );
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
create policy "profiles_delete_admin" on public.profiles
  for delete using (public.is_admin());

-- SEEKER PROFILES (strictly private to owner and admin)
create policy "seeker_profiles_select" on public.seeker_profiles
  for select using (user_id = auth.uid() or public.is_admin());
create policy "seeker_profiles_insert" on public.seeker_profiles
  for insert with check (user_id = auth.uid() or public.is_admin());
create policy "seeker_profiles_update" on public.seeker_profiles
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
create policy "seeker_profiles_delete" on public.seeker_profiles
  for delete using (user_id = auth.uid() or public.is_admin());

-- EMPLOYERS (private business PII restricted to owner and admin)
create policy "employers_select" on public.employers
  for select using (owner_id = auth.uid() or public.is_admin());
create policy "employers_insert" on public.employers
  for insert with check (
    public.is_admin() or (
      owner_id = auth.uid() and
      verification_status = 'pending' and
      rejection_reason = '' and
      is_demo = false
    )
  );
create policy "employers_update" on public.employers
  for update using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
create policy "employers_delete_admin" on public.employers
  for delete using (public.is_admin());

-- CATEGORIES (public read, admin write)
create policy "categories_select_public" on public.categories
  for select using (true);
create policy "categories_insert_admin" on public.categories
  for insert with check (public.is_admin());
create policy "categories_update_admin" on public.categories
  for update using (public.is_admin()) with check (public.is_admin());
create policy "categories_delete_admin" on public.categories
  for delete using (public.is_admin());

-- JOBS (public read strictly approved; only verified employers or admin create)
create policy "jobs_select_approved_owner_admin" on public.jobs
  for select using (
    status = 'approved' or employer_id = auth.uid() or public.is_admin()
  );
create policy "jobs_insert_verified_or_admin" on public.jobs
  for insert with check (
    public.is_admin() or (
      employer_id = auth.uid() and
      status = 'pending' and
      is_featured = false and
      is_demo = false and
      demo_label = '' and
      public.is_approved_employer(auth.uid())
    )
  );
create policy "jobs_update_owner_or_admin" on public.jobs
  for update using (employer_id = auth.uid() or public.is_admin())
  with check (employer_id = auth.uid() or public.is_admin());
create policy "jobs_delete_admin" on public.jobs
  for delete using (public.is_admin());

-- APPLICATIONS (strictly private to seeker, owning employer, and admin)
create policy "applications_select" on public.applications
  for select using (
    seeker_id = auth.uid() or employer_id = auth.uid() or public.is_admin()
  );
create policy "applications_insert_seeker" on public.applications
  for insert with check (
    seeker_id = auth.uid() and
    status = 'submitted' and
    employer_notes = '' and
    exists (
      select 1 from public.jobs j
      where j.id = job_id
        and j.status = 'approved'
        and j.employer_id = employer_id
    )
  );
create policy "applications_update" on public.applications
  for update using (
    seeker_id = auth.uid() or employer_id = auth.uid() or public.is_admin()
  )
  with check (
    seeker_id = auth.uid() or employer_id = auth.uid() or public.is_admin()
  );
create policy "applications_delete_admin" on public.applications
  for delete using (public.is_admin());

-- SAVED JOBS
create policy "saved_jobs_select" on public.saved_jobs
  for select using (user_id = auth.uid() or public.is_admin());
create policy "saved_jobs_insert" on public.saved_jobs
  for insert with check (
    user_id = auth.uid() and exists (
      select 1 from public.jobs j where j.id = job_id and j.status = 'approved'
    )
  );
create policy "saved_jobs_delete" on public.saved_jobs
  for delete using (user_id = auth.uid() or public.is_admin());

-- NOTIFICATIONS
create policy "notifications_select" on public.notifications
  for select using (user_id = auth.uid() or public.is_admin());
create policy "notifications_insert" on public.notifications
  for insert with check (user_id = auth.uid() or public.is_admin());
create policy "notifications_update" on public.notifications
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
create policy "notifications_delete" on public.notifications
  for delete using (user_id = auth.uid() or public.is_admin());

-- ADVERTISEMENTS
create policy "ads_select_active_or_admin" on public.advertisements
  for select using (is_active = true or public.is_admin());
create policy "ads_insert_admin" on public.advertisements
  for insert with check (public.is_admin());
create policy "ads_update_admin" on public.advertisements
  for update using (public.is_admin()) with check (public.is_admin());
create policy "ads_delete_admin" on public.advertisements
  for delete using (public.is_admin());

-- REPORTS
create policy "reports_select" on public.reports
  for select using (reporter_id = auth.uid() or public.is_admin());
create policy "reports_insert" on public.reports
  for insert with check (
    reporter_id = auth.uid() and
    status = 'open' and
    resolution_note = '' and
    exists (select 1 from public.jobs j where j.id = job_id)
  );
create policy "reports_update_admin" on public.reports
  for update using (public.is_admin()) with check (public.is_admin());
create policy "reports_delete_admin" on public.reports
  for delete using (public.is_admin());

-- PAYMENTS (owner read, admin write only)
create policy "payments_select" on public.payments
  for select using (user_id = auth.uid()::text or public.is_admin());
create policy "payments_write_admin" on public.payments
  for all using (public.is_admin()) with check (public.is_admin());

-- SUBSCRIPTIONS (owner read, admin write only)
create policy "subscriptions_select" on public.subscriptions
  for select using (employer_id = auth.uid()::text or public.is_admin());
create policy "subscriptions_write_admin" on public.subscriptions
  for all using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. Supabase Storage Bucket for Private CVs (PDF / DOC / DOCX, max 5 MB)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cvs',
  'cvs',
  false,
  5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

create policy "cvs_upload_own_folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'cvs' and
    (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "cvs_read_authorized" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'cvs' and (
      (storage.foldername(name))[1] = auth.uid()::text or
      public.is_admin() or
      exists (
        select 1 from public.applications a
        where a.employer_id = auth.uid()
          and a.cv_storage_path = name
      )
    )
  );

create policy "cvs_update_own_folder" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'cvs' and
    (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "cvs_delete_own_folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'cvs' and (
      (storage.foldername(name))[1] = auth.uid()::text or public.is_admin()
    )
  );

-- -----------------------------------------------------------------------------
-- 7. Seed Default 17 Ugandan Job Categories (Real reference taxonomy, not jobs)
-- -----------------------------------------------------------------------------
insert into public.categories (id, name, slug, description, is_active, sort_order) values
  ('government', 'Government', 'government', 'Ministries, local governments, and public agencies across Uganda.', true, 1),
  ('ngos', 'NGOs', 'ngos', 'Non-governmental, humanitarian, and development sector roles.', true, 2),
  ('education', 'Education', 'education', 'Schools, universities, lecturing, and training opportunities.', true, 3),
  ('healthcare', 'Healthcare', 'healthcare', 'Doctors, nurses, pharmacists, lab staff, and public health.', true, 4),
  ('engineering', 'Engineering', 'engineering', 'Civil, electrical, mechanical, and telecom engineering.', true, 5),
  ('construction', 'Construction', 'construction', 'Site supervisors, architects, quantity surveyors, and trades.', true, 6),
  ('it', 'IT', 'it', 'Software development, systems administration, data, and support.', true, 7),
  ('banking', 'Banking', 'banking', 'Commercial banking, microfinance, risk, and branch operations.', true, 8),
  ('accounting', 'Accounting', 'accounting', 'Finance officers, auditors, tax specialists, and bookkeepers.', true, 9),
  ('sales', 'Sales', 'sales', 'Business development, retail, telecom, and FMCG sales.', true, 10),
  ('hospitality', 'Hospitality', 'hospitality', 'Hotels, tourism, food & beverage, and customer service.', true, 11),
  ('agriculture', 'Agriculture', 'agriculture', 'Agronomy, agribusiness, extension services, and value chains.', true, 12),
  ('transport', 'Transport', 'transport', 'Logistics, fleet management, supply chain, and drivers.', true, 13),
  ('security', 'Security', 'security', 'Corporate security, guarding operations, and safety officers.', true, 14),
  ('internships', 'Internships', 'internships', 'Graduate traineeships and university internship placements.', true, 15),
  ('remote-jobs', 'Remote Jobs', 'remote-jobs', 'Flexible remote roles open to candidates anywhere in Uganda.', true, 16),
  ('part-time-jobs', 'Part-Time Jobs', 'part-time-jobs', 'Evening, weekend, shift-based, and short-term positions.', true, 17)
on conflict (slug) do nothing;
