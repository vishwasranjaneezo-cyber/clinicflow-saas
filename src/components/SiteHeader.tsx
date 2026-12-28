'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, CalendarSearch, Menu, ShieldCheck, Stethoscope, X } from 'lucide-react';

const navLinks = [
  { href: '/clinics', label: 'Hospitals & Clinics', icon: Building2 },
  { href: '/my-appointments', label: 'My Bookings', icon: CalendarSearch },
  { href: '/security', label: 'Security', icon: ShieldCheck },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 via-emerald-600 to-indigo-600 text-white shadow-sm transition group-hover:scale-105">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 leading-tight">
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                ClinicFlow
              </span>
              <span className="rounded-full bg-gradient-to-r from-indigo-600 to-teal-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
                Pro
              </span>
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              Hospitals &amp; Clinics Platform
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/privacy"
            className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
              pathname === '/privacy'
                ? 'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Privacy
          </Link>
          <div className="ml-2 h-5 w-px bg-slate-200" />
          <Link
            href="/clinics"
            className="ml-2 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
          >
            Book Slot
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            Staff Login
          </Link>
        </nav>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label="Toggle Menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden space-y-1.5">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <Icon className="h-4 w-4 text-teal-600" /> {item.label}
              </Link>
            );
          })}
          <Link
            href="/privacy"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Terms of Service
          </Link>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Link
              href="/clinics"
              onClick={() => setOpen(false)}
              className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-center text-xs font-bold text-white"
            >
              Book Slot
            </Link>
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-center text-xs font-bold text-white"
            >
              Staff Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
