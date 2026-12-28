'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck, Stethoscope } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
      if (signInErr) {
        setError(signInErr.message);
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (profile?.role === 'super_admin') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-slate-50">
      {/* Left 3D Doctor & Hospital Backdrop Trust Panel */}
      <div className="hero-doctor-3d hidden lg:flex flex-col justify-between p-12 text-white">
        <Link href="/" className="inline-flex items-center gap-2.5 w-fit">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-lg">
            <Stethoscope className="h-6 w-6" />
          </div>
          <div>
            <div className="text-lg font-extrabold leading-tight">ClinicFlow Pro</div>
            <div className="text-xs text-teal-200">Hospitals &amp; Clinics Platform</div>
          </div>
        </Link>

        <div className="max-w-md space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/30">
            <ShieldCheck className="h-3.5 w-3.5" /> Enterprise Security Enabled
          </span>
          <h2 className="text-3xl font-extrabold leading-tight">
            Manage Departments, Doctors, OPD Tokens &amp; Follow-Ups in One Secure Portal
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-200">
            {[
              'Strict per-hospital / clinic data isolation (RLS)',
              'Role-based access for Super Admin, Doctors & Staff',
              'Encrypted sessions, rate-limiting & full audit logs',
              'Direct Online, WhatsApp & Email booking automation',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-300">
          <Link href="/security" className="hover:text-white underline-offset-4 hover:underline">
            Security Center
          </Link>
          <Link href="/privacy" className="hover:text-white underline-offset-4 hover:underline">
            Privacy Policy
          </Link>
          <Link href="/clinics" className="hover:text-white underline-offset-4 hover:underline">
            Patient Booking Portal
          </Link>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-teal-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>

          <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-indigo-600 text-white shadow-sm mb-4">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">Sign in to ClinicFlow</h1>
            <p className="mt-1 text-xs text-slate-500">
              Super Admins use your agency email; Hospital Admins, Doctors, and Reception staff sign in with your assigned credentials.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="doctor@hospital.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-teal-700 to-indigo-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                {loading ? 'Signing in securely...' : 'Sign In Securely'}
              </button>
            </form>

            <div className="mt-5 rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 text-center space-y-2">
              <div className="text-[11px] font-bold text-teal-900">
                Want to explore the 3D Hospital Dashboard?
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmail('demo@apexhospital.in');
                  setPassword('Demo@12345');
                  setError('');
                }}
                className="btn-3d w-full rounded-xl bg-teal-700 px-3 py-2 text-xs font-extrabold text-white hover:bg-teal-800 transition"
              >
                Auto-Fill Live Hospital Demo Login
              </button>
              <div className="text-[11px] text-slate-600">
                Are you a patient? No login required!{' '}
                <Link href="/clinics" className="font-bold text-teal-700 hover:underline">
                  Book a Slot
                </Link>{' '}
                or open{' '}
                <Link href="/my-appointments" className="font-bold text-teal-700 hover:underline">
                  My Bookings
                </Link>
                .
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
