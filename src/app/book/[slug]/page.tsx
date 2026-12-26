'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { CalendarOff, CheckCircle2, Clock } from 'lucide-react';
import { getTodayIST } from '@/lib/utils';

interface PublicClinic {
  name: string;
  slug: string;
  doctor_name: string;
  phone: string;
  address: string;
  gmb_review_link: string;
}

interface BlockedSlotInfo {
  id: string;
  block_date: string;
  start_time: string;
  end_time: string;
  is_full_day: boolean;
  reason: string;
}

export default function PublicBookingPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const [clinic, setClinic] = useState<PublicClinic | null>(null);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlotInfo[]>([]);
  const [bookedTimes, setBookedTimes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [booked, setBooked] = useState<{ date: string; time: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    patient_name: '',
    phone: '',
    email: '',
    appointment_date: getTodayIST(),
    appointment_time: '11:00',
    reason: '',
  });

  useEffect(() => {
    if (!slug) return;
    fetch(
      `/api/public/book?slug=${encodeURIComponent(slug)}&date=${encodeURIComponent(
        form.appointment_date
      )}`
    )
      .then((r) => r.json())
      .then((j) => {
        if (j.clinic) {
          setClinic(j.clinic);
          setBlockedSlots(j.blockedSlots || []);
          setBookedTimes(j.bookedTimes || []);
        } else {
          setError(j.error || 'Clinic not found');
        }
      })
      .catch(() => setError('Unable to load clinic'))
      .finally(() => setLoading(false));
  }, [slug, form.appointment_date]);

  const isFullDayLeave = blockedSlots.some((b) => b.is_full_day);

  const isSelectedTimeBlocked = blockedSlots.some((b) => {
    if (b.is_full_day) return true;
    return form.appointment_time >= b.start_time && form.appointment_time <= b.end_time;
  });

  async function handleBook(e: FormEvent) {
    e.preventDefault();
    if (isFullDayLeave || isSelectedTimeBlocked) {
      setError('Yeh date/time available nahi hai. Kripya koi dusra slot chunein.');
      return;
    }
    setSubmitting(true);
    setError('');
    const res = await fetch('/api/public/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, slug }),
    });
    const json = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(json.error || 'Booking failed');
      return;
    }
    setBooked({ date: json.appointment.date, time: json.appointment.time });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-sm text-slate-600">
        Loading booking page...
      </div>
    );
  }

  if (!clinic) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">Clinic Not Found</h1>
          <p className="mt-1 text-sm text-slate-500">{error || 'Invalid booking link.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-teal-50/40 to-slate-100 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
        <div className="bg-gradient-to-r from-teal-800 to-emerald-700 p-6 text-white">
          <h1 className="text-xl font-extrabold">{clinic.name}</h1>
          <p className="text-xs text-teal-100">{clinic.doctor_name}</p>
          {clinic.address && <p className="mt-1.5 text-xs text-teal-100/90">{clinic.address}</p>}
          {clinic.phone && <p className="text-xs text-teal-100/90">Phone: {clinic.phone}</p>}
        </div>

        <div className="p-6">
          {booked ? (
            <div className="rounded-2xl border border-teal-200 bg-teal-50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-teal-700" />
              <h2 className="mt-2 text-lg font-bold text-teal-900">Appointment Request Sent!</h2>
              <p className="mt-2 text-sm text-slate-700">
                Date: <b>{booked.date}</b> | Time: <b>{booked.time}</b>
              </p>
              <p className="mt-2 text-xs text-slate-600">
                Clinic staff aapko jaldi confirm kar denge. Email dene par confirmation update bhi mil jayega.
              </p>
            </div>
          ) : (
            <form onSubmit={handleBook} className="space-y-3.5">
              <h2 className="text-sm font-bold text-slate-900">Book Your Appointment</h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Preferred Date *</label>
                  <input
                    type="date"
                    required
                    value={form.appointment_date}
                    onChange={(e) => {
                      setError('');
                      setForm({ ...form, appointment_date: e.target.value });
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Time *</label>
                  <input
                    type="time"
                    required
                    disabled={isFullDayLeave}
                    value={form.appointment_time}
                    onChange={(e) => {
                      setError('');
                      setForm({ ...form, appointment_time: e.target.value });
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 disabled:bg-slate-100"
                  />
                </div>
              </div>

              {/* Leave / Blocked Slot Alerts */}
              {isFullDayLeave && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700">
                  <CalendarOff className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Doctor is unavailable on {form.appointment_date}
                    {blockedSlots.find((b) => b.is_full_day)?.reason
                      ? ` (${blockedSlots.find((b) => b.is_full_day)?.reason})`
                      : ''}
                    . Please pick another date.
                  </span>
                </div>
              )}

              {!isFullDayLeave && blockedSlots.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  <div className="font-bold inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> Unavailable slots on this date:
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {blockedSlots.map((b) => (
                      <span
                        key={b.id}
                        className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold"
                      >
                        {b.start_time} – {b.end_time} {b.reason ? `(${b.reason})` : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {!isFullDayLeave && bookedTimes.length > 0 && (
                <div className="text-[11px] text-slate-500">
                  Already booked times: <b>{Array.from(new Set(bookedTimes)).sort().join(', ')}</b>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Full Name *</label>
                <input
                  required
                  value={form.patient_name}
                  onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                  placeholder="Aapka naam"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Mobile Number *</label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Email (Reminders ke liye)
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@gmail.com"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Reason / Problem</label>
                <input
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Checkup / Follow-up"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </div>
              {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
              <button
                type="submit"
                disabled={submitting || isFullDayLeave || isSelectedTimeBlocked}
                className="w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                {submitting ? 'Booking...' : 'Book Appointment'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
