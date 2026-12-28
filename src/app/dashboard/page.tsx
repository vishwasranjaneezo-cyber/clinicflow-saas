'use client';

import { ChangeEvent, DragEvent, FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  BarChart3,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarOff,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  History,
  ImagePlus,
  Loader2,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  Tv,
  UploadCloud,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ActivityLog, Appointment, AppointmentStatus, BlockedSlot, BrandColor, Clinic, OrganizationType, UserRole } from '@/lib/types';
import { addDaysToDate, buildWhatsAppLink, getTodayIST } from '@/lib/utils';
import QrPosterStudio from '@/components/QrPosterStudio';
import RoiReportTab from '@/components/RoiReportTab';
import PatientHistoryModal from '@/components/PatientHistoryModal';
import HospitalSetupTab from '@/components/HospitalSetupTab';
import LiveQueueTab from '@/components/LiveQueueTab';

type TabKey = 'overview' | 'queue' | 'add' | 'all' | 'hospital' | 'qr' | 'roi' | 'settings';

const badgeStyles: Record<AppointmentStatus, string> = {
  Scheduled: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  Confirmed: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200',
  Rescheduled: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
  Postponed: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
  Completed: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
};

export default function DashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<TabKey>('overview');
  const [role, setRole] = useState<UserRole | null>(null);
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [historySeed, setHistorySeed] = useState<Appointment | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [slotForm, setSlotForm] = useState({
    block_date: getTodayIST(),
    is_full_day: false,
    start_time: '13:00',
    end_time: '15:00',
    reason: 'Lunch Break',
  });
  const [savingSlot, setSavingSlot] = useState(false);
  const [loading, setLoading] = useState(true);
  const [setupIssue, setSetupIssue] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);

  const today = getTodayIST();

  // Add / OCR Form
  const [form, setForm] = useState({
    patient_name: '',
    phone: '',
    email: '',
    appointment_date: today,
    appointment_time: '10:30',
    reason: '',
    follow_up_days: '',
    notes: '',
    send_email: true,
    source: 'manual' as 'manual' | 'ocr',
  });
  const [savingAppt, setSavingAppt] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [photoBase64, setPhotoBase64] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [dragging, setDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);

  // Filters & Edit Modal
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editDraft, setEditDraft] = useState({
    status: 'Scheduled' as AppointmentStatus,
    appointment_date: '',
    appointment_time: '',
    follow_up_days: '',
    notes: '',
  });

  // Settings form
  const [settingsForm, setSettingsForm] = useState({
    name: '',
    doctor_name: '',
    doctor_email: '',
    assistant_email: '',
    phone: '',
    whatsapp_number: '',
    address: '',
    city: '',
    organization_type: 'clinic' as OrganizationType,
    accreditation: '',
    emergency_phone: '',
    total_beds: 0,
    parking_available: false,
    ambulance_available: false,
    insurance_accepted: false,
    languages_spoken: 'English, Hindi',
    brand_color: 'teal' as BrandColor,
    specialty: '',
    bio: '',
    services_list: 'General Consultation, Follow-Up Checkup, Health Checkup, Emergency / Urgent',
    open_time: '09:30',
    close_time: '20:00',
    slot_duration: 30,
    closed_days: 'Sun',
    allow_online_consultation: true,
    allow_whatsapp_booking: true,
    allow_email_booking: true,
    gmb_review_link: '',
    digest_hour: 8,
    consultation_fee: 500,
  });

  const notify = useCallback((msg: string, err = false) => {
    setToast({ msg, err });
    window.clearTimeout((window as unknown as { __cfToast?: number }).__cfToast);
    (window as unknown as { __cfToast?: number }).__cfToast = window.setTimeout(
      () => setToast(null),
      4500
    );
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setSetupIssue(null);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      const { data: profile, error: profErr } = await supabase
        .from('profiles')
        .select('role, clinic_id')
        .eq('id', user.id)
        .single();

      if (profErr || !profile) {
        setSetupIssue(
          'Your account profile was not found in the database. Please verify your profile entry in Supabase.'
        );
        setLoading(false);
        return;
      }

      setRole(profile.role as UserRole);

      if (profile.role === 'super_admin' && !profile.clinic_id) {
        router.push('/admin');
        return;
      }

      if (!profile.clinic_id) {
        setSetupIssue(
          'No hospital or clinic is linked to this account. Please assign a facility in the Super Admin panel (/admin).'
        );
        setLoading(false);
        return;
      }

      const [{ data: c, error: clinicErr }, { data: appts }, { data: logRows }, { data: blockRows }] =
        await Promise.all([
          supabase.from('clinics').select('*').eq('id', profile.clinic_id).single(),
          supabase
            .from('appointments')
            .select('*')
            .eq('clinic_id', profile.clinic_id)
            .order('created_at', { ascending: false }),
          supabase
            .from('activity_logs')
            .select('*')
            .eq('clinic_id', profile.clinic_id)
            .order('created_at', { ascending: false })
            .limit(20),
          supabase
            .from('clinic_blocked_slots')
            .select('*')
            .eq('clinic_id', profile.clinic_id)
            .order('block_date', { ascending: true }),
        ]);

      if (clinicErr || !c) {
        setSetupIssue(
          clinicErr?.message || 'Unable to load facility record. Please contact your administrator.'
        );
        setLoading(false);
        return;
      }

      setClinic(c);
      setSettingsForm({
        name: c.name || '',
        doctor_name: c.doctor_name || '',
        doctor_email: c.doctor_email || '',
        assistant_email: c.assistant_email || '',
        phone: c.phone || '',
        whatsapp_number: c.whatsapp_number || '',
        address: c.address || '',
        city: c.city || '',
        organization_type: (c.organization_type as OrganizationType) || 'clinic',
        accreditation: c.accreditation || '',
        emergency_phone: c.emergency_phone || '',
        total_beds: c.total_beds ?? 0,
        parking_available: Boolean(c.parking_available),
        ambulance_available: Boolean(c.ambulance_available),
        insurance_accepted: Boolean(c.insurance_accepted),
        languages_spoken: c.languages_spoken || 'English, Hindi',
        brand_color: (c.brand_color as BrandColor) || 'teal',
        specialty: c.specialty || '',
        bio: c.bio || '',
        services_list:
          c.services_list ||
          'General Consultation, Follow-Up Checkup, Health Checkup, Emergency / Urgent',
        open_time: c.open_time || '09:30',
        close_time: c.close_time || '20:00',
        slot_duration: c.slot_duration || 30,
        closed_days: c.closed_days ?? 'Sun',
        allow_online_consultation: c.allow_online_consultation !== false,
        allow_whatsapp_booking: c.allow_whatsapp_booking !== false,
        allow_email_booking: c.allow_email_booking !== false,
        gmb_review_link: c.gmb_review_link || '',
        digest_hour: c.digest_hour ?? 8,
        consultation_fee: c.consultation_fee ?? 500,
      });
      setAppointments(appts || []);
      setLogs(logRows || []);
      setBlockedSlots(blockRows || []);
    } catch (err) {
      setSetupIssue((err as Error).message || 'Unexpected error while loading dashboard.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function processPhotoFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please select a valid image file (JPG, PNG, or WEBP).', true);
      return;
    }
    setScanSuccess(false);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1400;
        let w = img.width;
        let h = img.height;
        if (w > maxW) {
          h = Math.round(h * (maxW / w));
          w = maxW;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d')?.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        setPhotoPreview(compressed);
        setPhotoBase64(compressed.split(',')[1]);
        notify('Photo ready! Click "Auto-Fill with AI" to extract appointment details.');
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  }

  function handlePhotoSelect(e: ChangeEvent<HTMLInputElement>) {
    processPhotoFile(e.target.files?.[0]);
    e.target.value = '';
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    processPhotoFile(e.dataTransfer.files?.[0]);
  }

  function clearPhoto() {
    setPhotoPreview('');
    setPhotoBase64('');
    setScanSuccess(false);
  }

  async function runPhotoScan() {
    if (!photoBase64) {
      notify('Please upload a register or prescription photo first.', true);
      return;
    }
    setScanning(true);
    setScanSuccess(false);
    try {
      const res = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base64Data: photoBase64, mimeType: 'image/jpeg' }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Photo scan failed', true);
        return;
      }
      const d = json.data || {};
      setForm((prev) => ({
        ...prev,
        patient_name: d.patientName || prev.patient_name,
        phone: d.phone || prev.phone,
        email: d.email || prev.email,
        appointment_date: d.appointmentDate || prev.appointment_date,
        appointment_time: d.appointmentTime || prev.appointment_time,
        reason: d.reason || prev.reason,
        follow_up_days: d.followUpDays ? String(d.followUpDays) : prev.follow_up_days,
        notes: d.notes || prev.notes,
        source: 'ocr',
      }));
      setScanSuccess(true);
      notify('AI ne details auto-fill kar di! Check karke Save Appointment dabayein.');
    } catch (err) {
      notify((err as Error).message || 'Network error while scanning photo.', true);
    } finally {
      setScanning(false);
    }
  }

  async function saveNewAppointment(e: FormEvent) {
    e.preventDefault();
    if (!clinic) {
      notify(
        'No facility is loaded. Please create and assign a clinic in the Admin Panel (/admin) first.',
        true
      );
      return;
    }
    if (!form.patient_name.trim()) {
      notify('Patient Name is required.', true);
      return;
    }

    setSavingAppt(true);
    try {
      const supabase = createClient();
      const days = parseInt(form.follow_up_days, 10) || 0;
      const followUpDue = days > 0 ? addDaysToDate(form.appointment_date, days) : null;

      const { data: inserted, error } = await supabase
        .from('appointments')
        .insert({
          clinic_id: clinic.id,
          patient_name: form.patient_name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          appointment_date: form.appointment_date,
          appointment_time: form.appointment_time || '10:30',
          reason: form.reason.trim(),
          status: 'Scheduled',
          follow_up_days: days > 0 ? days : null,
          follow_up_due_date: followUpDue,
          notes: form.notes.trim(),
          source: form.source,
        })
        .select()
        .single();

      if (error) {
        notify(`Save error: ${error.message}`, true);
        return;
      }

      await supabase.from('activity_logs').insert({
        clinic_id: clinic.id,
        action: form.source === 'ocr' ? 'OCR_ENTRY' : 'MANUAL_ENTRY',
        appointment_id: inserted.id,
        details: `Added ${inserted.patient_name} for ${inserted.appointment_date}${
          days ? ` (Follow-up: ${days}d)` : ''
        }`,
      });

      if (form.send_email && form.email.trim()) {
        const emailRes = await fetch('/api/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'status',
            appointmentId: inserted.id,
            label: 'Appointment Booked',
          }),
        });
        if (!emailRes.ok) {
          notify('Appointment saved! (Confirmation email could not be sent — check your Resend API key.)');
        } else {
          notify('Appointment saved and confirmation email sent!');
        }
      } else {
        notify('Appointment saved successfully!');
      }

      setForm({
        patient_name: '',
        phone: '',
        email: '',
        appointment_date: today,
        appointment_time: '10:30',
        reason: '',
        follow_up_days: '',
        notes: '',
        send_email: true,
        source: 'manual',
      });
      clearPhoto();
      setTab('overview');
      await loadData();
    } catch (err) {
      notify((err as Error).message || 'Could not save appointment.', true);
    } finally {
      setSavingAppt(false);
    }
  }

  async function quickStatus(a: Appointment, status: AppointmentStatus) {
    try {
      const supabase = createClient();
      const { error } = await supabase.from('appointments').update({ status }).eq('id', a.id);
      if (error) return notify(error.message, true);

      await supabase.from('activity_logs').insert({
        clinic_id: a.clinic_id,
        action: 'STATUS_UPDATE',
        appointment_id: a.id,
        details: `${a.patient_name} -> ${status}`,
      });
      if (a.email) {
        await fetch('/api/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'status', appointmentId: a.id, label: status }),
        });
      }
      notify(`Status updated: ${status}`);
      loadData();
    } catch (err) {
      notify((err as Error).message, true);
    }
  }

  async function markVisited(a: Appointment) {
    const supabase = createClient();
    const { error } = await supabase
      .from('appointments')
      .update({ patient_visited_followup: true })
      .eq('id', a.id);
    if (error) return notify(error.message, true);
    notify(`${a.patient_name} marked as Visited!`);
    loadData();
  }

  async function triggerEmail(type: 'followup' | 'review' | 'digest' | 'noshow', appointmentId?: string) {
    if (!clinic) {
      notify('No facility is loaded.', true);
      return;
    }
    const res = await fetch('/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, appointmentId, clinicId: clinic.id }),
    });
    const json = await res.json();
    notify(json.message || json.error || 'Done', !res.ok);
    if (res.ok) loadData();
  }

  async function addBlockedSlot(e: FormEvent) {
    e.preventDefault();
    if (!clinic) {
      notify('No facility is loaded.', true);
      return;
    }
    setSavingSlot(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('clinic_blocked_slots').insert({
        clinic_id: clinic.id,
        block_date: slotForm.block_date,
        is_full_day: slotForm.is_full_day,
        start_time: slotForm.is_full_day ? '00:00' : slotForm.start_time,
        end_time: slotForm.is_full_day ? '23:59' : slotForm.end_time,
        reason: slotForm.reason.trim(),
      });
      if (error) {
        notify(
          error.message.includes('relation')
            ? 'Please run supabase/upgrade_v2.sql in the Supabase SQL Editor first.'
            : error.message,
          true
        );
        return;
      }
      notify('Leave / time-slot block saved!');
      loadData();
    } finally {
      setSavingSlot(false);
    }
  }

  async function removeBlockedSlot(id: string) {
    const supabase = createClient();
    const { error } = await supabase.from('clinic_blocked_slots').delete().eq('id', id);
    if (error) return notify(error.message, true);
    notify('Blocked slot removed.');
    loadData();
  }

  function openEdit(a: Appointment, forcedStatus?: AppointmentStatus) {
    setEditing(a);
    setEditDraft({
      status: forcedStatus || a.status,
      appointment_date: a.appointment_date,
      appointment_time: a.appointment_time || '10:30',
      follow_up_days: a.follow_up_days ? String(a.follow_up_days) : '',
      notes: a.notes || '',
    });
  }

  async function saveEdit() {
    if (!editing) return;
    setSavingEdit(true);
    try {
      const supabase = createClient();
      const days = parseInt(editDraft.follow_up_days, 10) || 0;
      const due = days > 0 ? addDaysToDate(editDraft.appointment_date, days) : null;

      const { error } = await supabase
        .from('appointments')
        .update({
          status: editDraft.status,
          appointment_date: editDraft.appointment_date,
          appointment_time: editDraft.appointment_time,
          follow_up_days: days > 0 ? days : null,
          follow_up_due_date: due,
          notes: editDraft.notes,
        })
        .eq('id', editing.id);

      if (error) return notify(error.message, true);
      setEditing(null);
      notify('Appointment updated!');
      loadData();
    } finally {
      setSavingEdit(false);
    }
  }

  async function deleteAppt(a: Appointment) {
    if (!confirm(`Delete appointment for ${a.patient_name}?`)) return;
    const supabase = createClient();
    const { error } = await supabase.from('appointments').delete().eq('id', a.id);
    if (error) return notify(error.message, true);
    notify('Appointment deleted.');
    loadData();
  }

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    if (!clinic) {
      notify('No facility is loaded. Please assign a clinic from /admin first.', true);
      return;
    }
    setSavingSettings(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('clinics').update(settingsForm).eq('id', clinic.id);
      if (error) {
        if (error.message.includes('column')) {
          const basicPayload = {
            name: settingsForm.name,
            doctor_name: settingsForm.doctor_name,
            doctor_email: settingsForm.doctor_email,
            assistant_email: settingsForm.assistant_email,
            phone: settingsForm.phone,
            address: settingsForm.address,
            gmb_review_link: settingsForm.gmb_review_link,
            digest_hour: settingsForm.digest_hour,
            consultation_fee: settingsForm.consultation_fee,
          };
          const fallback = await supabase.from('clinics').update(basicPayload).eq('id', clinic.id);
          if (fallback.error) return notify(fallback.error.message, true);
          notify('Basic settings saved! Run supabase/upgrade_v3.sql in Supabase to enable advanced booking options.');
          loadData();
          return;
        }
        return notify(error.message, true);
      }
      notify('Clinic settings saved!');
      loadData();
    } finally {
      setSavingSettings(false);
    }
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  }

  const todayAppointments = appointments
    .filter((a) => a.appointment_date === today)
    .sort((a, b) => a.appointment_time.localeCompare(b.appointment_time));

  const followUpsDue = appointments
    .filter(
      (a) =>
        a.follow_up_due_date &&
        a.follow_up_due_date <= today &&
        !a.patient_visited_followup &&
        a.status !== 'Cancelled'
    )
    .sort((a, b) => (a.follow_up_due_date || '').localeCompare(b.follow_up_due_date || ''));

  const noShows = appointments
    .filter(
      (a) =>
        a.appointment_date < today &&
        !['Completed', 'Cancelled'].includes(a.status)
    )
    .sort((a, b) => b.appointment_date.localeCompare(a.appointment_date));

  const upcoming = appointments
    .filter((a) => a.appointment_date > today && a.status !== 'Cancelled' && a.status !== 'Completed')
    .sort((a, b) =>
      `${a.appointment_date} ${a.appointment_time}`.localeCompare(
        `${b.appointment_date} ${b.appointment_time}`
      )
    );

  const filteredAll = appointments.filter((a) => {
    if (statusFilter && a.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${a.patient_name} ${a.phone} ${a.email} ${a.reason}`.toLowerCase().includes(q);
  });

  const publicBookingUrl =
    typeof window !== 'undefined' && clinic ? `${window.location.origin}/book/${clinic.slug}` : '';

  function exportAppointmentsCsv() {
    const header = [
      'Booking Ref',
      'OPD Token',
      'Patient Name',
      'Phone',
      'Email',
      'Date',
      'Time',
      'Department',
      'Doctor',
      'Visit Mode',
      'Priority',
      'Service / Reason',
      'Status',
      'Source',
      'DPDP Consent',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredAll.map((a) =>
      [
        a.booking_ref || '',
        a.token_number || '',
        a.patient_name,
        a.phone,
        a.email,
        a.appointment_date,
        a.appointment_time,
        a.department_name || '',
        a.doctor_name || clinic?.doctor_name || '',
        a.visit_mode === 'online' ? 'Video/Call' : 'In-Clinic',
        a.priority || 'normal',
        a.service_name || a.reason,
        a.status,
        a.source,
        a.consent_given ? 'YES' : 'NO',
      ]
        .map(esc)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${clinic?.slug || 'clinic'}-appointments-${today}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredAll.length} records to CSV!`);
  }

  function renderCard(a: Appointment, mode: 'today' | 'followup' | 'upcoming' | 'noshow') {
    const clinicName = clinic?.name || 'Clinic';
    const followMsg = `Hello ${a.patient_name}, following up on your consultation at ${clinicName} on ${a.appointment_date}. Your doctor recommended a ${a.follow_up_days || 'scheduled'} day follow-up. Reply to book your next slot.`;
    const noShowMsg = `Hello ${a.patient_name}, we missed you at your scheduled appointment on ${a.appointment_date} (${a.appointment_time}) at ${clinicName}. Would you like to reschedule?`;
    const apptMsg = `Hello ${a.patient_name}, reminder from ${clinicName}: Your appointment is on ${a.appointment_date} at ${a.appointment_time}. Reply to confirm or reschedule.`;
    const reviewMsg = `Hello ${a.patient_name}, thank you for visiting ${clinicName}! We would appreciate a quick Google review: ${clinic?.gmb_review_link || ''}`;

    const waHref = buildWhatsAppLink(
      a.phone,
      mode === 'followup' ? followMsg : mode === 'noshow' ? noShowMsg : apptMsg
    );
    const revWaHref = clinic?.gmb_review_link ? buildWhatsAppLink(a.phone, reviewMsg) : '';

    return (
      <div
        key={a.id}
        className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-teal-200 hover:shadow-sm"
      >
        <div className="flex min-w-[240px] flex-1 items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-50 to-emerald-100 text-sm font-extrabold text-teal-800">
            {(a.patient_name || 'P').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setHistorySeed(a)}
                className="font-bold text-slate-900 hover:text-teal-700 hover:underline text-left"
                title="View patient visit history"
              >
                {a.patient_name}
              </button>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeStyles[a.status]}`}>
                {a.status}
              </span>
              {a.source === 'ocr' && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-200">
                  AI Scan
                </span>
              )}
              {a.source === 'public_booking' && (
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 ring-1 ring-sky-200">
                  Online Portal
                </span>
              )}
              {a.source === 'whatsapp_booking' && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                  WhatsApp Book
                </span>
              )}
              {a.source === 'email_booking' && (
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 ring-1 ring-blue-200">
                  Email Book
                </span>
              )}
              {a.visit_mode === 'online' && (
                <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-700 ring-1 ring-purple-200">
                  Video/Call
                </span>
              )}
              {a.token_number && (
                <span className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-emerald-300">
                  {a.token_number}
                </span>
              )}
              {a.department_name && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-200">
                  {a.department_name}
                </span>
              )}
              {a.consent_given && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                  DPDP ✓
                </span>
              )}
              {a.priority === 'urgent' && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-300">
                  URGENT
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-teal-600" /> {a.appointment_date}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                <Clock className="h-3.5 w-3.5 text-teal-600" /> {a.appointment_time}
              </span>
              {a.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3 w-3" /> {a.phone}
                </span>
              )}
              {a.email && (
                <span className="inline-flex items-center gap-1 truncate">
                  <Mail className="h-3 w-3" /> {a.email}
                </span>
              )}
            </div>
            {a.reason && <div className="mt-1 text-xs text-slate-600">{a.reason}</div>}
            {a.follow_up_due_date && (
              <div className="mt-1.5 inline-flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200/70">
                <span>Follow-up Due: <b>{a.follow_up_due_date}</b></span>
                <span>• Email: {a.follow_up_sent ? 'Sent' : 'Pending'}</span>
                <span>• Visited: {a.patient_visited_followup ? 'YES' : 'NO'}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setHistorySeed(a)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            title="Patient History"
          >
            <History className="h-3.5 w-3.5" /> History
          </button>
          {mode === 'noshow' ? (
            <>
              {a.email && (
                <button
                  onClick={() => triggerEmail('noshow', a.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Mail className="h-3.5 w-3.5" /> {a.no_show_sent ? 'Resend Email' : 'Recovery Email'}
                </button>
              )}
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              )}
              <button
                onClick={() => openEdit(a, 'Rescheduled')}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reschedule
              </button>
              <button
                onClick={() => quickStatus(a, 'Completed')}
                className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Mark Done
              </button>
            </>
          ) : mode === 'followup' ? (
            <>
              <button
                onClick={() => markVisited(a)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <UserCheck className="h-3.5 w-3.5" /> Mark Visited
              </button>
              {a.email && (
                <button
                  onClick={() => triggerEmail('followup', a.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Mail className="h-3.5 w-3.5" /> Send Email
                </button>
              )}
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              )}
              <button
                onClick={() => openEdit(a, 'Rescheduled')}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Book Again
              </button>
            </>
          ) : (
            <>
              {a.status !== 'Confirmed' && a.status !== 'Completed' && (
                <button
                  onClick={() => quickStatus(a, 'Confirmed')}
                  className="rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Confirm
                </button>
              )}
              <button
                onClick={() => openEdit(a, 'Rescheduled')}
                className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Reschedule
              </button>
              <button
                onClick={() => openEdit(a, 'Postponed')}
                className="rounded-lg bg-violet-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
              >
                Postpone
              </button>
              {a.status !== 'Cancelled' && (
                <button
                  onClick={() => quickStatus(a, 'Cancelled')}
                  className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Cancel
                </button>
              )}
              {a.status !== 'Completed' ? (
                <button
                  onClick={() => quickStatus(a, 'Completed')}
                  className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Done
                </button>
              ) : (
                clinic?.gmb_review_link &&
                !a.review_sent && (
                  <>
                    {a.email && (
                      <button
                        onClick={() => triggerEmail('review', a.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
                      >
                        <Star className="h-3.5 w-3.5" /> GMB Review
                      </button>
                    )}
                    {revWaHref && (
                      <a
                        href={revWaHref}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                      >
                        Review WA
                      </a>
                    )}
                  </>
                )
              )}
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WA
                </a>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="panel-bg-3d min-h-screen">
      {/* Modern 3D Gradient Top Bar */}
      <header className="hero-mesh sticky top-0 z-20 text-white shadow-lg no-print">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="icon-pod-3d flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-400 text-lg font-extrabold text-slate-950">
              {(clinic?.name || 'C').slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight sm:text-lg">
                  {clinic?.name || 'ClinicFlow Pro Dashboard'}
                </h1>
                <span className="hidden sm:inline-block rounded-full bg-emerald-400/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-200 ring-1 ring-emerald-300/30">
                  3D Pro
                </span>
              </div>
              <p className="text-xs text-slate-200">
                {clinic?.doctor_name || 'Doctor'} • Today: {today}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {clinic && (
              <a
                href={`/queue/${clinic.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold ring-1 ring-white/20 hover:bg-white/25"
              >
                <Tv className="h-3.5 w-3.5 text-emerald-300" /> TV Queue
              </a>
            )}
            {role === 'super_admin' && (
              <Link
                href="/admin"
                className="rounded-xl bg-white/15 px-3 py-2 text-xs font-bold ring-1 ring-white/20 hover:bg-white/25"
              >
                Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={() => setTab('add')}
              className="btn-3d inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-3.5 py-2 text-xs font-extrabold text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" /> New Appointment
            </button>
            <a
              href="/ClinicFlow_Pro_English_Brochure.pdf"
              download
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold ring-1 ring-white/20 hover:bg-white/25"
            >
              <Download className="h-3.5 w-3.5" /> Guide PDF
            </a>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold ring-1 ring-white/20 hover:bg-white/25"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold ring-1 ring-white/20 hover:bg-white/25"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6">
        {/* Setup Issue Alert (Never silently fail!) */}
        {setupIssue && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 shadow-xs">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <div className="text-sm font-bold">Setup Required</div>
                <p className="mt-0.5 text-xs text-amber-800">{setupIssue}</p>
              </div>
            </div>
            <Link
              href="/admin"
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
            >
              Open Super Admin (/admin)
            </Link>
          </div>
        )}

        {/* Modern 3D Segmented Tab Bar */}
        <div className="panel-3d-shell flex flex-wrap gap-1.5 rounded-2xl p-1.5 w-fit no-print">
          {(
            [
              ['overview', 'Today & Follow-Ups', CalendarCheck],
              ['queue', 'Live OPD Queue', Tv],
              ['add', 'Add / Photo Scan', Camera],
              ['all', 'All Patients', Users],
              ['hospital', 'Depts & Doctors', Building2],
              ['qr', 'QR Posters', QrCode],
              ['roi', 'ROI Report', BarChart3],
              ['settings', 'Settings & Slots', Settings],
            ] as Array<[TabKey, string, typeof CalendarCheck]>
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === key
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              {key === 'overview' && followUpsDue.length + noShows.length > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {followUpsDue.length + noShows.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-14 text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
            <p className="mt-3 text-sm font-medium">Loading clinic dashboard...</p>
          </div>
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {tab === 'overview' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    {
                      label: "Today's Appointments",
                      value: todayAppointments.length,
                      icon: Calendar,
                      grad: 'from-teal-600 to-emerald-600',
                    },
                    {
                      label: 'Follow-Ups Due / Overdue',
                      value: followUpsDue.length,
                      icon: AlertCircle,
                      grad: 'from-amber-500 to-orange-600',
                    },
                    {
                      label: 'Confirmed',
                      value: appointments.filter((a) => a.status === 'Confirmed').length,
                      icon: CheckCircle2,
                      grad: 'from-blue-600 to-indigo-600',
                    },
                    {
                      label: 'Completed Visits',
                      value: appointments.filter((a) => a.status === 'Completed').length,
                      icon: UserCheck,
                      grad: 'from-emerald-600 to-teal-700',
                    },
                  ].map((k) => {
                    const Icon = k.icon;
                    return (
                      <div
                        key={k.label}
                        className={`stat-3d flex items-center justify-between rounded-2xl bg-gradient-to-br ${k.grad} p-5 text-white`}
                      >
                        <div>
                          <div className="text-3xl font-extrabold">{k.value}</div>
                          <div className="mt-0.5 text-xs font-semibold text-white/90">{k.label}</div>
                        </div>
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                          <Icon className="h-5 w-5" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <section className="card-3d space-y-3 rounded-3xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-extrabold text-slate-900">
                      Today&apos;s Appointments <span className="text-xs font-medium text-slate-400">({today})</span>
                    </h2>
                    <div className="flex flex-wrap gap-2 no-print">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3.5 w-3.5" /> Print Schedule
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('queue')}
                        className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
                      >
                        <Tv className="h-3.5 w-3.5" /> Open Queue
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('add')}
                        className="inline-flex items-center gap-1 rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Patient
                      </button>
                    </div>
                  </div>
                  {todayAppointments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-10 text-center">
                      <CalendarCheck className="h-8 w-8 text-slate-300" />
                      <p className="mt-2 text-sm font-semibold text-slate-700">No appointments scheduled for today</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Add your first appointment using AI Photo Scan or the manual entry form.
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setTab('add')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                        >
                          <Camera className="h-3.5 w-3.5" /> Photo Scan / Add
                        </button>
                      </div>
                    </div>
                  ) : (
                    todayAppointments.map((a) => renderCard(a, 'today'))
                  )}
                </section>

                <section className="space-y-3 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/80 to-orange-50/30 p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-base font-bold text-amber-900">
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      Follow-Ups Due / Overdue
                    </h2>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      {followUpsDue.length} pending
                    </span>
                  </div>
                  {followUpsDue.length === 0 ? (
                    <p className="text-xs text-amber-900/70">
                      No overdue follow-ups — all patients are up to date!
                    </p>
                  ) : (
                    followUpsDue.map((a) => renderCard(a, 'followup'))
                  )}
                </section>

                {noShows.length > 0 && (
                  <section className="space-y-3 rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/70 to-white p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="flex items-center gap-2 text-base font-bold text-rose-900">
                        <CalendarOff className="h-4 w-4 text-rose-600" />
                        Missed / No-Show Recovery
                      </h2>
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                        {noShows.length} missed
                      </span>
                    </div>
                    <p className="text-xs text-rose-800/80">
                      These patients missed their scheduled appointment — send a 1-click recovery email or WhatsApp message to rebook them.
                    </p>
                    {noShows.map((a) => renderCard(a, 'noshow'))}
                  </section>
                )}

                <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="text-base font-bold text-slate-900">Upcoming Appointments</h2>
                  {upcoming.length === 0 ? (
                    <p className="text-xs text-slate-500">No upcoming appointments scheduled.</p>
                  ) : (
                    upcoming.slice(0, 12).map((a) => renderCard(a, 'upcoming'))
                  )}
                </section>
              </div>
            )}

            {/* ADD / PHOTO SCAN TAB */}
            {tab === 'add' && (
              <div className="grid gap-5 lg:grid-cols-12">
                {/* Prominent Modern Photo OCR Card */}
                <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs h-fit">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <Sparkles className="h-4 w-4 text-teal-600" /> AI Photo Scan (OCR)
                    </h2>
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 ring-1 ring-teal-200">
                      Gemini AI
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Upload a photo of your register, appointment slip, or prescription — AI will auto-fill the form.
                  </p>

                  {/* Hidden File Inputs */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />

                  {/* Big Visual Dropzone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => !photoPreview && fileInputRef.current?.click()}
                    className={`mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                      dragging
                        ? 'border-teal-600 bg-teal-50'
                        : photoPreview
                          ? 'border-teal-200 bg-slate-50'
                          : 'cursor-pointer border-slate-300 bg-slate-50 hover:border-teal-500 hover:bg-teal-50/40'
                    }`}
                  >
                    {photoPreview ? (
                      <div className="relative w-full">
                        <img
                          src={photoPreview}
                          alt="Uploaded prescription preview"
                          className="mx-auto max-h-64 rounded-xl border border-slate-200 object-contain shadow-xs"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            clearPhoto();
                          }}
                          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-red-600"
                          title="Remove photo"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
                          <UploadCloud className="h-7 w-7" />
                        </div>
                        <p className="mt-3 text-sm font-bold text-slate-800">
                          Click to select a photo
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          or drag &amp; drop an image here (JPG, PNG, WEBP)
                        </p>
                      </>
                    )}
                  </div>

                  {/* Unmistakable Photo Action Buttons */}
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                    >
                      <ImagePlus className="h-4 w-4 text-teal-700" /> Choose Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                    >
                      <Camera className="h-4 w-4 text-teal-700" /> Use Camera
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!photoBase64 || scanning}
                    onClick={runPhotoScan}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:from-teal-800 hover:to-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {scanning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Reading photo with AI...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" /> Auto-Fill with AI
                      </>
                    )}
                  </button>

                  {scanSuccess && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      Details auto-filled! Please verify on the right and click Save.
                    </div>
                  )}
                </section>

                {/* Manual / Auto-Filled Form */}
                <form
                  onSubmit={saveNewAppointment}
                  className="lg:col-span-7 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <h2 className="text-base font-bold text-slate-900">New Appointment Entry</h2>
                    <p className="text-xs text-slate-500">
                      Setting follow-up days triggers an automatic reminder if the patient hasn&apos;t revisited.
                    </p>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-bold text-slate-700">Patient Name *</label>
                      <input
                        required
                        value={form.patient_name}
                        onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                        placeholder="e.g., Rahul Verma"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Phone (WhatsApp)</label>
                      <input
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="9876543210"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Email (Auto reminders)</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="patient@gmail.com"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Appointment Date *</label>
                      <input
                        type="date"
                        required
                        value={form.appointment_date}
                        onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Time</label>
                      <input
                        type="time"
                        value={form.appointment_time}
                        onChange={(e) => setForm({ ...form, appointment_time: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Follow-Up After (Days)
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          value={form.follow_up_days}
                          onChange={(e) => setForm({ ...form, follow_up_days: e.target.value })}
                          placeholder="e.g., 15"
                          className="w-36 rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                        />
                        {['0', '7', '15', '30'].map((d) => {
                          const active = (d === '0' && !form.follow_up_days) || form.follow_up_days === d;
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setForm({ ...form, follow_up_days: d === '0' ? '' : d })}
                              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                                active
                                  ? 'bg-teal-700 text-white'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {d === '0' ? 'No Follow-up' : `${d} Days`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-bold text-slate-700">Reason / Consultation</label>
                      <input
                        value={form.reason}
                        onChange={(e) => setForm({ ...form, reason: e.target.value })}
                        placeholder="Dental checkup / Skin consultation / Fever"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-bold text-slate-700">Notes</label>
                      <textarea
                        rows={2}
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        placeholder="Doctor instructions, medicine notes..."
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                    <input
                      type="checkbox"
                      checked={form.send_email}
                      onChange={(e) => setForm({ ...form, send_email: e.target.checked })}
                      className="h-4 w-4 accent-teal-700"
                    />
                    Send confirmation email to patient (if email is provided)
                  </label>

                  <button
                    type="submit"
                    disabled={savingAppt}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60 sm:w-auto"
                  >
                    {savingAppt ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Save Appointment
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* LIVE QUEUE TAB */}
            {tab === 'queue' && clinic && (
              <LiveQueueTab
                clinic={clinic}
                todayAppointments={todayAppointments}
                onQuickStatus={quickStatus}
              />
            )}

            {/* ALL PATIENTS TAB */}
            {tab === 'all' && (
              <div className="card-3d rounded-3xl p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-extrabold text-slate-900">
                    All Patients <span className="text-slate-400">({filteredAll.length})</span>
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={exportAppointmentsCsv}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Download className="h-3.5 w-3.5" /> Export CSV
                    </button>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name, phone, email..."
                        className="rounded-xl border border-slate-300 py-2 pl-8 pr-3 text-xs outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600"
                    >
                      <option value="">All Status</option>
                      {['Scheduled', 'Confirmed', 'Rescheduled', 'Postponed', 'Completed', 'Cancelled'].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
                {filteredAll.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center text-xs text-slate-500">
                    No patient records found.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                          <th className="rounded-tl-lg p-3 font-bold">Patient</th>
                          <th className="p-3 font-bold">Date &amp; Time</th>
                          <th className="p-3 font-bold">Status</th>
                          <th className="p-3 font-bold">Follow-Up</th>
                          <th className="rounded-tr-lg p-3 font-bold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAll.map((a) => (
                          <tr key={a.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                            <td className="p-3">
                              <div className="font-bold text-slate-900">{a.patient_name}</div>
                              <div className="text-slate-500">{a.phone || '-'}</div>
                              {a.email && <div className="text-slate-500">{a.email}</div>}
                            </td>
                            <td className="p-3">
                              <div className="font-medium text-slate-800">{a.appointment_date}</div>
                              <div className="text-slate-500">{a.appointment_time}</div>
                            </td>
                            <td className="p-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeStyles[a.status]}`}
                              >
                                {a.status}
                              </span>
                            </td>
                            <td className="p-3">
                              {a.follow_up_due_date ? (
                                <>
                                  <div className="font-medium text-slate-800">{a.follow_up_due_date}</div>
                                  <div className="text-slate-500">
                                    Email: {a.follow_up_sent ? 'Sent' : 'Pending'} • Visited:{' '}
                                    {a.patient_visited_followup ? 'YES' : 'NO'}
                                  </div>
                                </>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                              <button
                                onClick={() => setHistorySeed(a)}
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                History
                              </button>
                              <button
                                onClick={() => openEdit(a)}
                                className="rounded-lg bg-blue-600 px-2.5 py-1.5 font-semibold text-white hover:bg-blue-700"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteAppt(a)}
                                className="inline-flex items-center rounded-lg bg-rose-600 p-1.5 text-white hover:bg-rose-700"
                                title="Delete"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* QR POSTERS TAB */}
            {tab === 'hospital' && clinic && (
              <HospitalSetupTab clinic={clinic} onNotify={notify} />
            )}

            {tab === 'qr' && clinic && (
              <QrPosterStudio clinic={clinic} bookingUrl={publicBookingUrl} onNotify={notify} />
            )}

            {/* MONTHLY ROI REPORT TAB */}
            {tab === 'roi' && clinic && (
              <RoiReportTab clinic={clinic} appointments={appointments} onNotify={notify} />
            )}

            {/* SETTINGS & GMB TAB */}
            {tab === 'settings' && (
              <div className="space-y-5">
                {publicBookingUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 to-emerald-50 p-4">
                    <div className="min-w-[220px]">
                      <div className="text-xs font-bold uppercase tracking-wide text-teal-800">
                        Your Customer Booking &amp; Portal Links
                      </div>
                      <div className="mt-0.5 break-all text-sm font-semibold text-teal-950">
                        {publicBookingUrl}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-teal-700">
                        <a href="/clinics" target="_blank" rel="noreferrer" className="hover:underline">
                          All Clinics Directory (/clinics)
                        </a>
                        <a href="/my-appointments" target="_blank" rel="noreferrer" className="hover:underline">
                          Patient Self-Service (/my-appointments)
                        </a>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(publicBookingUrl);
                          notify('Booking link copied! Share it on your Google Profile or WhatsApp.');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Link
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `Hello! Book your appointment at ${clinic?.name || 'our clinic'} online, via WhatsApp, or by email: ${publicBookingUrl}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Share on WA
                      </a>
                      <a
                        href={publicBookingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-2 text-xs font-bold text-teal-800 hover:bg-teal-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open
                      </a>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={saveSettings}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <h2 className="text-base font-bold text-slate-900">Clinic Settings</h2>
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Clinic Name</label>
                      <input
                        value={settingsForm.name}
                        onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                        placeholder="Smile Dental Clinic"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Doctor Name</label>
                      <input
                        value={settingsForm.doctor_name}
                        onChange={(e) => setSettingsForm({ ...settingsForm, doctor_name: e.target.value })}
                        placeholder="Dr. Mehta"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Doctor Email</label>
                      <input
                        type="email"
                        value={settingsForm.doctor_email}
                        onChange={(e) => setSettingsForm({ ...settingsForm, doctor_email: e.target.value })}
                        placeholder="doctor@gmail.com"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Assistant Email (CC)
                      </label>
                      <input
                        type="email"
                        value={settingsForm.assistant_email}
                        onChange={(e) => setSettingsForm({ ...settingsForm, assistant_email: e.target.value })}
                        placeholder="reception@gmail.com"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Clinic Phone</label>
                      <input
                        value={settingsForm.phone}
                        onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                        placeholder="+91 9876543210"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        GMB Google Review Link
                      </label>
                      <input
                        value={settingsForm.gmb_review_link}
                        onChange={(e) => setSettingsForm({ ...settingsForm, gmb_review_link: e.target.value })}
                        placeholder="https://g.page/r/..."
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Avg Consultation Fee (₹ — for ROI Report)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={settingsForm.consultation_fee}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            consultation_fee: parseInt(e.target.value, 10) || 0,
                          })
                        }
                        placeholder="500"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Address</label>
                    <input
                      value={settingsForm.address}
                      onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                      placeholder="Full clinic address"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>

                  {/* v3 Advanced Customer Booking Settings */}
                  <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-4 space-y-3.5">
                    <div>
                      <h3 className="text-sm font-bold text-teal-900">
                        Customer Booking Portal, WhatsApp &amp; Email Options
                      </h3>
                      <p className="text-xs text-slate-600">
                        Patients aapke booking page (/book/{clinic?.slug || 'slug'}) par yeh timings, services aur booking options dekhenge.
                      </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          WhatsApp Booking Number
                        </label>
                        <input
                          value={settingsForm.whatsapp_number}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, whatsapp_number: e.target.value })
                          }
                          placeholder="919876543210 (blank = Clinic Phone)"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          Specialty / Tagline
                        </label>
                        <input
                          value={settingsForm.specialty}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, specialty: e.target.value })
                          }
                          placeholder="e.g. Dentist, Skin Specialist, Physician"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Open Time</label>
                        <input
                          type="time"
                          value={settingsForm.open_time}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, open_time: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Close Time</label>
                        <input
                          type="time"
                          value={settingsForm.close_time}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, close_time: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          Slot Duration (Minutes)
                        </label>
                        <select
                          value={settingsForm.slot_duration}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              slot_duration: parseInt(e.target.value, 10) || 30,
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-600"
                        >
                          <option value={15}>15 mins</option>
                          <option value={20}>20 mins</option>
                          <option value={30}>30 mins</option>
                          <option value={45}>45 mins</option>
                          <option value={60}>60 mins</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          Weekly Closed Days
                        </label>
                        <input
                          value={settingsForm.closed_days}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, closed_days: e.target.value })
                          }
                          placeholder="Sun (or Sun, Wed; blank = open all days)"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-600"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Services Offered (comma separated)
                      </label>
                      <input
                        value={settingsForm.services_list}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, services_list: e.target.value })
                        }
                        placeholder="General Consultation, Follow-Up Checkup, Dental Cleaning"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-600"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Short Clinic Bio (shown to patients)
                      </label>
                      <textarea
                        rows={2}
                        value={settingsForm.bio}
                        onChange={(e) => setSettingsForm({ ...settingsForm, bio: e.target.value })}
                        placeholder="e.g. 12+ years experience in painless dental care and family medicine."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-600"
                      />
                    </div>
                    <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs font-semibold text-slate-700">
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={settingsForm.allow_online_consultation}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              allow_online_consultation: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-teal-700"
                        />
                        Allow Online / Video Consultation
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={settingsForm.allow_whatsapp_booking}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              allow_whatsapp_booking: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-emerald-600"
                        />
                        Allow WhatsApp Booking
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={settingsForm.allow_email_booking}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              allow_email_booking: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-blue-600"
                        />
                        Allow Email Booking
                      </label>
                    </div>
                  </div>

                  {/* v4 Hospital & Facility Profile */}
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3.5">
                    <div>
                      <h3 className="text-sm font-bold text-indigo-950">
                        Hospital / Facility Profile &amp; Branding
                      </h3>
                      <p className="text-xs text-slate-600">
                        Configure directory badges, 24×7 emergency desk, and brand theme color for clinics or multi-specialty hospitals.
                      </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Facility Type</label>
                        <select
                          value={settingsForm.organization_type}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              organization_type: e.target.value as OrganizationType,
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-600"
                        >
                          <option value="clinic">Single Clinic</option>
                          <option value="polyclinic">Polyclinic</option>
                          <option value="hospital">Multi-Specialty Hospital</option>
                          <option value="diagnostic">Diagnostic Center</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">City</label>
                        <input
                          value={settingsForm.city}
                          onChange={(e) => setSettingsForm({ ...settingsForm, city: e.target.value })}
                          placeholder="e.g. Mumbai / Pune / Delhi"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Brand Theme Color</label>
                        <select
                          value={settingsForm.brand_color}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              brand_color: e.target.value as BrandColor,
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-600"
                        >
                          <option value="teal">Teal &amp; Emerald</option>
                          <option value="blue">Royal Blue &amp; Cyan</option>
                          <option value="indigo">Indigo &amp; Violet</option>
                          <option value="emerald">Forest Emerald</option>
                          <option value="rose">Coral Rose</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Accreditation</label>
                        <input
                          value={settingsForm.accreditation}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, accreditation: e.target.value })
                          }
                          placeholder="e.g. NABH / ISO 9001"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">24×7 Emergency Helpline</label>
                        <input
                          value={settingsForm.emergency_phone}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, emergency_phone: e.target.value })
                          }
                          placeholder="+91 9876543210"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Total Beds (Hospital)</label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.total_beds}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              total_beds: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          placeholder="0"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-600"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs font-semibold text-slate-700">
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={settingsForm.ambulance_available}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              ambulance_available: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-rose-600"
                        />
                        24×7 Ambulance Available
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={settingsForm.parking_available}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              parking_available: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-sky-600"
                        />
                        Parking Available
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={settingsForm.insurance_accepted}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              insurance_accepted: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-emerald-600"
                        />
                        Cashless Insurance / TPA Accepted
                      </label>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                    >
                      {savingSettings ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      Save Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerEmail('digest')}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                    >
                      <Send className="h-4 w-4" /> Send Test Doctor Digest Now
                    </button>
                  </div>
                </form>

                {/* Doctor Leave & Time-Slot Blocking */}
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <CalendarOff className="h-4 w-4 text-rose-600" /> Doctor Leave &amp; Time-Slot Blocking
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Block holidays, lunch hours, or surgery breaks — patients will not be able to book those slots online.
                    </p>
                  </div>
                  <form onSubmit={addBlockedSlot} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Date</label>
                      <input
                        type="date"
                        required
                        value={slotForm.block_date}
                        onChange={(e) => setSlotForm({ ...slotForm, block_date: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">From</label>
                      <input
                        type="time"
                        disabled={slotForm.is_full_day}
                        value={slotForm.start_time}
                        onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">To</label>
                      <input
                        type="time"
                        disabled={slotForm.is_full_day}
                        value={slotForm.end_time}
                        onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Reason</label>
                      <input
                        value={slotForm.reason}
                        onChange={(e) => setSlotForm({ ...slotForm, reason: e.target.value })}
                        placeholder="Leave / Lunch Break"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingSlot}
                      className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      {savingSlot ? 'Saving...' : 'Block Slot'}
                    </button>
                  </form>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={slotForm.is_full_day}
                      onChange={(e) => setSlotForm({ ...slotForm, is_full_day: e.target.checked })}
                      className="h-4 w-4 accent-rose-600"
                    />
                    Block entire day (Doctor on Leave)
                  </label>

                  <div className="space-y-2 pt-2">
                    {blockedSlots.length === 0 ? (
                      <p className="text-xs text-slate-400">No dates or time slots are currently blocked.</p>
                    ) : (
                      blockedSlots.map((b) => (
                        <div
                          key={b.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50/50 px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <b className="text-slate-900">{b.block_date}</b>{' '}
                            <span className="text-rose-700 font-semibold">
                              {b.is_full_day ? '(Full Day Leave)' : `(${b.start_time} – ${b.end_time})`}
                            </span>
                            {b.reason && <span className="text-slate-500"> • {b.reason}</span>}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeBlockedSlot(b.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-600 hover:text-white"
                          >
                            <Trash2 className="h-3 w-3" /> Unblock
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="mb-3 text-base font-bold text-slate-900">Recent Activity Log</h2>
                  {logs.length === 0 ? (
                    <p className="text-xs text-slate-500">No activity yet.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {logs.map((l) => (
                        <div key={l.id} className="border-b border-slate-100 pb-2 text-slate-600">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-800">
                            {l.action}
                          </span>{' '}
                          <span className="text-slate-400">
                            • {new Date(l.created_at).toLocaleString()}
                          </span>{' '}
                          — {l.details}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md space-y-3.5 rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Update: {editing.patient_name}</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Status</label>
              <select
                value={editDraft.status}
                onChange={(e) =>
                  setEditDraft({ ...editDraft, status: e.target.value as AppointmentStatus })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {['Scheduled', 'Confirmed', 'Rescheduled', 'Postponed', 'Completed', 'Cancelled'].map(
                  (s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Date</label>
                <input
                  type="date"
                  value={editDraft.appointment_date}
                  onChange={(e) => setEditDraft({ ...editDraft, appointment_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Time</label>
                <input
                  type="time"
                  value={editDraft.appointment_time}
                  onChange={(e) => setEditDraft({ ...editDraft, appointment_time: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Follow-Up Days</label>
              <input
                type="number"
                min={0}
                value={editDraft.follow_up_days}
                onChange={(e) => setEditDraft({ ...editDraft, follow_up_days: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Notes</label>
              <textarea
                rows={2}
                value={editDraft.notes}
                onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={saveEdit}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Patient History Modal */}
      {historySeed && (
        <PatientHistoryModal
          seed={historySeed}
          allAppointments={appointments}
          onClose={() => setHistorySeed(null)}
        />
      )}

      {/* Modern Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold text-white shadow-xl ${
            toast.err ? 'bg-rose-600' : 'bg-slate-900'
          }`}
        >
          {toast.err ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
