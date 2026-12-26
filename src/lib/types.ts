export type UserRole = 'super_admin' | 'doctor' | 'assistant';

export type AppointmentStatus =
  | 'Scheduled'
  | 'Confirmed'
  | 'Rescheduled'
  | 'Postponed'
  | 'Completed'
  | 'Cancelled';

export interface Clinic {
  id: string;
  name: string;
  slug: string;
  doctor_name: string;
  doctor_email: string;
  assistant_email: string;
  phone: string;
  address: string;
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
  patient_name: string;
  phone: string;
  email: string;
  appointment_date: string;
  appointment_time: string;
  reason: string;
  status: AppointmentStatus;
  follow_up_days: number | null;
  follow_up_due_date: string | null;
  follow_up_sent: boolean;
  patient_visited_followup: boolean;
  review_sent: boolean;
  no_show_sent?: boolean;
  notes: string;
  source: 'manual' | 'ocr' | 'public_booking';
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
