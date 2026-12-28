'use client';

import { FormEvent, Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  MessageCircle,
  Search,
  Video,
  XCircle,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  buildMapsUrl,
  buildWhatsAppLink,
  formatTime12h,
  getTodayIST,
} from '@/lib/utils';

interface PatientAppointment {
  id: string;
  booking_ref: string;
  token_number?: string;
  department_name?: string;
  doctor_name?: string;
  patient_name: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  reason: string;
  service_name: string;
  visit_mode: string;
  priority: string;
  source: string;
  action_token: string;
  clinic: {
    name: string;
    slug: string;
    doctor_name: string;
    phone: string;
    whatsapp_number: string;
    address: string;
    gmb_review_link: string;
    slot_duration: number;
    consultation_fee: number;
  } | null;
}

const statusClasses: Record<string, string> = {
  Scheduled: 'bg-slate-100 text-slate-700 border-slate-200',
  Confirmed: 'bg-teal-50 text-teal-800 border-teal-200',
  Rescheduled: 'bg-blue-50 text-blue-800 border-blue-200',
  Postponed: 'bg-violet-50 text-violet-800 border-violet-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

function MyAppointmentsInner() {
  const params = useSearchParams();
  const initialRef = params.get('ref') || '';

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [bookingRef, setBookingRef] = useState(initialRef);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [items, setItems] = useState<PatientAppointment[]>([]);
  const [cancellingId, setCancellingId] = useState('');

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSearched(false);
    try {
      const res = await fetch('/api/public/my-appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, email, booking_ref: bookingRef }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Search failed');
        setItems([]);
      } else {
        setItems(json.appointments || []);
        setSearched(true);
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(a: PatientAppointment) {
    if (!confirm(`Cancel appointment (${a.booking_ref}) on ${a.appointment_date}?`)) return;
    setCancellingId(a.id);
    setError('');
    const res = await fetch('/api/appointments/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: a.id,
        token: a.action_token,
        status: 'Cancelled',
        by: 'patient',
      }),
    });
    const json = await res.json();
    setCancellingId('');
    if (!res.ok) {
      setError(json.error || 'Could not cancel');
      return;
    }
    setItems((prev) =>
      prev.map((row) => (row.id === a.id ? { ...row, status: 'Cancelled' } : row))
    );
    setToast('Appointment cancel kar diya gaya. Clinic team ko notify ho gaya hai.');
    setTimeout(() => setToast(''), 4000);
  }

  function downloadIcs(a: PatientAppointment) {
    if (!a.clinic) return;
    const ics = buildIcsContent({
      uid: a.id,
      title: `Appointment: ${a.clinic.name} (${a.clinic.doctor_name})`,
      date: a.appointment_date,
      time: a.appointment_time,
      durationMins: a.clinic.slot_duration || 30,
      details: `Booking Ref: ${a.booking_ref}\nReason: ${a.reason || 'Consultation'}`,
      location: a.visit_mode === 'online' ? 'Online / Video Call' : a.clinic.address || a.clinic.name,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `appointment-${a.booking_ref}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const today = getTodayIST();
  const upcoming = items.filter(
    (a) => a.appointment_date >= today && !['Cancelled', 'Completed'].includes(a.status)
  );
  const past = items.filter((a) => !upcoming.includes(a));

  function renderCard(a: PatientAppointment) {
    const canModify =
      a.appointment_date >= today && !['Cancelled', 'Completed'].includes(a.status);
    const clinicName = a.clinic?.name || 'Clinic';
    const waHref = a.clinic
      ? buildWhatsAppLink(
          a.clinic.whatsapp_number || a.clinic.phone,
          `Namaste ${clinicName}, mera appointment Ref: ${a.booking_ref} (${a.appointment_date} at ${formatTime12h(a.appointment_time)}) ke baare me baat karni thi.`
        )
      : '';
    const calUrl = a.clinic
      ? buildGoogleCalendarUrl({
          title: `Appointment: ${clinicName} (${a.clinic.doctor_name})`,
          date: a.appointment_date,
          time: a.appointment_time,
          durationMins: a.clinic.slot_duration || 30,
          details: `Booking Ref: ${a.booking_ref}\nReason: ${a.reason || 'Consultation'}`,
          location: a.visit_mode === 'online' ? 'Online / Video Call' : a.clinic.address || clinicName,
        })
      : '';
    const mapsUrl = a.clinic?.address ? buildMapsUrl(clinicName, a.clinic.address) : '';

    return (
      <div
        key={a.id}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-800 border border-slate-200">
                {a.booking_ref}
              </span>
              {a.token_number && (
                <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-300">
                  {a.token_number}
                </span>
              )}
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                  statusClasses[a.status] || statusClasses.Scheduled
                }`}
              >
                {a.status}
              </span>
              {a.department_name && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-200">
                  {a.department_name}
                </span>
              )}
              {a.visit_mode === 'online' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-200">
                  <Video className="h-3 w-3" /> Video/Call
                </span>
              )}
            </div>
            <h3 className="mt-2 text-base font-extrabold text-slate-900">{clinicName}</h3>
            {a.clinic && <p className="text-xs text-slate-600">{a.clinic.doctor_name}</p>}
          </div>
          <div className="rounded-xl bg-teal-50 px-3 py-2 text-right border border-teal-200">
            <div className="inline-flex items-center gap-1 text-xs font-bold text-teal-900">
              <Calendar className="h-3.5 w-3.5" /> {a.appointment_date}
            </div>
            <div className="mt-0.5 flex items-center justify-end gap-1 text-xs font-semibold text-teal-700">
              <Clock className="h-3 w-3" /> {formatTime12h(a.appointment_time)}
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-600 space-y-1">
          <div>
            <b>Patient:</b> {a.patient_name}{' '}
            {a.service_name ? `• Service: ${a.service_name}` : ''}
          </div>
          {a.reason && (
            <div>
              <b>Reason:</b> {a.reason}
            </div>
          )}
          {a.clinic?.address && (
            <div className="flex items-start gap-1">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>
                {a.clinic.address}{' '}
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-teal-700 hover:underline"
                  >
                    Directions
                  </a>
                )}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {canModify && (
            <>
              <Link
                href={`/action?id=${encodeURIComponent(a.id)}&token=${encodeURIComponent(
                  a.action_token
                )}&action=reschedule&by=patient`}
                className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                Reschedule
              </Link>
              <button
                type="button"
                disabled={cancellingId === a.id}
                onClick={() => handleCancel(a)}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
              >
                <XCircle className="h-3.5 w-3.5" />
                {cancellingId === a.id ? 'Cancelling...' : 'Cancel'}
              </button>
              {calUrl && (
                <a
                  href={calUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> Google Calendar
                </a>
              )}
              <button
                type="button"
                onClick={() => downloadIcs(a)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <Download className="h-3.5 w-3.5" /> .ics
              </button>
            </>
          )}
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Clinic
            </a>
          )}
          {a.clinic && (
            <Link
              href={`/book/${a.clinic.slug}`}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Book Again
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">My Appointments</h1>
        <p className="mt-1 text-sm text-slate-600">
          Apna registered Mobile Number (ya Email) enter karke apni saari bookings track, reschedule ya cancel karein.
        </p>

        <form onSubmit={handleSearch} className="mt-5 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Mobile Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Email (optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Booking Ref (optional)</label>
            <input
              value={bookingRef}
              onChange={(e) => setBookingRef(e.target.value.toUpperCase())}
              placeholder="CF-XXXXXX"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase outline-none focus:border-teal-600"
            />
          </div>
          <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              {loading ? 'Searching...' : 'Find My Appointments'}
            </button>
            <Link href="/clinics" className="text-xs font-bold text-teal-700 hover:underline">
              + Book a New Appointment
            </Link>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}
        {toast && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
          </div>
        )}
      </div>

      {searched && items.length === 0 && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-bold text-slate-800">Koi appointment nahi mila</p>
          <p className="mt-1 text-xs text-slate-500">
            Check karein ki aapne booking ke time jo mobile number ya email diya tha wahi enter kiya hai.
          </p>
          <Link
            href="/clinics"
            className="mt-4 inline-block rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
          >
            Book Appointment Now
          </Link>
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="mt-6 space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-teal-800">
            Upcoming Appointments ({upcoming.length})
          </h2>
          {upcoming.map(renderCard)}
        </div>
      )}

      {past.length > 0 && (
        <div className="mt-8 space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
            Past / Cancelled ({past.length})
          </h2>
          {past.map(renderCard)}
        </div>
      )}
    </div>
  );
}

export default function MyAppointmentsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading...</div>}>
        <MyAppointmentsInner />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
