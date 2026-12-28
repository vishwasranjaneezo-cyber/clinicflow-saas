'use client';

import { useState } from 'react';
import { BarChart3, IndianRupee, Loader2, Mail, Printer, Sparkles, Star, TrendingUp, Users } from 'lucide-react';
import { Appointment, Clinic } from '@/lib/types';
import { getTodayIST } from '@/lib/utils';

interface Props {
  clinic: Clinic;
  appointments: Appointment[];
  onNotify: (msg: string, err?: boolean) => void;
}

export default function RoiReportTab({ clinic, appointments, onNotify }: Props) {
  const [month, setMonth] = useState(getTodayIST().slice(0, 7));
  const [fee, setFee] = useState(String(clinic.consultation_fee || 500));
  const [sending, setSending] = useState(false);

  const [yr, mo] = month.split('-').map(Number);
  const monthLabel =
    yr && mo
      ? new Date(Date.UTC(yr, mo - 1, 1)).toLocaleString('en-US', {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        })
      : month;

  const rows = appointments.filter((a) => (a.appointment_date || '').startsWith(month));
  const total = rows.length;
  const completed = rows.filter((a) => a.status === 'Completed').length;
  const gmbBookings = rows.filter((a) =>
    ['public_booking', 'whatsapp_booking', 'email_booking'].includes(a.source)
  ).length;
  const ocrEntries = rows.filter((a) => a.source === 'ocr').length;
  const manualEntries = rows.filter((a) => a.source === 'manual').length;
  const recoveredFollowUps = rows.filter((a) => a.patient_visited_followup).length;
  const reviewsSent = rows.filter((a) => a.review_sent).length;
  const feeNum = Math.max(0, parseInt(fee, 10) || 0);
  const estimatedRevenue = (completed + recoveredFollowUps) * feeNum;

  const maxSource = Math.max(1, gmbBookings, ocrEntries, manualEntries);

  async function emailReport() {
    setSending(true);
    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'roi_report',
          clinicId: clinic.id,
          month,
          consultationFee: feeNum,
        }),
      });
      const json = await res.json();
      onNotify(json.message || json.error || 'Done', !res.ok);
    } catch (err) {
      onNotify((err as Error).message, true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Select Month</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Avg Consultation Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              className="w-36 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={emailReport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Email Report to Doctor
          </button>
        </div>
      </div>

      {/* Printable ROI Card */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-700 p-6 text-white">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wide">
                <TrendingUp className="h-3.5 w-3.5" /> Monthly Growth &amp; ROI Report
              </span>
              <h2 className="mt-2 text-2xl font-extrabold">{clinic.name}</h2>
              <p className="text-xs text-teal-100">
                {clinic.doctor_name} • Report Period: <b>{monthLabel}</b>
              </p>
            </div>
            <div className="rounded-2xl bg-white/15 px-5 py-3 text-right ring-1 ring-white/25">
              <div className="text-[11px] font-bold uppercase text-teal-100">
                Estimated Revenue Impact
              </div>
              <div className="mt-0.5 inline-flex items-center gap-1 text-3xl font-extrabold">
                <IndianRupee className="h-6 w-6" />
                {estimatedRevenue.toLocaleString('en-IN')}
              </div>
              <div className="text-[10px] text-teal-100">
                ₹{feeNum}/visit × ({completed} completed + {recoveredFollowUps} recovered)
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <Users className="h-5 w-5 text-slate-500" />
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{total}</div>
              <div className="text-xs text-slate-500">Total Appointments</div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <BarChart3 className="h-5 w-5 text-emerald-600" />
              <div className="mt-2 text-2xl font-extrabold text-emerald-800">{completed}</div>
              <div className="text-xs text-emerald-700">Completed Visits</div>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <Sparkles className="h-5 w-5 text-amber-600" />
              <div className="mt-2 text-2xl font-extrabold text-amber-800">{recoveredFollowUps}</div>
              <div className="text-xs text-amber-700">Recovered Follow-Ups</div>
            </div>
            <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
              <Star className="h-5 w-5 text-teal-600" />
              <div className="mt-2 text-2xl font-extrabold text-teal-800">{reviewsSent}</div>
              <div className="text-xs text-teal-700">Google Review Requests</div>
            </div>
          </div>

          {/* Appointment Sources Bar Breakdown */}
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="text-sm font-bold text-slate-900">Appointments by Source</h3>
            <div className="mt-4 space-y-3.5 text-xs">
              {[
                { label: 'Direct GMB / Online Booking Link', count: gmbBookings, color: 'bg-blue-600' },
                { label: 'AI Photo Scan (OCR)', count: ocrEntries, color: 'bg-violet-600' },
                { label: 'Manual Clinic Entry', count: manualEntries, color: 'bg-teal-600' },
              ].map((b) => (
                <div key={b.label}>
                  <div className="mb-1 flex justify-between font-semibold text-slate-700">
                    <span>{b.label}</span>
                    <span>{b.count}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${b.color}`}
                      style={{ width: `${Math.round((b.count / maxSource) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-center text-[11px] text-slate-400">
            Generated by ClinicFlow • SEO &amp; GMB Automation • Auto-emailed on the 1st of every month
          </p>
        </div>
      </div>
    </div>
  );
}
