'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Ambulance,
  Award,
  BedDouble,
  Building2,
  Calendar,
  CalendarOff,
  CalendarPlus,
  Car,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  IndianRupee,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Printer,
  ShieldCheck,
  Star,
  Stethoscope,
  Sun,
  Sunrise,
  Sunset,
  UserRound,
  Video,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  buildIcsContent,
  buildMailtoLink,
  buildMapsUrl,
  buildWhatsAppLink,
  formatOrgTypeLabel,
  formatTime12h,
  generateTimeSlots,
  getBrandGradient,
  getCurrentTimeIST,
  getDayShortName,
  getNextDaysIST,
  getTodayIST,
  groupSlotsByPeriod,
} from '@/lib/utils';

interface PublicClinic {
  name: string;
  slug: string;
  doctor_name: string;
  organization_type: string;
  city: string;
  accreditation: string;
  emergency_phone: string;
  total_beds: number;
  parking_available: boolean;
  ambulance_available: boolean;
  insurance_accepted: boolean;
  languages_spoken: string;
  brand_color: string;
  specialty: string;
  bio: string;
  phone: string;
  whatsapp_number: string;
  contact_email: string;
  address: string;
  gmb_review_link: string;
  consultation_fee: number;
  open_time: string;
  close_time: string;
  slot_duration: number;
  closed_days: string;
  services: string[];
  allow_online_consultation: boolean;
  allow_whatsapp_booking: boolean;
  allow_email_booking: boolean;
}

interface DeptItem {
  id: string;
  name: string;
  head_doctor?: string;
  floor_wing?: string;
  description?: string;
}

interface DocItem {
  id: string;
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
}

interface BlockedSlotInfo {
  id: string;
  block_date: string;
  start_time: string;
  end_time: string;
  is_full_day: boolean;
  reason: string;
}

interface BookedResult {
  id: string;
  booking_ref: string;
  token_number: string;
  department_name: string;
  doctor_name: string;
  date: string;
  time: string;
  visit_mode: 'in_clinic' | 'online';
  service_name: string;
  whatsappUrl: string;
  googleCalendarUrl: string;
  manageUrl: string;
  rescheduleUrl: string;
  source: 'public_booking' | 'whatsapp_booking' | 'email_booking';
}

