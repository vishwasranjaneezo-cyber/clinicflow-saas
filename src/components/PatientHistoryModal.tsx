'use client';

import { Calendar, CheckCircle2, Clock, Mail, Phone, X } from 'lucide-react';
import { Appointment, AppointmentStatus } from '@/lib/types';
import { getTodayIST } from '@/lib/utils';

interface Props {
  seed: Appointment;
  allAppointments: Appointment[];
  onClose: () => void;
}

const badgeStyles: Record<AppointmentStatus, string> = {
  Scheduled: 'bg-slate-100 text-slate-700',
  Confirmed: 'bg-teal-50 text-teal-700',
  Rescheduled: 'bg-blue-50 text-blue-700',
  Postponed: 'bg-violet-50 text-violet-700',
  Completed: 'bg-emerald-50 text-emerald-700',
  Cancelled: 'bg-rose-50 text-rose-700',
};

export default function PatientHistoryModal({ seed, allAppointments, onClose }: Props) {
  const today = getTodayIST();
  const normPhone = (seed.phone || '').replace(/\D/g, '');
  const normEmail = (seed.email || '').trim().toLowerCase();
  const normName = (seed.patient_name || '').trim().toLowerCase();

  const history = allAppointments
    .filter((a) => {
      const aPhone = (a.phone || '').replace(/\D/g, '');
      const aEmail = (a.email || '').trim().toLowerCase();
      const aName = (a.patient_name || '').trim().toLowerCase();
      if (normPhone && aPhone && normPhone.slice(-10) === aPhone.slice(-10)) return true;
      if (normEmail && aEmail && normEmail === aEmail) return true;
      return Boolean(normName && aName === normName);
    })
    .sort((a, b) => `${b.appointment_date} ${b.appointment_time}`.localeCompare(`${a.appointment_date} ${a.appointment_time}`));

  const completed = history.filter((h) => h.status === 'Completed').length;
  const noShows = history.filter(
    (h) =>
      h.appointment_date < today &&
      !['Completed', 'Cancelled'].includes(h.status)
  ).length;
  const overdueFollowUps = history.filter(
    (h) => h.follow_up_due_date && h.follow_up_due_date <= today && !h.patient_visited_followup && h.status !== 'Cancelled'
  ).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 bg-gradient-to-r from-teal-800 to-emerald-700 p-5 text-white">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wide text-teal-100">
              Patient Visit History
            </div>
            <h3 className="mt-0.5 text-lg font-extrabold">{seed.patient_name}</h3>
            <div className="mt-1 flex flex-wrap gap-3 text-xs text-teal-100">
              {seed.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3 w-3" /> {seed.phone}
                </span>
              )}
              {seed.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3 w-3" /> {seed.email}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 border-b border-slate-100 bg-slate-50 p-4 text-center">
          <div>
            <div className="text-lg font-extrabold text-slate-900">{history.length}</div>
            <div className="text-[10px] font-semibold text-slate-500">Total Visits</div>
          </div>
          <div>
            <div className="text-lg font-extrabold text-emerald-700">{completed}</div>
            <div className="text-[10px] font-semibold text-slate-500">Completed</div>
          </div>
          <div>
            <div className="text-lg font-extrabold text-rose-600">{noShows}</div>
            <div className="text-[10px] font-semibold text-slate-500">Missed</div>
          </div>
          <div>
            <div className="text-lg font-extrabold text-amber-600">{overdueFollowUps}</div>
            <div className="text-[10px] font-semibold text-slate-500">Due Follow-up</div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {history.map((h) => (
            <div
              key={h.id}
              className="relative rounded-xl border border-slate-200 bg-white p-3.5 pl-5 shadow-xs"
            >
              <div className="absolute bottom-3 left-2 top-3 w-0.5 rounded bg-teal-200" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Calendar className="h-3.5 w-3.5 text-teal-600" /> {h.appointment_date}
                  <Clock className="h-3.5 w-3.5 text-teal-600" /> {h.appointment_time}
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeStyles[h.status]}`}>
                  {h.status}
                </span>
              </div>
              {h.reason && <div className="mt-1 text-xs font-medium text-slate-700">{h.reason}</div>}
              {h.notes && <div className="mt-0.5 text-[11px] text-slate-500">Note: {h.notes}</div>}
              {h.follow_up_due_date && (
                <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                  <CheckCircle2 className="h-3 w-3" /> Follow-up: {h.follow_up_due_date} (Visited:{' '}
                  {h.patient_visited_followup ? 'YES' : 'NO'})
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
