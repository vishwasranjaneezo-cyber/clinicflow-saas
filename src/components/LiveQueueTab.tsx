'use client';

import { CheckCircle2, Clock, ExternalLink, Megaphone, Tv, Video, XCircle } from 'lucide-react';
import { Appointment, AppointmentStatus, Clinic } from '@/lib/types';
import { formatTime12h, formatTokenNumber } from '@/lib/utils';

interface Props {
  clinic: Clinic;
  todayAppointments: Appointment[];
  onQuickStatus: (a: Appointment, status: AppointmentStatus) => void;
}

export default function LiveQueueTab({ clinic, todayAppointments, onQuickStatus }: Props) {
  const active = todayAppointments
    .filter((a) => a.status !== 'Cancelled')
    .sort((a, b) => a.appointment_time.localeCompare(b.appointment_time));

  const completed = active.filter((a) => a.status === 'Completed');
  const confirmed = active.filter((a) => a.status === 'Confirmed');
  const waiting = active.filter((a) =>
    ['Scheduled', 'Rescheduled', 'Postponed'].includes(a.status)
  );

  const nowServing = confirmed[0] || waiting[0] || null;
  const nextInQueue = [...confirmed.slice(nowServing === confirmed[0] ? 1 : 0), ...waiting].filter(
    (a) => a.id !== nowServing?.id
  );

  const tvUrl = `/queue/${clinic.slug}`;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-teal-900 p-6 text-white shadow-lg">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-400/30">
            <Tv className="h-3.5 w-3.5" /> Live OPD Token Control
          </span>
          <h2 className="mt-2 text-2xl font-extrabold">Waiting Room Queue Board</h2>
          <p className="mt-1 text-xs text-slate-300">
            Manage today&apos;s live patient queue and mirror tokens onto your hospital lobby TV screen.
          </p>
        </div>
        <a
          href={tvUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-3d inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 px-5 py-3 text-xs font-extrabold text-slate-950"
        >
          <Tv className="h-4 w-4" /> Open Lobby TV Display <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* 3D KPI Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="stat-3d rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white">
          <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-100">
            Total Today
          </div>
          <div className="mt-1 text-3xl font-extrabold">{active.length}</div>
        </div>
        <div className="stat-3d rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 p-5 text-white">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-100">
            Waiting Queue
          </div>
          <div className="mt-1 text-3xl font-extrabold">{confirmed.length + waiting.length}</div>
        </div>
        <div className="stat-3d rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 p-5 text-white">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
            Completed
          </div>
          <div className="mt-1 text-3xl font-extrabold">{completed.length}</div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Now Serving Control */}
        <div className="card-3d lg:col-span-6 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-extrabold text-teal-800 ring-1 ring-teal-200">
              <Megaphone className="h-3.5 w-3.5" /> Currently Serving
            </span>
            {nowServing && (
              <span className="rounded-lg bg-slate-900 px-3 py-1 font-mono text-xs font-extrabold text-emerald-300">
                {nowServing.token_number || formatTokenNumber(1)}
              </span>
            )}
          </div>

          {nowServing ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-2xl font-extrabold text-slate-900">
                  {nowServing.patient_name}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {nowServing.doctor_name || clinic.doctor_name}
                  {nowServing.department_name ? ` • ${nowServing.department_name}` : ''}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-700">
                    <Clock className="h-3.5 w-3.5 text-teal-600" />
                    {formatTime12h(nowServing.appointment_time)}
                  </span>
                  {nowServing.visit_mode === 'online' && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700">
                      <Video className="h-3.5 w-3.5" /> Video Consultation
                    </span>
                  )}
                  {nowServing.priority === 'urgent' && (
                    <span className="rounded-lg bg-rose-100 px-2.5 py-1 font-extrabold text-rose-700">
                      URGENT
                    </span>
                  )}
                </div>
                {nowServing.reason && (
                  <p className="mt-3 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                    <b>Reason:</b> {nowServing.reason}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                {nowServing.status !== 'Confirmed' && (
                  <button
                    type="button"
                    onClick={() => onQuickStatus(nowServing, 'Confirmed')}
                    className="btn-3d inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white"
                  >
                    <Megaphone className="h-3.5 w-3.5" /> Call / Confirm
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onQuickStatus(nowServing, 'Completed')}
                  className="btn-3d inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Complete Visit
                </button>
                <button
                  type="button"
                  onClick={() => onQuickStatus(nowServing, 'Cancelled')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <XCircle className="h-3.5 w-3.5" /> Skip / Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
              No patients waiting right now. New bookings will appear here automatically.
            </div>
          )}
        </div>

        {/* Waiting Queue List */}
        <div className="card-3d lg:col-span-6 rounded-3xl p-6 space-y-4">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
            Waiting Queue ({nextInQueue.length})
          </h3>

          {nextInQueue.length === 0 ? (
            <p className="text-xs text-slate-400">No more patients queued for today.</p>
          ) : (
            <div className="space-y-2.5">
              {nextInQueue.map((a, idx) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-extrabold text-emerald-300">
                        {a.token_number || formatTokenNumber(idx + 2)}
                      </span>
                      <span className="text-sm font-bold text-slate-900">{a.patient_name}</span>
                      {a.priority === 'urgent' && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          Urgent
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {formatTime12h(a.appointment_time)} • {a.doctor_name || clinic.doctor_name}
                      {a.department_name ? ` (${a.department_name})` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickStatus(a, 'Confirmed')}
                    className="rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100"
                  >
                    Call Next
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
