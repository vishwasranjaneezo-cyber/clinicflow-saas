-- Multi-Clinic Appointment & Follow-Up SaaS Schema (Supabase Postgres)
-- Run this entire file in Supabase Dashboard -> SQL Editor -> New Query

create extension if not exists pgcrypto;

-- 1. Clinics Table (one row per SEO/GMB client clinic)
create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  doctor_name text not null default 'Doctor',
  doctor_email text not null,
  assistant_email text default '',
  phone text default '',
  whatsapp_number text default '',
  address text default '',
  city text default '',
  organization_type text not null default 'clinic',
  accreditation text default '',
  emergency_phone text default '',
  total_beds integer not null default 0,
  parking_available boolean not null default false,
  ambulance_available boolean not null default false,
  insurance_accepted boolean not null default false,
  languages_spoken text default 'English, Hindi',
  brand_color text not null default 'teal',
  specialty text default '',
  bio text default '',
  services_list text default 'General Consultation, Follow-Up Checkup, Health Checkup, Emergency / Urgent',
  open_time text default '09:30',
  close_time text default '20:00',
  slot_duration integer not null default 30,
  closed_days text default 'Sun',
  allow_online_consultation boolean not null default true,
  allow_whatsapp_booking boolean not null default true,
  allow_email_booking boolean not null default true,
  gmb_review_link text default '',
  digest_hour integer not null default 8 check (digest_hour >= 0 and digest_hour <= 23),
  consultation_fee integer not null default 500,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. User Profiles Table (links Supabase Auth users to roles & clinics)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text default '',
  role text not null check (role in ('super_admin', 'doctor', 'assistant')),
  clinic_id uuid references public.clinics(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3. Appointments Table (isolated by clinic_id)
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  patient_name text not null,
  phone text default '',
  email text default '',
  appointment_date date not null,
  appointment_time text not null default '10:30',
  reason text default '',
  service_name text default '',
  visit_mode text not null default 'in_clinic',
  priority text not null default 'normal',
  patient_age text default '',
  patient_gender text default '',
  booking_ref text default '',
  status text not null default 'Scheduled' check (
    status in ('Scheduled', 'Confirmed', 'Rescheduled', 'Postponed', 'Completed', 'Cancelled')
  ),
  follow_up_days integer,
  follow_up_due_date date,
  follow_up_sent boolean not null default false,
  patient_visited_followup boolean not null default false,
  review_sent boolean not null default false,
  no_show_sent boolean not null default false,
  notes text default '',
  source text not null default 'manual' check (source in ('manual', 'ocr', 'public_booking', 'whatsapp_booking', 'email_booking')),
  action_token text not null default encode(gen_random_bytes(18), 'hex'),
  created_at timestamptz not null default now()
);

create index if not exists idx_appointments_clinic_date on public.appointments(clinic_id, appointment_date);
create index if not exists idx_appointments_followup_due on public.appointments(follow_up_due_date)
  where follow_up_sent = false and patient_visited_followup = false and status <> 'Cancelled';

-- 4. Activity Logs Table
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid references public.clinics(id) on delete cascade,
  action text not null,
  appointment_id uuid references public.appointments(id) on delete set null,
  details text default '',
  created_at timestamptz not null default now()
);

-- 4b. Clinic Blocked Slots Table (Doctor Leave & Time-Slot Blocking)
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

-- 5. Security Helper Functions (avoid RLS recursion)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_clinic_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select clinic_id from public.profiles where id = auth.uid();
$$;

-- 6. Enable Row Level Security (Multi-Tenant Isolation)
alter table public.clinics enable row level security;
alter table public.profiles enable row level security;
alter table public.appointments enable row level security;
alter table public.activity_logs enable row level security;

-- Clinics Policies
drop policy if exists "Super admin manages clinics" on public.clinics;
create policy "Super admin manages clinics" on public.clinics
  for all using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

drop policy if exists "Clinic staff reads own clinic" on public.clinics;
create policy "Clinic staff reads own clinic" on public.clinics
  for select using (id = public.current_user_clinic_id());

drop policy if exists "Clinic doctor updates own clinic" on public.clinics;
create policy "Clinic doctor updates own clinic" on public.clinics
  for update using (id = public.current_user_clinic_id() and public.current_user_role() in ('doctor', 'assistant'))
  with check (id = public.current_user_clinic_id() and public.current_user_role() in ('doctor', 'assistant'));

-- Profiles Policies
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select using (id = auth.uid() or public.current_user_role() = 'super_admin');

drop policy if exists "Super admin manages profiles" on public.profiles;
create policy "Super admin manages profiles" on public.profiles
  for all using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

-- Appointments Policies
drop policy if exists "Super admin manages all appointments" on public.appointments;
create policy "Super admin manages all appointments" on public.appointments
  for all using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

drop policy if exists "Clinic staff manages own appointments" on public.appointments;
create policy "Clinic staff manages own appointments" on public.appointments
  for all using (clinic_id = public.current_user_clinic_id())
  with check (clinic_id = public.current_user_clinic_id());

-- Activity Logs Policies
drop policy if exists "Super admin reads all logs" on public.activity_logs;
create policy "Super admin reads all logs" on public.activity_logs
  for all using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

drop policy if exists "Clinic staff reads/inserts own logs" on public.activity_logs;
create policy "Clinic staff reads/inserts own logs" on public.activity_logs
  for select using (clinic_id = public.current_user_clinic_id());

drop policy if exists "Clinic staff inserts own logs" on public.activity_logs;
create policy "Clinic staff inserts own logs" on public.activity_logs
  for insert with check (clinic_id = public.current_user_clinic_id());

-- =========================================================================
-- AFTER creating your first user in Supabase Auth -> Users -> Add user:
-- Copy that user's UUID and run this ONCE to make yourself Super Admin:
--
-- insert into public.profiles (id, email, full_name, role, clinic_id)
-- values ('PASTE-USER-UUID-HERE', 'your-agency@gmail.com', 'Agency Admin', 'super_admin', null);
-- =========================================================================
