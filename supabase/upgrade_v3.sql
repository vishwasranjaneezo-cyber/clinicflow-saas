-- ClinicFlow v3 Upgrade SQL (Run ONCE in Supabase Dashboard -> SQL Editor)
-- Safe to run multiple times (uses IF NOT EXISTS)
-- Adds Customer/Patient Portal, WhatsApp & Email Booking, Timings, Services & Visit Modes

-- 1. Clinic advanced booking configuration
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

-- 2. Appointment advanced fields (Visit Mode, Service, Priority, Booking Ref, Patient Info)
alter table public.appointments
  add column if not exists service_name text default '',
  add column if not exists visit_mode text not null default 'in_clinic',
  add column if not exists priority text not null default 'normal',
  add column if not exists patient_age text default '',
  add column if not exists patient_gender text default '',
  add column if not exists booking_ref text default '';

-- 3. Update source constraint to allow whatsapp_booking & email_booking
alter table public.appointments drop constraint if exists appointments_source_check;
alter table public.appointments
  add constraint appointments_source_check
  check (source in ('manual', 'ocr', 'public_booking', 'whatsapp_booking', 'email_booking'));

-- 4. Helpful indexes for fast Patient Portal lookup & double-booking checks
create index if not exists idx_appointments_phone on public.appointments(phone);
create index if not exists idx_appointments_booking_ref on public.appointments(booking_ref);
create index if not exists idx_appointments_slot on public.appointments(clinic_id, appointment_date, appointment_time);
