'use client';

import { FormEvent, Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { getTodayIST } from '@/lib/utils';

function ActionFormInner() {
  const params = useSearchParams();
  const id = params.get('id') || '';
  const token = params.get('token') || '';
  const action = params.get('action') || 'reschedule';

  const status = action === 'postpone' ? 'Postponed' : 'Rescheduled';
  const label = action === 'postpone' ? 'Postpone' : 'Reschedule';

  const [newDate, setNewDate] = useState(getTodayIST());
  const [newTime, setNewTime] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const res = await fetch('/api/appointments/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, token, status, newDate, newTime, notes }),
    });
    const json = await res.json();
    setLoading(false);
    setResult({ ok: res.ok, msg: json.message || json.error || 'Updated' });
  }

  if (!id || !token) {
    return <p className="text-sm text-red-600">Invalid or missing appointment link.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h1 className="text-xl font-bold text-teal-800">{label} Appointment</h1>
      <div>
        <label className="mb-1 block text-xs font-bold text-slate-700">New Date</label>
        <input
          type="date"
          required
          value={newDate}
          onChange={(e) => setNewDate(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold text-slate-700">New Time</label>
        <input
          type="time"
          required
          value={newTime}
          onChange={(e) => setNewTime(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold text-slate-700">Notes (optional)</label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Reason for change"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {loading ? 'Updating...' : `Confirm ${label}`}
      </button>
      {result && (
        <div
          className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
            result.ok ? 'bg-teal-50 text-teal-800' : 'bg-red-50 text-red-700'
          }`}
        >
          {result.msg}
        </div>
      )}
    </form>
  );
}

export default function ActionPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <Suspense fallback={<p className="text-sm text-slate-500">Loading...</p>}>
          <ActionFormInner />
        </Suspense>
      </div>
    </div>
  );
}
