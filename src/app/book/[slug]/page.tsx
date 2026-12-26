'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getTodayIST } from '@/lib/utils';

interface PublicClinic {
  name: string;
  slug: string;
  doctor_name: string;
  phone: string;
  address: string;
  gmb_review_link: string;
}

export default function PublicBookingPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const [clinic, setClinic] = useState<PublicClinic | null>(null);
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
    fetch(`/api/public/book?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.clinic) setClinic(j.clinic);
        else setError(j.error || 'Clinic not found');
      })
      .catch(() => setError('Unable to load clinic'))
      .finally(() => setLoading(false));
  }, [slug]);

  async function handleBook(e: FormEvent) {
    e.preventDefault();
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
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 border-b border-slate-100 pb-4">
          <h1 className="text-xl font-bold text-teal-800">{clinic.name}</h1>
          <p className="text-xs text-slate-600">{clinic.doctor_name}</p>
          {clinic.address && <p className="mt-1 text-xs text-slate-500">{clinic.address}</p>}
          {clinic.phone && <p className="text-xs text-slate-500">Phone: {clinic.phone}</p>}
        </div>

        {booked ? (
          <div className="rounded-xl bg-teal-50 p-5 text-center border border-teal-200">
            <h2 className="text-lg font-bold text-teal-800">Appointment Request Sent!</h2>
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
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Full Name *</label>
              <input
                required
                value={form.patient_name}
                onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                placeholder="Aapka naam"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Mobile Number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Email (Reminders ke liye)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@gmail.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Preferred Date *</label>
                <input
                  type="date"
                  required
                  value={form.appointment_date}
                  onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Time *</label>
                <input
                  type="time"
                  required
                  value={form.appointment_time}
                  onChange={(e) => setForm({ ...form, appointment_time: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Reason / Problem</label>
              <input
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Checkup / Follow-up"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {submitting ? 'Booking...' : 'Book Appointment'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
