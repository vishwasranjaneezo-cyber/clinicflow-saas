import Link from 'next/link';
import { CalendarCheck, Camera, Mail, RefreshCw, ShieldCheck, Star } from 'lucide-react';

export default function HomePage() {
  const features = [
    {
      icon: CalendarCheck,
      title: '1-Link Multi-Clinic SaaS',
      desc: 'Alag Google Sheet banane ki zaroorat nahi. Ek hi Web App me unlimited SEO/GMB clinics manage karein.',
    },
    {
      icon: Camera,
      title: 'Photo Upload AI OCR',
      desc: 'Register ya prescription ki photo upload karein — Gemini AI details auto-detect karke form bhar dega.',
    },
    {
      icon: Mail,
      title: 'Daily Doctor Digest',
      desc: 'Roz subah doctor & assistant ko aaj ke appointments email par milenge with Confirm / Reschedule / Cancel / Postpone links.',
    },
    {
      icon: RefreshCw,
      title: '15-Day Auto Follow-Ups',
      desc: 'Doctor bhool jaye tab bhi system automatically 15 din baad un patients ko email karega jo visit nahi kar paye.',
    },
    {
      icon: Star,
      title: 'GMB Booking & Reviews',
      desc: 'Har clinic ka public booking link (/book/clinic-name) aur Completed visit par 1-click Google Review request.',
    },
    {
      icon: ShieldCheck,
      title: 'Isolated Client Logins',
      desc: 'Har clinic ke doctor aur assistant ka apna secure login — koi bhi dusre clinic ka data nahi dekh sakta.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 font-bold text-white">
              C
            </div>
            <div>
              <div className="text-base font-bold text-slate-900">ClinicFlow</div>
              <div className="text-xs text-slate-500">Multi-Clinic Automation</div>
            </div>
          </div>
          <Link
            href="/login"
            className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Login
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 border border-teal-200">
            Free Value-Add Tool for SEO &amp; GMB Clients
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Clinic Appointments, Follow-Ups &amp; GMB Reviews — <span className="text-teal-700">Automated</span>
          </h1>
          <p className="mt-4 text-base text-slate-600">
            Apne sabhi clinic clients ko ek single Web App me manage karein. Photo scan se entry, doctor ko roz subah 1-click email digest, 15-day auto follow-ups aur Google Review boost.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-teal-800"
            >
              Open Admin / Clinic Login
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-slate-900">{f.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