export default function PublicBookingPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';

  const [clinic, setClinic] = useState<PublicClinic | null>(null);
  const [departments, setDepartments] = useState<DeptItem[]>([]);
  const [doctors, setDoctors] = useState<DocItem[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlotInfo[]>([]);
  const [bookedTimes, setBookedTimes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState('');
  const [booked, setBooked] = useState<BookedResult | null>(null);
  const [submittingMode, setSubmittingMode] = useState<'' | 'online' | 'whatsapp' | 'email'>('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [consentGiven, setConsentGiven] = useState(true);

  const quickDays = useMemo(() => getNextDaysIST(7), []);
  const today = getTodayIST();

  const [form, setForm] = useState({
    patient_name: '',
    phone: '',
    email: '',
    patient_age: '',
    patient_gender: '',
    appointment_date: today,
    appointment_time: '',
    department_id: '',
    doctor_id: '',
    service_name: '',
    visit_mode: 'in_clinic' as 'in_clinic' | 'online',
    priority: 'normal' as 'normal' | 'followup' | 'urgent',
    reason: '',
  });

  useEffect(() => {
    if (!slug) return;
    setLoadingSlots(true);
    const qs = new URLSearchParams({
      slug,
      date: form.appointment_date,
      ...(form.doctor_id ? { doctor_id: form.doctor_id } : {}),
    });
    fetch(`/api/public/book?${qs.toString()}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.clinic) {
          setClinic(j.clinic);
          setDepartments(j.departments || []);
          setDoctors(j.doctors || []);
          setBlockedSlots(j.blockedSlots || []);
          setBookedTimes(j.bookedTimes || []);
          setForm((prev) => ({
            ...prev,
            service_name: prev.service_name || j.clinic.services?.[0] || '',
          }));
        } else {
          setError(j.error || 'Clinic / Hospital not found');
        }
      })
      .catch(() => setError('Unable to load booking page'))
      .finally(() => {
        setLoading(false);
        setLoadingSlots(false);
      });
  }, [slug, form.appointment_date, form.doctor_id]);

  const filteredDoctors = useMemo(() => {
    if (!form.department_id) return doctors;
    return doctors.filter((d) => d.department_id === form.department_id);
  }, [doctors, form.department_id]);

  const selectedDoctor = useMemo(
    () => doctors.find((d) => d.id === form.doctor_id) || null,
    [doctors, form.doctor_id]
  );

  const selectedDepartment = useMemo(
    () => departments.find((d) => d.id === form.department_id) || null,
    [departments, form.department_id]
  );

  const activeOpenTime = selectedDoctor?.open_time || clinic?.open_time || '09:30';
  const activeCloseTime = selectedDoctor?.close_time || clinic?.close_time || '20:00';
  const activeSlotDur = selectedDoctor?.slot_duration || clinic?.slot_duration || 30;
  const activeFee = selectedDoctor?.consultation_fee ?? clinic?.consultation_fee ?? 500;
  const activeAllowOnline = selectedDoctor
    ? selectedDoctor.allow_online !== false
    : clinic?.allow_online_consultation !== false;

  const closedDaysList = useMemo(() => {
    if (selectedDoctor?.available_days) {
      const avail = selectedDoctor.available_days
        .split(',')
        .map((s) => s.trim().toLowerCase().slice(0, 3))
        .filter(Boolean);
      return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].filter((d) => !avail.includes(d));
    }
    if (!clinic?.closed_days) return [];
    return clinic.closed_days
      .split(',')
      .map((s) => s.trim().toLowerCase().slice(0, 3))
      .filter(Boolean);
  }, [clinic, selectedDoctor]);

  const isClosedDay = useMemo(() => {
    if (!form.appointment_date || closedDaysList.length === 0) return false;
    return closedDaysList.includes(getDayShortName(form.appointment_date).toLowerCase());
  }, [closedDaysList, form.appointment_date]);

  const isFullDayLeave = blockedSlots.some((b) => b.is_full_day);

  const allSlots = useMemo(
    () => generateTimeSlots(activeOpenTime, activeCloseTime, activeSlotDur),
    [activeOpenTime, activeCloseTime, activeSlotDur]
  );

  const getSlotStatus = (t: string): 'available' | 'booked' | 'blocked' | 'past' => {
    if (isClosedDay || isFullDayLeave) return 'blocked';
    const isBlocked = blockedSlots.some((b) => t >= b.start_time && t <= b.end_time);
    if (isBlocked) return 'blocked';
    if (bookedTimes.includes(t)) return 'booked';
    if (form.appointment_date === today && t <= getCurrentTimeIST()) return 'past';
    return 'available';
  };

  const groupedSlots = useMemo(() => groupSlotsByPeriod(allSlots), [allSlots]);

  const selectedSlotAvailable =
    Boolean(form.appointment_time) && getSlotStatus(form.appointment_time) === 'available';

  async function submitBooking(source: 'public_booking' | 'whatsapp_booking' | 'email_booking') {
    setError('');
    if (!consentGiven) {
      setError('Please check the Privacy Policy & Data Consent box to continue.');
      return;
    }
    if (!form.patient_name.trim() || !form.phone.trim()) {
      setError('Please enter your Full Name and Mobile Number.');
      return;
    }
    if (isClosedDay || isFullDayLeave) {
      setError('This date is unavailable. Please choose another date.');
      return;
    }
    if (!form.appointment_time || !selectedSlotAvailable) {
      setError('Please select one of the available time slots.');
      return;
    }

    const modeKey =
      source === 'whatsapp_booking' ? 'whatsapp' : source === 'email_booking' ? 'email' : 'online';
    setSubmittingMode(modeKey);

    try {
      const res = await fetch('/api/public/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          slug,
          source,
          department_id: form.department_id || null,
          department_name: selectedDepartment?.name || '',
          doctor_id: form.doctor_id || null,
          doctor_name: selectedDoctor?.name || clinic?.doctor_name || '',
          consent_given: consentGiven,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Booking failed');
        return;
      }

      const result: BookedResult = {
        id: json.appointment.id,
        booking_ref: json.appointment.booking_ref,
        token_number: json.appointment.token_number || '',
        department_name: json.appointment.department_name || selectedDepartment?.name || '',
        doctor_name: json.appointment.doctor_name || selectedDoctor?.name || clinic?.doctor_name || '',
        date: json.appointment.date,
        time: json.appointment.time,
        visit_mode: json.appointment.visit_mode || form.visit_mode,
        service_name: json.appointment.service_name || form.service_name,
        whatsappUrl: json.whatsappUrl || '',
        googleCalendarUrl: json.googleCalendarUrl || '',
        manageUrl: json.manageUrl || '/my-appointments',
        rescheduleUrl: json.rescheduleUrl || '',
        source,
      };
      setBooked(result);

      if (source === 'whatsapp_booking' && result.whatsappUrl) {
        window.open(result.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
      if (source === 'email_booking' && clinic?.contact_email) {
        const subject = `Appointment Request (${result.booking_ref} / ${result.token_number}) — ${form.patient_name}`;
        const body = [
          `Namaste ${result.doctor_name},`,
          ``,
          `Booking Ref: ${result.booking_ref} | Token: ${result.token_number}`,
          result.department_name ? `Department: ${result.department_name}` : '',
          `Patient Name: ${form.patient_name}`,
          `Mobile: ${form.phone}`,
          `Date: ${result.date} | Time: ${formatTime12h(result.time)}`,
          `Mode: ${result.visit_mode === 'online' ? 'Online / Video Consultation' : 'In-Clinic Visit'}`,
          form.service_name ? `Service: ${form.service_name}` : '',
          form.reason ? `Problem: ${form.reason}` : '',
          ``,
          `Please confirm my appointment. Thank you!`,
        ]
          .filter(Boolean)
          .join('\n');
        window.location.href = buildMailtoLink(clinic.contact_email, subject, body);
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmittingMode('');
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    submitBooking('public_booking');
  }

  function downloadIcs() {
    if (!booked || !clinic) return;
    const ics = buildIcsContent({
      uid: booked.id,
      title: `Appointment: ${clinic.name} (${booked.doctor_name})`,
      date: booked.date,
      time: booked.time,
      durationMins: activeSlotDur,
      details: `Booking Ref: ${booked.booking_ref}\nToken: ${booked.token_number}\nService: ${booked.service_name || 'Consultation'}`,
      location:
        booked.visit_mode === 'online' ? 'Online / Video Call' : clinic.address || clinic.name,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `appointment-${booked.booking_ref}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderSlotGroup(label: string, Icon: typeof Sunrise, list: string[]) {
    if (list.length === 0) return null;
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
          <Icon className="h-3.5 w-3.5 text-teal-600" /> {label}
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2">
          {list.map((t) => {
            const st = getSlotStatus(t);
            const active = form.appointment_time === t && st === 'available';
            const disabled = st !== 'available';
            return (
              <button
                key={t}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setError('');
                  setForm({ ...form, appointment_time: t });
                }}
                className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                  active
                    ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                    : st === 'available'
                    ? 'border-slate-200 bg-white text-slate-800 hover:border-teal-500 hover:bg-teal-50'
                    : st === 'booked'
                    ? 'border-amber-100 bg-amber-50/70 text-amber-500 line-through cursor-not-allowed'
                    : 'border-slate-100 bg-slate-100 text-slate-400 line-through cursor-not-allowed'
                }`}
              >
                {formatTime12h(t)}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <div className="p-16 text-center text-sm font-medium text-slate-500">
          Loading booking page...
        </div>
        <SiteFooter />
      </div>
    );
  }

  if (!clinic) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <div className="mx-auto max-w-md p-8 text-center">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <h1 className="text-lg font-extrabold text-slate-900">Hospital / Clinic Not Found</h1>
            <p className="mt-1 text-sm text-slate-500">{error || 'Invalid booking link.'}</p>
            <Link
              href="/clinics"
              className="mt-4 inline-block rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
            >
              Browse All Hospitals &amp; Clinics
            </Link>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  const grad = getBrandGradient(clinic.brand_color);
  const mapsUrl = clinic.address ? buildMapsUrl(clinic.name, clinic.address) : '';
  const quickChatWa =
    clinic.allow_whatsapp_booking && (clinic.whatsapp_number || clinic.phone)
      ? buildWhatsAppLink(
          clinic.whatsapp_number || clinic.phone,
          `Namaste ${clinic.name}, mujhe appointment book karna hai. Please help.`
        )
      : '';
  const quickMailHref =
    clinic.allow_email_booking && clinic.contact_email
      ? buildMailtoLink(
          clinic.contact_email,
          `Appointment Inquiry — ${clinic.name}`,
          `Namaste ${clinic.name},\n\nMujhe appointment book karna hai.\n\nName: ${form.patient_name || ''}\nPhone: ${form.phone || ''}\nDepartment: ${selectedDepartment?.name || ''}\nDoctor: ${selectedDoctor?.name || clinic.doctor_name}\nDate: ${form.appointment_date}\nTime: ${form.appointment_time ? formatTime12h(form.appointment_time) : ''}\nReason: ${form.reason || ''}\n\nThank you!`
        )
      : '';

  return (
    <div className="panel-bg-3d min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        <div className="print-card overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
          {/* Branded Hospital/Clinic Header */}
          <div className={`bg-gradient-to-r ${grad} p-6 sm:p-7 text-white`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                    {formatOrgTypeLabel(clinic.organization_type)}
                  </span>
                  {clinic.accreditation && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                      <Award className="h-3 w-3" /> {clinic.accreditation}
                    </span>
                  )}
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
                    {clinic.specialty}
                  </span>
                </div>
                <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold">{clinic.name}</h1>
                <p className="text-sm font-semibold text-white/90">
                  {selectedDoctor ? `${selectedDoctor.name} ${selectedDoctor.qualification ? `(${selectedDoctor.qualification})` : ''}` : clinic.doctor_name}
                </p>
                {clinic.bio && <p className="mt-1.5 max-w-2xl text-xs text-white/85">{clinic.bio}</p>}
              </div>

              {activeFee > 0 && (
                <div className="rounded-2xl bg-white/15 px-4 py-2.5 text-right backdrop-blur-sm">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-white/85">
                    Consultation Fee
                  </div>
                  <div className="inline-flex items-center text-2xl font-extrabold">
                    <IndianRupee className="h-4 w-4" />
                    {activeFee}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/90">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {formatTime12h(activeOpenTime)} –{' '}
                {formatTime12h(activeCloseTime)}
              </span>
              {clinic.phone && (
                <a href={`tel:${clinic.phone}`} className="inline-flex items-center gap-1 hover:underline">
                  <Phone className="h-3.5 w-3.5" /> {clinic.phone}
                </a>
              )}
              {clinic.emergency_phone && (
                <a
                  href={`tel:${clinic.emergency_phone}`}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 font-extrabold text-white"
                >
                  <PhoneCall className="h-3 w-3" /> 24×7 Emergency: {clinic.emergency_phone}
                </a>
              )}
              {clinic.address && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {clinic.city ? `${clinic.city}, ` : ''}
                  {clinic.address}
                </span>
              )}
            </div>

            {/* Facility Badges */}
            <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-bold">
              {clinic.total_beds > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1">
                  <BedDouble className="h-3 w-3" /> {clinic.total_beds} Beds
                </span>
              )}
              {clinic.ambulance_available && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1">
                  <Ambulance className="h-3 w-3" /> Ambulance
                </span>
              )}
              {clinic.parking_available && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1">
                  <Car className="h-3 w-3" /> Parking
                </span>
              )}
              {clinic.insurance_accepted && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1">
                  <ShieldCheck className="h-3 w-3" /> Cashless Insurance / TPA
                </span>
              )}
            </div>

            <div className="no-print mt-4 flex flex-wrap gap-2">
              {quickChatWa && (
                <a
                  href={quickChatWa}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Desk
                </a>
              )}
              {quickMailHref && (
                <a
                  href={quickMailHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
                >
                  <Mail className="h-3.5 w-3.5" /> Direct Email
                </a>
              )}
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
                >
                  <MapPin className="h-3.5 w-3.5" /> Directions
                </a>
              )}
              {clinic.gmb_review_link && (
                <a
                  href={clinic.gmb_review_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
                >
                  <Star className="h-3.5 w-3.5" /> Reviews
                </a>
              )}
            </div>
          </div>

          <div className="p-6 sm:p-7">
            {booked ? (
              <div className="mx-auto max-w-xl rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-6 sm:p-8 text-center space-y-5">
                <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Appointment Slip Generated!
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    The hospital / clinic staff will confirm your slot shortly. Confirmation details, calendar invite, and self-service links have been sent if you provided an email.
                  </p>
                </div>

                {/* Big Token + Ref Strip */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-slate-900 p-3.5 text-white">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      OPD Queue Token
                    </div>
                    <div className="mt-0.5 font-mono text-2xl font-extrabold text-emerald-300">
                      {booked.token_number || 'OPD-001'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-teal-200 bg-teal-50 p-3.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                      Booking Reference
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(booked.booking_ref);
                        setCopiedRef(true);
                        setTimeout(() => setCopiedRef(false), 2000);
                      }}
                      className="mt-0.5 inline-flex items-center gap-1 font-mono text-xl font-extrabold text-teal-900"
                    >
                      {booked.booking_ref} <Copy className="h-3.5 w-3.5" />
                    </button>
                    {copiedRef && <div className="text-[10px] font-bold text-emerald-700">Copied!</div>}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 text-left text-xs text-slate-700 space-y-1.5">
                  <div>
                    <b>Facility:</b> {clinic.name}
                  </div>
                  {booked.department_name && (
                    <div>
                      <b>Department:</b> {booked.department_name}
                    </div>
                  )}
                  <div>
                    <b>Doctor:</b> {booked.doctor_name}
                  </div>
                  <div>
                    <b>Date &amp; Time:</b> {booked.date} at {formatTime12h(booked.time)}
                  </div>
                  <div>
                    <b>Visit Mode:</b>{' '}
                    {booked.visit_mode === 'online'
                      ? 'Online / Video Consultation'
                      : 'In-Clinic / Hospital OPD'}
                  </div>
                  {booked.service_name && (
                    <div>
                      <b>Service:</b> {booked.service_name}
                    </div>
                  )}
                  <div className="pt-1 text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> Privacy Policy &amp; DPDP Consent Recorded
                  </div>
                </div>

                <div className="no-print grid gap-2.5 sm:grid-cols-2">
                  {booked.whatsappUrl && (
                    <a
                      href={booked.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-4 w-4" /> Send on WhatsApp
                    </a>
                  )}
                  {booked.googleCalendarUrl && (
                    <a
                      href={booked.googleCalendarUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-800"
                    >
                      <CalendarPlus className="h-4 w-4" /> Google Calendar
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
                  >
                    <Printer className="h-4 w-4" /> Print OPD Slip
                  </button>
                  <button
                    type="button"
                    onClick={downloadIcs}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-4 w-4" /> Download .ics
                  </button>
                  {booked.rescheduleUrl && (
                    <Link
                      href={booked.rescheduleUrl.replace(/^https?:\/\/[^/]+/, '')}
                      className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-800 hover:bg-blue-100"
                    >
                      <Calendar className="h-4 w-4" /> Need to Change Slot? Reschedule Here
                    </Link>
                  )}
                </div>

                <div className="no-print flex flex-wrap items-center justify-center gap-4 text-xs">
                  <Link href="/my-appointments" className="font-bold text-teal-700 hover:underline">
                    View My Appointments
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setBooked(null);
                      setForm({ ...form, appointment_time: '', reason: '' });
                    }}
                    className="font-semibold text-slate-600 hover:underline"
                  >
                    Book Another Slot
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-6">
                {/* Hospital Department Picker (if multi-department) */}
                {departments.length > 0 && (
                  <div>
                    <label className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-indigo-700">
                      Select Department
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, department_id: '', doctor_id: '', appointment_time: '' })
                        }
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                          !form.department_id
                            ? 'border-indigo-700 bg-indigo-700 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        All Departments
                      </button>
                      {departments.map((dept) => (
                        <button
                          key={dept.id}
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              department_id: dept.id,
                              doctor_id: '',
                              appointment_time: '',
                            })
                          }
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                            form.department_id === dept.id
                              ? 'border-indigo-700 bg-indigo-700 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-400'
                          }`}
                        >
                          {dept.name}
                          {dept.floor_wing ? ` (${dept.floor_wing})` : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Multi-Doctor Picker (if doctors configured) */}
                {filteredDoctors.length > 0 && (
                  <div>
                    <label className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-600">
                      Choose Doctor
                    </label>
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredDoctors.map((doc) => {
                        const active = form.doctor_id === doc.id;
                        return (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() =>
                              setForm({ ...form, doctor_id: doc.id, appointment_time: '' })
                            }
                            className={`rounded-2xl border p-3.5 text-left transition ${
                              active
                                ? 'border-teal-700 bg-teal-50 ring-2 ring-teal-200'
                                : 'border-slate-200 bg-white hover:border-teal-400'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-indigo-500 text-white">
                                <UserRound className="h-4 w-4" />
                              </div>
                              <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
                                ₹{doc.consultation_fee ?? clinic.consultation_fee}
                              </span>
                            </div>
                            <div className="mt-2 text-sm font-extrabold text-slate-900">{doc.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {doc.specialty || doc.qualification || 'Specialist'}
                              {doc.experience_years ? ` • ${doc.experience_years}+ yrs` : ''}
                            </div>
                            <div className="mt-1 text-[10px] font-semibold text-teal-700">
                              {formatTime12h(doc.open_time || clinic.open_time)} –{' '}
                              {formatTime12h(doc.close_time || clinic.close_time)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Visit Mode & Priority */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-600">
                      Visit Mode
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, visit_mode: 'in_clinic' })}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                          form.visit_mode === 'in_clinic'
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Building2 className="h-4 w-4" /> In-Clinic / OPD
                      </button>
                      {activeAllowOnline ? (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, visit_mode: 'online' })}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                            form.visit_mode === 'online'
                              ? 'border-indigo-700 bg-indigo-700 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Video className="h-4 w-4" /> Video / Call
                        </button>
                      ) : (
                        <div className="flex items-center justify-center rounded-xl border border-slate-100 bg-slate-50 px-2 py-2.5 text-[11px] font-medium text-slate-400">
                          OPD Only
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-600">
                      Priority / Type
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { key: 'normal', label: 'Normal' },
                        { key: 'followup', label: 'Follow-Up' },
                        { key: 'urgent', label: 'Urgent' },
                      ].map((p) => (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              priority: p.key as 'normal' | 'followup' | 'urgent',
                            })
                          }
                          className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                            form.priority === p.key
                              ? p.key === 'urgent'
                                ? 'border-rose-600 bg-rose-600 text-white'
                                : 'border-teal-700 bg-teal-50 text-teal-800'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Services */}
                {clinic.services && clinic.services.length > 0 && (
                  <div>
                    <label className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-600">
                      Service / Consultation
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {clinic.services.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setForm({ ...form, service_name: s })}
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                            form.service_name === s
                              ? 'border-teal-700 bg-teal-700 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-400'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Date Picker */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
                      Choose Date
                    </label>
                    <input
                      type="date"
                      min={today}
                      value={form.appointment_date}
                      onChange={(e) => {
                        setError('');
                        setForm({ ...form, appointment_date: e.target.value, appointment_time: '' });
                      }}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold outline-none focus:border-teal-600"
                    />
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {quickDays.map((d) => {
                      const active = form.appointment_date === d.date;
                      const closed = closedDaysList.includes(getDayShortName(d.date).toLowerCase());
                      return (
                        <button
                          key={d.date}
                          type="button"
                          onClick={() => {
                            setError('');
                            setForm({ ...form, appointment_date: d.date, appointment_time: '' });
                          }}
                          className={`min-w-[82px] shrink-0 rounded-xl border px-3 py-2 text-center transition ${
                            active
                              ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                              : closed
                              ? 'border-slate-200 bg-slate-100 text-slate-400'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-teal-500'
                          }`}
                        >
                          <div className="text-[10px] font-bold uppercase">{d.day}</div>
                          <div className="text-xs font-extrabold mt-0.5">{d.label}</div>
                          {closed && <div className="text-[9px] font-semibold">Closed</div>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Alerts */}
                {isClosedDay && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
                    <CalendarOff className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {selectedDoctor ? `${selectedDoctor.name}` : 'This facility'} is unavailable on {getDayShortName(form.appointment_date)}. Please select another date.
                    </span>
                  </div>
                )}

                {!isClosedDay && isFullDayLeave && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                    <CalendarOff className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Doctor unavailable on {form.appointment_date}
                      {blockedSlots.find((b) => b.is_full_day)?.reason
                        ? ` (${blockedSlots.find((b) => b.is_full_day)?.reason})`
                        : ''}
                      . Please pick another date.
                    </span>
                  </div>
                )}

                {/* Slot Grid */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
                      Select Time Slot {loadingSlots ? '(Updating...)' : ''}
                    </label>
                    <div className="flex items-center gap-3 text-[10px] font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded border border-slate-300 bg-white" /> Free
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded bg-amber-100 border border-amber-200" /> Booked
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded bg-teal-700" /> Selected
                      </span>
                    </div>
                  </div>
                  <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    {renderSlotGroup('Morning', Sunrise, groupedSlots.morning)}
                    {renderSlotGroup('Afternoon', Sun, groupedSlots.afternoon)}
                    {renderSlotGroup('Evening', Sunset, groupedSlots.evening)}
                  </div>
                </div>

                {/* Patient Details */}
                <div className="space-y-3.5">
                  <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-600">
                    Patient Details
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Full Name *</label>
                      <input
                        required
                        value={form.patient_name}
                        onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                        placeholder="Your full name"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Mobile / WhatsApp Number *
                      </label>
                      <input
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="9876543210"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Email (Confirmation, OPD Slip &amp; Reminders)
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@gmail.com"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Age</label>
                        <input
                          value={form.patient_age}
                          onChange={(e) => setForm({ ...form, patient_age: e.target.value })}
                          placeholder="e.g. 32"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Gender</label>
                        <select
                          value={form.patient_gender}
                          onChange={(e) => setForm({ ...form, patient_gender: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 px-2.5 py-2.5 text-sm outline-none focus:border-teal-600 bg-white"
                        >
                          <option value="">Select</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Symptoms / Problem (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={form.reason}
                      onChange={(e) => setForm({ ...form, reason: e.target.value })}
                      placeholder="Short note about your visit, pain, fever, follow-up, etc."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-600"
                    />
                  </div>
                </div>

                {/* DPDP Privacy Consent Checkbox */}
                <label className="flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentGiven}
                    onChange={(e) => setConsentGiven(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-indigo-700 shrink-0"
                  />
                  <span>
                    <ShieldCheck className="inline h-3.5 w-3.5 text-indigo-700 mr-1 -mt-0.5" />
                    I consent to sharing my appointment details securely with <b>{clinic.name}</b> and receiving booking confirmation updates via WhatsApp/Email in accordance with the{' '}
                    <Link href="/privacy" target="_blank" className="font-bold text-indigo-700 underline">
                      Privacy Policy
                    </Link>{' '}
                    &amp;{' '}
                    <Link href="/terms" target="_blank" className="font-bold text-indigo-700 underline">
                      Terms
                    </Link>{' '}
                    (DPDP Act 2023 aligned).
                  </span>
                </label>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                    {error}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="space-y-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={Boolean(submittingMode) || isClosedDay || isFullDayLeave}
                    className={`flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r ${grad} px-5 py-3.5 text-sm font-extrabold text-white shadow-md hover:opacity-95 disabled:opacity-50`}
                  >
                    <Stethoscope className="h-4 w-4" />
                    {submittingMode === 'online'
                      ? 'Generating OPD Token...'
                      : form.appointment_time
                      ? `Confirm Appointment — ${formatTime12h(form.appointment_time)}`
                      : 'Confirm Appointment & Get OPD Token'}
                  </button>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {clinic.allow_whatsapp_booking && (clinic.whatsapp_number || clinic.phone) ? (
                      <button
                        type="button"
                        disabled={Boolean(submittingMode) || isClosedDay || isFullDayLeave}
                        onClick={() => submitBooking('whatsapp_booking')}
                        className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <MessageCircle className="h-4 w-4" />
                        {submittingMode === 'whatsapp'
                          ? 'Saving & Opening WhatsApp...'
                          : 'Book & Send via WhatsApp'}
                      </button>
                    ) : clinic.phone ? (
                      <a
                        href={`tel:${clinic.phone}`}
                        className="flex items-center justify-center gap-2 rounded-xl border border-teal-300 bg-teal-50 px-4 py-2.5 text-xs font-extrabold text-teal-800 hover:bg-teal-100"
                      >
                        <Phone className="h-4 w-4" /> Call Reception ({clinic.phone})
                      </a>
                    ) : null}

                    {clinic.allow_email_booking && clinic.contact_email ? (
                      <button
                        type="button"
                        disabled={Boolean(submittingMode) || isClosedDay || isFullDayLeave}
                        onClick={() => submitBooking('email_booking')}
                        className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-extrabold text-blue-800 hover:bg-blue-100 disabled:opacity-50"
                      >
                        <Mail className="h-4 w-4" />
                        {submittingMode === 'email'
                          ? 'Saving & Opening Email...'
                          : 'Book & Send via Email'}
                      </button>
                    ) : mapsUrl ? (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-extrabold text-indigo-800 hover:bg-indigo-100"
                      >
                        <MapPin className="h-4 w-4" /> Open Google Maps Directions
                      </a>
                    ) : null}
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
