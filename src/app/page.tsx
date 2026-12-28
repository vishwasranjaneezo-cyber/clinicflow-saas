import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Baby,
  Bone,
  Building2,
  CalendarCheck,
  CalendarSearch,
  Camera,
  CheckCircle2,
  Eye,
  HeartPulse,
  Lock,
  Mail,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Video,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export default function HomePage() {
  const specialties = [
    { name: 'Cardiology', icon: HeartPulse, color: 'from-rose-500 to-pink-500', bg: 'bg-rose-50 border-rose-200/70' },
    { name: 'General Medicine', icon: Stethoscope, color: 'from-teal-500 to-emerald-500', bg: 'bg-teal-50 border-teal-200/70' },
    { name: 'Pediatrics', icon: Baby, color: 'from-sky-500 to-cyan-500', bg: 'bg-sky-50 border-sky-200/70' },
    { name: 'Orthopedics', icon: Bone, color: 'from-amber-500 to-orange-500', bg: 'bg-amber-50 border-amber-200/70' },
    { name: 'Ophthalmology', icon: Eye, color: 'from-indigo-500 to-violet-500', bg: 'bg-indigo-50 border-indigo-200/70' },
    { name: 'Diagnostics & Labs', icon: Activity, color: 'from-purple-500 to-fuchsia-500', bg: 'bg-purple-50 border-purple-200/70' },
  ];

  const channels = [
    {
      icon: CalendarCheck,
      gradient: 'from-teal-600 to-emerald-500',
      badge: 'Instant Slot',
      title: 'Online Portal Booking',
      desc: 'Choose your hospital, department, and doctor. View live Morning, Afternoon & Evening slots and receive an instant OPD Token (OPD-001).',
    },
    {
      icon: MessageCircle,
      gradient: 'from-emerald-600 to-green-500',
      badge: '1-Tap Chat',
      title: 'Book via WhatsApp',
      desc: 'Send a pre-filled booking message directly to the hospital or clinic WhatsApp desk for rapid confirmation and live updates.',
    },
    {
      icon: Mail,
      gradient: 'from-blue-600 to-indigo-600',
      badge: 'Self-Service',
      title: 'Email Confirmation & Links',
      desc: 'Receive a Google Calendar invite, printable OPD slip, and 1-click Reschedule / Cancel self-service links right inside your email.',
    },
  ];

  const enterpriseFeatures = [
    {
      icon: Building2,
      title: 'Multi-Department & Multi-Doctor',
      desc: 'Separate hospital departments (Cardiology, Ortho, Dental, Pediatrics) with individual doctor schedules, fees, and custom slot durations.',
      color: 'text-indigo-700 bg-indigo-50',
    },
    {
      icon: Camera,
      title: 'AI Photo Register OCR',
      desc: 'Upload a photo of your paper OPD register or prescription — Gemini AI automatically extracts details and fills the appointment form.',
      color: 'text-violet-700 bg-violet-50',
    },
    {
      icon: RefreshCw,
      title: 'Auto Follow-Up & No-Show Recovery',
      desc: 'Automated 15-day overdue follow-up reminders and missed-visit recovery via Email and 1-click WhatsApp messages.',
      color: 'text-amber-700 bg-amber-50',
    },
    {
      icon: Video,
      title: 'In-Clinic + Video Consultations',
      desc: 'Support both OPD walk-ins and online video or phone consultations on a single unified booking page.',
      color: 'text-sky-700 bg-sky-50',
    },
    {
      icon: ShieldCheck,
      title: 'Strict RLS Data Isolation',
      desc: 'Every hospital and clinic operates inside its own PostgreSQL Row Level Security (RLS) boundary with zero cross-tenant leakage.',
      color: 'text-emerald-700 bg-emerald-50',
    },
    {
      icon: Lock,
      title: 'DPDP Consent & Audit Trail',
      desc: 'Every patient booking records a timestamped privacy consent along with rate limiting, audit trails, and enterprise security headers.',
      color: 'text-rose-700 bg-rose-50',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />

      {/* Vibrant Hero Banner */}
      <section className="hero-mesh relative overflow-hidden py-14 sm:py-20 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-teal-100 ring-1 ring-white/25 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Built for Single Clinics &amp; Multi-Specialty Hospitals
              </span>
              <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[3.25rem]">
                Smart Hospital &amp; Clinic Appointments on{' '}
                <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
                  Web, WhatsApp &amp; Email
                </span>
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
                Let patients skip the line by choosing departments, doctors, and live slots online — while hospitals &amp; doctors get Live OPD Queue TV Displays, Multi-Doctor Scheduling, AI Photo OCR, Automated Follow-Ups, and Enterprise Security.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/clinics"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/30 transition hover:brightness-105"
                >
                  <CalendarCheck className="h-4 w-4" /> Find Hospital / Book Slot{' '}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/my-appointments"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
                >
                  <CalendarSearch className="h-4 w-4 text-sky-300" /> Track / Manage Booking
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-slate-950/40 px-5 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-slate-950/60"
                >
                  Hospital / Doctor Login
                </Link>
              </div>

              {/* Trust Strip */}
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-300" /> DPDP Act 2023 Ready
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-sky-300" /> 256-Bit TLS + RLS Isolated
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-amber-300" /> Zero Double-Bookings
                </span>
              </div>
            </div>

            {/* Right Interactive-Style Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/20 bg-white/10 p-5 shadow-2xl backdrop-blur-lg">
                <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-sm">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">
                        Live OPD Experience
                      </div>
                      <div className="text-base font-extrabold text-slate-900">
                        Apollo-Style Hospital Flow
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800">
                      NABH Ready
                    </span>
                  </div>

                  <div className="mt-4 space-y-2.5 text-xs">
                    {[
                      { dept: 'Cardiology Wing • 2nd Floor', doc: 'Dr. R. Sharma (MD)', token: 'OPD-014', bg: 'bg-rose-50 border-rose-200 text-rose-800' },
                      { dept: 'Pediatrics OPD • 1st Floor', doc: 'Dr. A. Mehta (MBBS, MD)', token: 'OPD-009', bg: 'bg-sky-50 border-sky-200 text-sky-800' },
                      { dept: 'Dental Care • Ground Wing', doc: 'Dr. P. Verma (MDS)', token: 'OPD-021', bg: 'bg-teal-50 border-teal-200 text-teal-800' },
                    ].map((row) => (
                      <div
                        key={row.token}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"
                      >
                        <div>
                          <div className="font-bold text-slate-900">{row.doc}</div>
                          <div className="text-[11px] text-slate-500">{row.dept}</div>
                        </div>
                        <span className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-extrabold ${row.bg}`}>
                          {row.token}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[10px] font-extrabold">
                    <div className="rounded-xl bg-teal-50 p-2 text-teal-800">
                      <div className="text-sm font-extrabold">100%</div>
                      <div>RLS Isolated</div>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-2 text-emerald-800">
                      <div className="text-sm font-extrabold">3-Way</div>
                      <div>Web / WA / Mail</div>
                    </div>
                    <div className="rounded-xl bg-indigo-50 p-2 text-indigo-800">
                      <div className="text-sm font-extrabold">24×7</div>
                      <div>Self-Service</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-14 space-y-16">
        {/* Specialties Quick Strip */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                Multi-Specialty Ready
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Popular Hospital Departments
              </h2>
            </div>
            <Link
              href="/clinics"
              className="inline-flex items-center gap-1 text-xs font-extrabold text-teal-700 hover:underline"
            >
              Explore All Hospitals &amp; Clinics <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {specialties.map((s) => {
              const Icon = s.icon;
              return (
                <Link
                  key={s.name}
                  href={`/clinics?q=${encodeURIComponent(s.name)}`}
                  className={`group rounded-2xl border p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md ${s.bg}`}
                >
                  <div
                    className={`mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${s.color} text-white shadow-sm transition group-hover:scale-105`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="text-xs font-extrabold text-slate-900">{s.name}</div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3 Booking Channels */}
        <section>
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              Effortless for Patients
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Book Any Way You Prefer
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {channels.map((ch) => {
              const Icon = ch.icon;
              return (
                <div
                  key={ch.title}
                  className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className={`bg-gradient-to-r ${ch.gradient} p-5 text-white`}>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                        {ch.badge}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-extrabold">{ch.title}</h3>
                  </div>
                  <div className="p-5">
                    <p className="text-xs leading-relaxed text-slate-600">{ch.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Enterprise Capabilities */}
        <section>
          <div className="mb-8">
            <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
              For Doctors, Clinics &amp; Hospitals
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Everything Required to Scale OPD Operations
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {enterpriseFeatures.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-teal-200 hover:shadow-md"
                >
                  <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl ${f.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Privacy & Security CTA Card */}
        <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-slate-900 to-teal-900 p-8 sm:p-10 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                <ShieldCheck className="h-3.5 w-3.5" /> Healthcare-Grade Security &amp; Privacy
              </span>
              <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                Your Data, Your Control — Built-In Protection
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                PostgreSQL Row Level Security (RLS), HTTPS/TLS encryption, sliding-window rate limiting, cryptographic one-time tokens, full audit logs, and a DPDP Act 2023-aligned Privacy Policy with explicit booking consent.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/security"
                className="rounded-xl bg-white px-5 py-3 text-xs font-extrabold text-slate-900 hover:bg-slate-100"
              >
                Explore Security Center
              </Link>
              <Link
                href="/privacy"
                className="rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-xs font-extrabold text-white hover:bg-white/20"
              >
                Privacy Policy
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
