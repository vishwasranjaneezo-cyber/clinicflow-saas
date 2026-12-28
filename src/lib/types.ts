export type UserRole = 'super_admin' | 'doctor' | 'assistant';

export type OrganizationType = 'clinic' | 'polyclinic' | 'hospital' | 'diagnostic';

export type BrandColor = 'teal' | 'blue' | 'indigo' | 'emerald' | 'rose';

export type AppointmentStatus =
  | 'Scheduled'
  | 'Confirmed'
  | 'Rescheduled'
  | 'Postponed'
  | 'Completed'
  | 'Cancelled';

export type AppointmentSource =
  | 'manual'
  | 'ocr'
  | 'public_booking'
  | 'whatsapp_booking'
  | 'email_booking';

export type VisitMode = 'in_clinic' | 'online';

export type AppointmentPriority = 'normal' | 'followup' | 'urgent';

export interface Department {
  id: string;
  clinic_id: string;
  name: string;
  head_doctor?: string;
  floor_wing?: string;
  description?: string;
  active: boolean;
  created_at?: string;
}

export interface Doctor {
  id: string;
  clinic_id: string;
  department_id?: string | null;
  name: string;
  qualification?: string;
  specialty?: string;
  experience_years?: number;
  consultation_fee?: number;
  languages?: string;
  available_days?: string;
  open_time?: string;
  close_time?: string;
  slot_duration?: number;
  allow_online?: boolean;
  active: boolean;
  created_at?: string;
}

export interface Clinic {
  id: string;
  name: string;
  slug: string;
  doctor_name: string;
  doctor_email: string;
  assistant_email: string;
  phone: string;
  whatsapp_number?: string;
  address: string;
  city?: string;
  organization_type?: OrganizationType;
  accreditation?: string;
  emergency_phone?: string;
  total_beds?: number;
  parking_available?: boolean;
  ambulance_available?: boolean;
  insurance_accepted?: boolean;
  languages_spoken?: string;
  brand_color?: BrandColor;
  specialty?: string;
  bio?: string;
  services_list?: string;
  open_time?: string;
  close_time?: string;
  slot_duration?: number;
  closed_days?: string;
  allow_online_consultation?: boolean;
  allow_whatsapp_booking?: boolean;
  allow_email_booking?: boolean;
  gmb_review_link: string;
  digest_hour: number;
  consultation_fee?: number;
  active: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  clinic_id: string | null;
}

export interface Appointment {
  id: string;
  clinic_id: string;
  department_id?: string | null;
  department_name?: string;
  doctor_id?: string | null;
  doctor_name?: string;
  patient_name: string;
  phone: string;
  email: string;
  appointment_date: string;
  appointment_time: string;
  reason: string;
  service_name?: string;
  visit_mode?: VisitMode;
  priority?: AppointmentPriority;
  patient_age?: string;
  patient_gender?: string;
  booking_ref?: string;
  token_number?: string;
  consent_given?: boolean;
  consent_at?: string | null;
  status: AppointmentStatus;
  follow_up_days: number | null;
  follow_up_due_date: string | null;
  follow_up_sent: boolean;
  patient_visited_followup: boolean;
  review_sent: boolean;
  no_show_sent?: boolean;
  notes: string;
  source: AppointmentSource;
  action_token: string;
  created_at: string;
}

export interface BlockedSlot {
  id: string;
  clinic_id: string;
  block_date: string;
  start_time: string;
  end_time: string;
  is_full_day: boolean;
  reason: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  clinic_id: string | null;
  action: string;
  appointment_id: string | null;
  details: string;
  created_at: string;
}
