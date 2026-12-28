import Link from 'next/link';
import {
  Activity,
  CheckCircle2,
  Database,
  FileCheck2,
  KeyRound,
  Lock,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export default function SecurityPage() {
  const pillars = [
    {
      icon: Database,
      color: 'from-teal-500 to-emerald-500',
      title: 'Strict Hospital & Clinic Data Isolation (RLS)',
      desc: 'Database level par PostgreSQL Row Level Security (RLS) enforce hai. Ek hospital ya clinic ka staff kisi bhi dusre hospital ke patients, appointments, doctors, ya logs ko kabhi view ya edit nahi kar sakta.',
    },
    {
      icon: Lock,
      color: 'from-indigo-500 to-blue-500',
      title: 'End-to-End Encrypted Connections & Headers',
      desc: 'Saara web traffic HTTPS/TLS 1.3 se encrypted rehta hai. Enterprise HTTP headers (HSTS, X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy, Permissions-Policy) har response par active hain.',
    },
    {
      icon: KeyRound,
      color: 'from-violet-500 to-purple-500',
      title: 'Cryptographic One-Time Action Tokens',
      desc: 'Email aur self-service Reschedule / Cancel links random 144-bit cryptographic action tokens use karte hain. Patients bina kisi aur ka data dekhe sirf apna hi appointment update kar sakte hain.',
    },
    {
      icon: Shield,
      color: 'from-amber-500 to-orange-500',
      title: 'Rate Limiting & Anti-Spam Protection',
      desc: 'Public booking aur tracking APIs par sliding-window rate limiting lagaya gaya hai taaki automated bots, fake bulk bookings aur brute-force phone lookups ko block kiya ja sake.',
    },
    {
      icon: UserCheck,
      color: 'from-sky-500 to-cyan-500',
      title: 'Role-Based Access Control (RBAC)',
      desc: 'Super Admin, Doctor, aur Reception/Assistant ke liye alag secure roles aur Supabase Auth sessions. Server-side API routes har sensitive action se pehle JWT session aur role verify karte hain.',
    },
    {
      icon: Activity,
      color: 'from-rose-500 to-pink-500',
      title: 'Complete Audit Trail & Consent Logging',
      desc: 'Har booking (Online / WhatsApp / Email), cancellation, reschedule, follow-up email aur patient DPDP consent timestamp ke saath activity_logs me securely record hota hai.',
    },
  ];

  const rbacRows = [
    { role: 'Patient / Customer', viewOwn: 'Yes (Verified Lookup)', manageHospital: 'No', allPatients: 'No', auditLogs: 'No' },
    { role: 'Reception / Assistant', viewOwn: 'Clinic Only', manageHospital: 'Basic Settings', allPatients: 'Own Clinic Only', auditLogs: 'Own Clinic' },
    { role: 'Doctor / Hospital Staff', viewOwn: 'Own Clinic / OPD', manageHospital: 'Dept & Doctors', allPatients: 'Own Clinic Only', auditLogs: 'Own Clinic' },
    { role: 'Super Admin (Agency)', viewOwn: 'All Onboarded', manageHospital: 'Create / Pause', allPatients: 'System Management', auditLogs: 'Full Audit' },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />

      {/* Hero */}
      <section className="hero-mesh py-14 text-white">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/30">
            <ShieldCheck className="h-3.5 w-3.5" /> Enterprise Healthcare Security Architecture
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Security, Encryption &amp; Data Safety Center
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-200 sm:text-base">
            Chhote clinics se lekar bade multi-specialty hospitals tak — ClinicFlow Pro patient privacy, tenant isolation aur operational security ko core architecture me built-in rakhta hai.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/privacy"
              className="rounded-xl bg-white px-5 py-2.5 text-xs font-extrabold text-slate-900 shadow-sm hover:bg-slate-100"
            >
              Read Privacy Policy (DPDP 2023)
            </Link>
            <Link
              href="/terms"
              className="rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-extrabold text-white backdrop-blur hover:bg-white/20"
            >
              Terms &amp; Disclaimers
            </Link>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-12 space-y-12">
        {/* Pillars */}
        <section>
          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Multi-Layer Defense
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900">
              6 Core Security Controls Active in ClinicFlow
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div
                    className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${p.color} text-white shadow-sm`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">{p.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* RBAC Matrix */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Access Governance
              </span>
              <h2 className="text-xl font-extrabold text-slate-900">
                Role-Based Access Control (RBAC) Matrix
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-200">
              <FileCheck2 className="h-3.5 w-3.5" /> Least-Privilege Model
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  <th className="rounded-l-lg px-4 py-3">Role</th>
                  <th className="px-4 py-3">View Appointments</th>
                  <th className="px-4 py-3">Hospital Settings</th>
                  <th className="px-4 py-3">Patient Records Scope</th>
                  <th className="rounded-r-lg px-4 py-3">Audit Logs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rbacRows.map((r) => (
                  <tr key={r.role} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-slate-900">{r.role}</td>
                    <td className="px-4 py-3 text-slate-600">{r.viewOwn}</td>
                    <td className="px-4 py-3 text-slate-600">{r.manageHospital}</td>
                    <td className="px-4 py-3 font-semibold text-teal-700">{r.allPatients}</td>
                    <td className="px-4 py-3 text-slate-600">{r.auditLogs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Compliance & Safety */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-6 sm:p-7">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white mb-3">
              <Server className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-extrabold text-emerald-950">
              Data Safety &amp; Infrastructure Best Practices
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-700">
              {[
                'Service-role keys sirf secure server-side APIs me use hoti hain — browser ko kabhi expose nahi hoti.',
                'Saara HTML email output escapeHtml() se sanitize hota hai (XSS/injection protection).',
                'Zod schema validation har booking & clinic onboarding API input ko check karta hai.',
                'Double-booking checks aur doctor leave blocks server-side enforce kiye jaate hain.',
                'Hospital admins ko apna booking data & records manage/delete karne ka full control milta hai.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-6 sm:p-7">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-600 text-white mb-3">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-extrabold text-amber-950">
              Hospital Deployment Recommendations
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-700">
              {[
                'Production me Resend custom verified domain use karein (e.g. noreply@yourhospital.in).',
                'Supabase Postgres daily automated backups aur Point-in-Time Recovery (Pro plan) enable rakhein.',
                'Har staff member ke liye strong unique password aur alag individual login rakhein.',
                'CRON_SECRET ko long random string (32+ chars) set karein.',
                'Clinical records / prescriptions store karne se pehle apne legal counsel se DPDP / local healthcare compliance verify karein.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
