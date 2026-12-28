-- ClinicFlow Pro Combined Upgrade SQL (v3 + v4)
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor -> New Query

-- ==================== v3: Patient Portal, WhatsApp & Email ====================
alter table public.clinics
  add column if not exists whatsapp_number text default '',
  add column if not exists specialty text default '',
  add column if not exists bio text default '',
  add column if not exists services_list text default 'General Consultation, Follow-Up Checkup, Health Checkup, Emergency / Urgent',
  add column if not exists open_time text default '09:30',
  add column if not exists close_time text default '20:00',
  add column if not exists slot_duration integer not null default 30,
  add column if not exists closed_days text default 'Sun',
  add column if not exists allow_online_consultation boolean not null default true,
  add column if not exists allow_whatsapp_booking boolean not null default true,
  add column if not exists allow_email_booking boolean not null default true;

alter table public.appointments
  add column if not exists service_name text default '',
  add column if not exists visit_mode text not null default 'in_clinic',
  add column if not exists priority text not null default 'normal',
  add column if not exists patient_age text default '',
  add column if not exists patient_gender text default '',
  add column if not exists booking_ref text default '';

alter table public.appointments drop constraint if exists appointments_source_check;
alter table public.appointments
  add constraint appointments_source_check
  check (source in ('manual', 'ocr', 'public_booking', 'whatsapp_booking', 'email_booking'));

create index if not exists idx_appointments_phone on public.appointments(phone);
create index if not exists idx_appointments_booking_ref on public.appointments(booking_ref);
create index if not exists idx_appointments_slot on public.appointments(clinic_id, appointment_date, appointment_time);

-- ==================== v4: Hospitals, Departments, Multi-Doctor, OPD Tokens & DPDP Consent ====================
alter table public.clinics
  add column if not exists city text default '',
  add column if not exists organization_type text not null default 'clinic',
  add column if not exists accreditation text default '',
  add column if not exists emergency_phone text default '',
  add column if not exists total_beds integer not null default 0,
  add column if not exists parking_available boolean not null default false,
  add column if not exists ambulance_available boolean not null default false,
  add column if not exists insurance_accepted boolean not null default false,
  add column if not exists languages_spoken text default 'English, Hindi',
  add column if not exists brand_color text not null default 'teal';

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  name text not null,
  head_doctor text default '',
  floor_wing text default '',
  description text default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_departments_clinic on public.departments(clinic_id);
alter table public.departments enable row level security;

drop policy if exists "Super admin manages departments" on public.departments;
create policy "Super admin manages departments" on public.departments
  for all using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

drop policy if exists "Clinic staff manages own departments" on public.departments;
create policy "Clinic staff manages own departments" on public.departments
  for all using (clinic_id = public.current_user_clinic_id())
  with check (clinic_id = public.current_user_clinic_id());

create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  department_id uuid references public.departments(id) on delete set null,
  name text not null,
  qualification text default '',
  specialty text default '',
  experience_years integer not null default 0,
  consultation_fee integer not null default 500,
  languages text default 'English, Hindi',
  available_days text default 'Mon, Tue, Wed, Thu, Fri, Sat',
  open_time text default '09:30',
  close_time text default '18:00',
  slot_duration integer not null default 20,
  allow_online boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_doctors_clinic on public.doctors(clinic_id);
create index if not exists idx_doctors_department on public.doctors(department_id);
alter table public.doctors enable row level security;

drop policy if exists "Super admin manages doctors" on public.doctors;
create policy "Super admin manages doctors" on public.doctors
  for all using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

drop policy if exists "Clinic staff manages own doctors" on public.doctors;
create policy "Clinic staff manages own doctors" on public.doctors
  for all using (clinic_id = public.current_user_clinic_id())
  with check (clinic_id = public.current_user_clinic_id());

alter table public.appointments
  add column if not exists department_id uuid references public.departments(id) on delete set null,
  add column if not exists department_name text default '',
  add column if not exists doctor_id uuid references public.doctors(id) on delete set null,
  add column if not exists doctor_name text default '',
  add column if not exists token_number text default '',
  add column if not exists consent_given boolean not null default false,
  add column if not exists consent_at timestamptz;

create index if not exists idx_appointments_doctor_date
  on public.appointments(clinic_id, doctor_id, appointment_date);
create index if not exists idx_appointments_department
  on public.appointments(clinic_id, department_id);

-- ==================== Explicit Role Grants (Keep anon blocked, RLS protects authenticated) ====================
grant usage on schema public to authenticated, service_role;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.clinics, public.appointments, public.activity_logs, public.clinic_blocked_slots, public.departments, public.doctors to authenticated;
grant select, insert, update, delete on public.clinics, public.profiles, public.appointments, public.activity_logs, public.clinic_blocked_slots, public.departments, public.doctors to service_role;
grant all privileges on all sequences in schema public to authenticated, service_role;
revoke execute on function public.current_user_clinic_id() from public, anon;
revoke execute on function public.current_user_role() from public, anon;
grant execute on function public.current_user_clinic_id() to authenticated;
grant execute on function public.current_user_role() to authenticated;
