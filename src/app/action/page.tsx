'use client';

import { FormEvent, Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Calendar, CalendarOff, CheckCircle2, Clock, MessageCircle } from 'lucide-react';
import {
  buildWhatsAppLink,
  formatTime12h,
  generateTimeSlots,
  getCurrentTimeIST,
  getDayShortName,
  getTodayIST,
} from '@/lib/utils';

interface ActionInfo {
  appointment: {
    id: string;
    patient_name: string;
    appointment_date: string;
    appointment_time: string;
    status: string;
    reason: string;
    service_name: string;
    visit_mode: string;
    booking_ref: string;
  };
  clinic: {
    name: string;
    slug: string;
    doctor_name: string;
    phone: string;
    whatsapp_number: string;
    open_time: string;
    close_time: string;
    slot_duration: number;
    closed_days: string;
  } | null;
  blockedSlots: Array<{
    id: string;
    block_date: string;
    start_time: string;
    end_time: string;
    is_full_day: boolean;
    reason: string;
  }>;
  bookedTimes: string[];
}

function ActionFormInner() {
  const params = useSearchParams();
  const id = params.get('id') || '';
  const token = params.get('token') || '';
  const action = params.get('action') || 'reschedule';
  const by = params.get('by') === 'patient' ? 'patient' : 'doctor';

  const status = action === 'postpone' ? 'Postponed' : 'Rescheduled';
  const label = action === 'postpone' ? 'Postpone' : 'Reschedule';

  const [newDate, setNewDate] = useState(getTodayIST());
  const [newTime, setNewTime] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [info, setInfo] = useState<ActionInfo | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (!id || !token) return;
    setLoadingInfo(true);
    fetch(
      `/api/appointments/action?info=1&id=${encodeURIComponent(id)}&token=${encodeURIComponent(
        token
      )}&date=${encodeURIComponent(newDate)}`
    )
      .then((r) => r.json())
      .then((j) => {
        if (j.appointment) {
          setInfo(j);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingInfo(false));
  }, [id, token, newDate]);

  const slots = useMemo(() => {
    const open = info?.clinic?.open_time || '09:30';
    const close = info?.clinic?.close_time || '20:00';
    const dur = info?.clinic?.slot_duration || 30;
    return generateTimeSlots(open, close, dur);
  }, [info]);

  const isClosedDay = useMemo(() => {
    if (!info?.clinic?.closed_days) return false;
    const closed = info.clinic.closed_days
      .split(',')
      .map((s) => s.trim().toLowerCase().slice(0, 3))
      .filter(Boolean);
    return closed.includes(getDayShortName(newDate).toLowerCase());
  }, [info, newDate]);

  const isFullDayLeave = (info?.blockedSlots || []).some((b) => b.is_full_day);

  function slotState(t: string): 'available' | 'booked' | 'blocked' | 'past' {
    if (isClosedDay || isFullDayLeave) return 'blocked';
    const blocked = (info?.blockedSlots || []).some(
      (b) => t >= b.start_time && t <= b.end_time
    );
    if (blocked) return 'blocked';
    if ((info?.bookedTimes || []).includes(t)) return 'booked';
    if (newDate === getTodayIST() && t <= getCurrentTimeIST()) return 'past';
    return 'available';
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const res = await fetch('/api/appointments/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, token, status, newDate, newTime, notes, by }),
    });
    const json = await res.json();
    setLoading(false);
    setResult({ ok: res.ok, msg: json.message || json.error || 'Updated' });
  }

  if (!id || !token) {
    return (
      <div className="text-center">
        <p className="text-sm font-semibold text-red-600">Invalid or missing appointment link.</p>
        <Link href="/my-appointments" className="mt-3 inline-block text-xs font-bold text-teal-700 underline">
          Go to My Appointments
        </Link>
      </div>
    );
  }

  const clinicWa =
    info?.clinic &&
    buildWhatsAppLink(
      info.clinic.whatsapp_number || info.clinic.phone,
      `Namaste ${info.clinic.name}, mera appointment Ref: ${info.appointment.booking_ref} reschedule karwana hai. New preferred slot: ${newDate} at ${formatTime12h(newTime)}.`
    );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 border border-teal-200">
          {by === 'patient' ? 'Patient Self-Service' : 'Doctor Action'}
        </span>
        <h1 className="mt-1.5 text-xl font-extrabold text-slate-900">{label} Appointment</h1>
      </div>

      {info && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-900">{info.appointment.patient_name}</span>
            <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-teal-800 border border-slate-200">
              {info.appointment.booking_ref}
            </span>
          </div>
          {info.clinic && <div className="text-slate-600">{info.clinic.name} — {info.clinic.doctor_name}</div>}
          <div className="flex items-center gap-3 pt-1 text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-teal-600" /> Current: <b>{info.appointment.appointment_date}</b>
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-teal-600" /> <b>{formatTime12h(info.appointment.appointment_time)}</b>
            </span>
          </div>
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-bold text-slate-700">New Date *</label>
        <input
          type="date"
          required
          min={by === 'patient' ? getTodayIST() : undefined}
          value={newDate}
          onChange={(e) => {
            setResult(null);
            setNewDate(e.target.value);
          }}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        />
      </div>

      {(isClosedDay || isFullDayLeave) && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          <CalendarOff className="h-4 w-4 shrink-0" />
          <span>
            {isFullDayLeave
              ? `Doctor is unavailable on ${newDate}. Please select another date.`
              : `Facility is closed on ${getDayShortName(newDate)}. Please select another date.`}
          </span>
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="block text-xs font-bold text-slate-700">Select New Time Slot *</label>
          {loadingInfo && <span className="text-[11px] text-slate-400">Checking slots...</span>}
        </div>
        <div className="grid grid-cols-3 gap-1.5 max-h-44 overflow-y-auto pr-1">
          {slots.map((t) => {
            const st = slotState(t);
            const active = newTime === t;
            const disabled = st !== 'available' && by === 'patient';
            return (
              <button
                key={t}
                type="button"
                disabled={disabled}
                onClick={() => setNewTime(t)}
                className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : st === 'available'
                    ? 'border-slate-200 bg-white text-slate-700 hover:border-teal-500 hover:bg-teal-50'
                    : 'border-slate-100 bg-slate-100 text-slate-400 line-through cursor-not-allowed'
                }`}
              >
                {formatTime12h(t)}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold text-slate-700">Notes (optional)</label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Reason for change"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        />
      </div>

      <button
        type="submit"
        disabled={loading || ((isClosedDay || isFullDayLeave) && by === 'patient')}
        className="w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {loading ? 'Updating...' : `Confirm ${label}`}
      </button>

      {clinicWa && (
        <a
          href={clinicWa}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
        >
          <MessageCircle className="h-4 w-4" /> Ask Clinic on WhatsApp
        </a>
      )}

      {result && (
        <div
          className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
            result.ok ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {result.ok && <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />}
          <span>{result.msg}</span>
        </div>
      )}

      <div className="pt-1 text-center">
        <Link href="/my-appointments" className="text-xs font-semibold text-teal-700 hover:underline">
          ← Back to My Appointments
        </Link>
      </div>
    </form>
  );
}

export default function ActionPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-teal-50/40 to-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
        <Suspense fallback={<p className="text-sm text-slate-500">Loading...</p>}>
          <ActionFormInner />
        </Suspense>
      </div>
    </div>
  );
}
