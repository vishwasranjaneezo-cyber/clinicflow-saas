-- ClinicFlow v2 Upgrade SQL (Run ONCE in Supabase Dashboard -> SQL Editor)
-- Safe to run multiple times (uses IF NOT EXISTS)

-- 1. Add no_show_sent flag to appointments for automated/manual No-Show Recovery
alter table public.appointments
  add column if not exists no_show_sent boolean not null default false;

-- 2. Add consultation_fee to clinics for Monthly ROI revenue calculation
alter table public.clinics
  add column if not exists consultation_fee integer not null default 500;

-- 3. Create clinic_blocked_slots table for Doctor Leave & Time-Slot Blocking
create table if not exists public.clinic_blocked_slots (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  block_date date not null,
  start_time text not null default '00:00',
  end_time text not null default '23:59',
  is_full_day boolean not null default false,
  reason text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_blocked_slots_clinic_date
  on public.clinic_blocked_slots(clinic_id, block_date);

alter table public.clinic_blocked_slots enable row level security;

drop policy if exists "Super admin manages blocked slots" on public.clinic_blocked_slots;
create policy "Super admin manages blocked slots" on public.clinic_blocked_slots
  for all using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

drop policy if exists "Clinic staff manages own blocked slots" on public.clinic_blocked_slots;
create policy "Clinic staff manages own blocked slots" on public.clinic_blocked_slots
  for all using (clinic_id = public.current_user_clinic_id())
  with check (clinic_id = public.current_user_clinic_id());
