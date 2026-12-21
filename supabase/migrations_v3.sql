-- =============================================================================
-- PROMAX JOBS UGANDA — Additive Migration v3 (Non-Destructive)
-- Preserves ALL existing tables and data: profiles, jobs, applications,
-- employer_requests, categories, etc.
-- Run this script once in Supabase Dashboard -> SQL Editor AFTER migrations_v2.sql.
-- Never disables Row Level Security (RLS).
-- =============================================================================

-- 1. Safely allow 'Temporary' in jobs.employment_type check constraint
do $$
begin
  if exists (
    select 1 from information_schema.table_constraints
    where table_schema = 'public'
      and table_name = 'jobs'
      and constraint_name = 'jobs_employment_type_check'
  ) then
    alter table public.jobs drop constraint jobs_employment_type_check;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'jobs'
      and column_name = 'employment_type'
  ) then
    alter table public.jobs
      add constraint jobs_employment_type_check
      check (employment_type in ('Full-time', 'Part-time', 'Contract', 'Temporary', 'Internship'));
  end if;
end $$;

-- 2. Allow 'message' notification type safely
do $$
begin
  if exists (
    select 1 from information_schema.table_constraints
    where table_schema = 'public'
      and table_name = 'notifications'
      and constraint_name = 'notifications_type_check'
  ) then
    alter table public.notifications drop constraint notifications_type_check;
    alter table public.notifications
      add constraint notifications_type_check
      check (type in ('application', 'verification', 'job_status', 'message', 'system'));
  end if;
end $$;

-- 3. Employer can delete their own non-removed job listing (admin can delete any)
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'jobs'
  ) then
    drop policy if exists "jobs_delete_own_or_admin" on public.jobs;
    create policy "jobs_delete_own_or_admin" on public.jobs
      for delete using (
        (employer_id = auth.uid() and status <> 'removed')
        or public.is_admin()
      );
  end if;
end $$;

-- 4. Direct Employer <-> Applicant Messages table with strict RLS
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.applications(id) on delete set null,
  job_id uuid references public.jobs(id) on delete set null,
  job_title text not null default '' check (char_length(job_title) <= 150),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null default '' check (char_length(sender_name) <= 120),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  recipient_name text not null default '' check (char_length(recipient_name) <= 120),
  body text not null check (char_length(body) between 1 and 2000),
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);

create index if not exists idx_messages_sender on public.messages(sender_id, created_at desc);
create index if not exists idx_messages_recipient on public.messages(recipient_id, created_at desc);
create index if not exists idx_messages_application on public.messages(application_id);

alter table public.messages enable row level security;

drop policy if exists "messages_select_participants_or_admin" on public.messages;
create policy "messages_select_participants_or_admin" on public.messages
  for select using (
    sender_id = auth.uid()
    or recipient_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "messages_insert_authenticated_sender" on public.messages;
create policy "messages_insert_authenticated_sender" on public.messages
  for insert with check (
    auth.uid() = sender_id
    and sender_id <> recipient_id
    and (
      public.is_admin()
      or (
        application_id is not null
        and exists (
          select 1
          from public.applications a
          join public.jobs j on j.id = a.job_id
          where a.id = application_id
            and (
              (a.applicant_id = auth.uid() and j.employer_id = recipient_id)
              or (j.employer_id = auth.uid() and a.applicant_id = recipient_id)
            )
        )
      )
    )
  );

drop policy if exists "messages_update_recipient_read_or_admin" on public.messages;
create policy "messages_update_recipient_read_or_admin" on public.messages
  for update using (recipient_id = auth.uid() or public.is_admin())
  with check (recipient_id = auth.uid() or public.is_admin());

-- Prevent recipients from altering message text or participants when marking read
create or replace function public.protect_message_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.application_id := old.application_id;
    new.job_id := old.job_id;
    new.job_title := old.job_title;
    new.sender_id := old.sender_id;
    new.sender_name := old.sender_name;
    new.recipient_id := old.recipient_id;
    new.recipient_name := old.recipient_name;
    new.body := old.body;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_message_cols on public.messages;
create trigger trg_protect_message_cols
  before update on public.messages
  for each row execute function public.protect_message_columns();

-- 5. Performance indexes for Uganda mobile-first filtering
create index if not exists idx_jobs_salary_min on public.jobs(salary_min);
create index if not exists idx_jobs_employment_type on public.jobs(employment_type);

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'notifications'
  ) then
    create index if not exists idx_notifications_user_read
      on public.notifications(user_id, is_read, created_at desc);
  end if;
end $$;
