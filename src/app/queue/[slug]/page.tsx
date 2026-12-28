'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  Clock,
  Maximize2,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  Tv,
  Video,
} from 'lucide-react';
import { formatTime12h } from '@/lib/utils';

interface QueueItem {
  id: string;
  token_number: string;
  patient_display: string;
  appointment_time: string;
  status: string;
  department_name: string;
  doctor_name: string;
  visit_mode: string;
  priority: string;
}

interface QueueResponse {
  clinic: {
    name: string;
    slug: string;
    doctor_name: string;
    emergency_phone: string;
    brand_color: string;
  };
  today: string;
  stats: { total: number; waiting: number; completed: number };
  nowServing: QueueItem | null;
  upNext: QueueItem[];
}

export default function LobbyQueueDisplayPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const [data, setData] = useState<QueueResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowStr, setNowStr] = useState('');

  const loadQueue = useCallback(async () => {
    if (!slug) return;
    try {
      const res = await fetch(`/api/public/queue?slug=${encodeURIComponent(slug)}`);
      const json = await res.json();
      if (json.clinic) setData(json);
    } catch {
      // keep previous display on transient network hiccup
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadQueue();
    const poll = setInterval(loadQueue, 15000);
    const clock = setInterval(() => {
      setNowStr(
        new Date().toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [loadQueue]);

  function toggleFullscreen() {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-[#0a1d35] to-slate-950 text-white p-5 sm:p-8 flex flex-col">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-lg icon-pod-3d">
            <Tv className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {data?.clinic.name || 'Live OPD Queue Display'}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300 ring-1 ring-emerald-400/30">
                <Activity className="h-3 w-3 animate-pulse" /> LIVE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Waiting Room Token Board • {data?.today || 'Today'} • Auto-refreshes every 15s
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {nowStr && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 font-mono text-sm font-bold text-teal-200 ring-1 ring-white/15">
              <Clock className="h-4 w-4" /> {nowStr} IST
            </div>
          )}
          <button
            type="button"
            onClick={loadQueue}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20 ring-1 ring-white/15"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-teal-400"
          >
            <Maximize2 className="h-3.5 w-3.5" /> Fullscreen TV
          </button>
        </div>
      </header>

      {loading ? (
        <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
          Loading live queue board...
        </div>
      ) : !data ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-lg font-bold text-rose-300">Hospital / Clinic queue board not found.</p>
          <Link href="/clinics" className="inline-flex items-center gap-1 text-xs font-bold text-teal-300 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Directory
          </Link>
        </div>
      ) : (
        <div className="mt-7 grid flex-1 gap-6 lg:grid-cols-12">
          {/* Now Serving Giant 3D Card */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl bg-gradient-to-br from-teal-900/70 via-slate-900/90 to-indigo-950/80 p-7 sm:p-10 tv-glow">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-[0.2em] text-teal-300">
                Now Serving Token
              </div>

              {data.nowServing ? (
                <div className="mt-5 space-y-4">
                  <div className="font-mono text-6xl sm:text-8xl font-extrabold tracking-tight text-white drop-shadow-[0_6px_24px_rgba(45,212,191,0.55)]">
                    {data.nowServing.token_number}
                  </div>
                  <div className="text-2xl sm:text-4xl font-extrabold text-emerald-200">
                    {data.nowServing.patient_display}
                  </div>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    {data.nowServing.department_name && (
                      <span className="rounded-xl bg-indigo-500/30 px-3.5 py-1.5 text-sm font-bold text-indigo-100 ring-1 ring-indigo-400/40">
                        {data.nowServing.department_name}
                      </span>
                    )}
                    <span className="rounded-xl bg-white/10 px-3.5 py-1.5 text-sm font-bold text-slate-100 ring-1 ring-white/20">
                      {data.nowServing.doctor_name}
                    </span>
                    <span className="rounded-xl bg-teal-500/20 px-3.5 py-1.5 text-sm font-bold text-teal-200 ring-1 ring-teal-400/30">
                      Slot: {formatTime12h(data.nowServing.appointment_time)}
                    </span>
                    {data.nowServing.visit_mode === 'online' && (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-violet-500/30 px-3.5 py-1.5 text-sm font-bold text-violet-100 ring-1 ring-violet-400/40">
                        <Video className="h-4 w-4" /> Video Call
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-10 text-2xl sm:text-3xl font-bold text-slate-300">
                  No active patients currently waiting.
                </div>
              )}
            </div>

            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-center">
              <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                <div className="text-2xl sm:text-3xl font-extrabold text-white">{data.stats.total}</div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Today Total</div>
              </div>
              <div className="rounded-2xl bg-amber-500/15 p-3 ring-1 ring-amber-400/25">
                <div className="text-2xl sm:text-3xl font-extrabold text-amber-300">{data.stats.waiting}</div>
                <div className="text-[11px] font-semibold uppercase text-amber-200">In Queue</div>
              </div>
              <div className="rounded-2xl bg-emerald-500/15 p-3 ring-1 ring-emerald-400/25">
                <div className="text-2xl sm:text-3xl font-extrabold text-emerald-300">{data.stats.completed}</div>
                <div className="text-[11px] font-semibold uppercase text-emerald-200">Completed</div>
              </div>
            </div>
          </div>

          {/* Up Next Queue List */}
          <div className="lg:col-span-5 flex flex-col rounded-3xl bg-white/5 p-6 ring-1 ring-white/10 backdrop-blur-md">
            <h2 className="text-sm font-extrabold uppercase tracking-[0.15em] text-slate-300">
              Next in Line ({data.upNext.length})
            </h2>
            <div className="mt-4 flex-1 space-y-3">
              {data.upNext.length === 0 ? (
                <div className="rounded-2xl bg-white/5 p-6 text-center text-sm text-slate-400">
                  All queued tokens are clear.
                </div>
              ) : (
                data.upNext.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900/80 px-4 py-3.5 ring-1 ring-white/10"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-lg font-extrabold text-teal-300">
                          {q.token_number}
                        </span>
                        {q.priority === 'urgent' && (
                          <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold uppercase">
                            Urgent
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-bold text-white">{q.patient_display}</div>
                      <div className="text-[11px] text-slate-400">
                        {q.doctor_name}
                        {q.department_name ? ` • ${q.department_name}` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-slate-200">
                        {formatTime12h(q.appointment_time)}
                      </div>
                      <div className="text-[10px] uppercase tracking-wide text-emerald-300 font-semibold">
                        {q.status}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Names masked for patient privacy
              </span>
              {data.clinic.emergency_phone && (
                <span className="inline-flex items-center gap-1 font-bold text-rose-300">
                  <PhoneCall className="h-3.5 w-3.5" /> Emergency: {data.clinic.emergency_phone}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
