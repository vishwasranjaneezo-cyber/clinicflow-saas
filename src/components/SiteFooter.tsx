import Link from 'next/link';
import { Lock, Mail, MessageCircle, ShieldCheck, Stethoscope } from 'lucide-react';

export default function SiteFooter() {
  return (
    <footer className="no-print mt-16 border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 via-emerald-500 to-indigo-500 text-white">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-extrabold text-white">ClinicFlow Pro</div>
                <div className="text-[11px] text-slate-400">Hospitals &amp; Clinics SaaS</div>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              A secure, modern, and automated appointment platform built for multi-specialty hospitals, polyclinics, and doctors — supporting Online, WhatsApp &amp; Email bookings.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-500/30">
                <ShieldCheck className="h-3 w-3" /> DPDP Act Ready
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 text-[10px] font-bold text-sky-300 ring-1 ring-sky-500/30">
                <Lock className="h-3 w-3" /> 256-Bit TLS
              </span>
            </div>
          </div>

          {/* Patients */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              For Patients
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/clinics" className="hover:text-teal-300 transition">
                  Find Hospitals &amp; Clinics
                </Link>
              </li>
              <li>
                <Link href="/my-appointments" className="hover:text-teal-300 transition">
                  Track / Manage My Bookings
                </Link>
              </li>
              <li>
                <Link href="/clinics?mode=online" className="hover:text-teal-300 transition">
                  Video / Phone Consultation
                </Link>
              </li>
              <li>
                <Link href="/clinics?type=hospital" className="hover:text-teal-300 transition">
                  Multi-Specialty Hospitals
                </Link>
              </li>
            </ul>
          </div>

          {/* Hospitals & Doctors */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              For Hospitals &amp; Doctors
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/login" className="hover:text-teal-300 transition">
                  Doctor / Hospital Staff Login
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-teal-300 transition">
                  Clinic &amp; OPD Dashboard
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-teal-300 transition">
                  Super Admin Control Panel
                </Link>
              </li>
              <li className="flex items-center gap-3 pt-1 text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-400" /> WhatsApp
                </span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-sky-400" /> Email Ready
                </span>
              </li>
            </ul>
          </div>

          {/* Security & Legal */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Security &amp; Legal
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/security" className="hover:text-teal-300 transition">
                  Security &amp; Data Safety Center
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-teal-300 transition">
                  Privacy Policy (DPDP 2023)
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-teal-300 transition">
                  Terms of Service &amp; Disclaimers
                </Link>
              </li>
              <li>
                <a href="/ClinicFlow_Pro_English_Brochure.pdf" download className="text-emerald-300 font-bold hover:text-emerald-200 transition">
                  ⬇ Download Brochure (English PDF)
                </a>
              </li>
              <li>
                <a href="/ClinicFlow_Pro_Hindi_Brochure.pdf" download className="text-teal-300 font-bold hover:text-teal-200 transition">
                  ⬇ Download Brochure (Hindi PDF)
                </a>
              </li>
            </ul>
            <p className="mt-4 rounded-xl bg-white/5 p-2.5 text-[10px] leading-relaxed text-slate-400 ring-1 ring-white/10">
              <strong className="text-amber-300">Emergency Notice:</strong> For life-threatening emergencies, please call <strong className="text-white">108 / 112</strong> or visit the nearest hospital emergency department immediately.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-6 text-[11px] text-slate-500">
          <div>© {new Date().getFullYear()} ClinicFlow Pro. All rights reserved.</div>
          <div>Built with Multi-Tenant RLS Isolation, Encrypted Auth &amp; Privacy-by-Design.</div>
        </div>
      </div>
    </footer>
  );
}
