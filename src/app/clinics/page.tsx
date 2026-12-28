'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Ambulance,
  Award,
  BedDouble,
  Building2,
  CalendarCheck,
  Clock,
  IndianRupee,
  Mail,
  MapPin,
  MessageCircle,
  PhoneCall,
  Search,
  ShieldCheck,
  Stethoscope,
  Users,
  Video,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  buildMailtoLink,
  buildMapsUrl,
  buildWhatsAppLink,
  formatOrgTypeLabel,
  formatTime12h,
  getBrandGradient,
} from '@/lib/utils';

interface PublicClinicCard {
  id: string;
  name: string;
  slug: string;
  doctor_name: string;
  organization_type: string;
  city: string;
  accreditation: string;
  emergency_phone: string;
  total_beds: number;
  parking_available: boolean;
  ambulance_available: boolean;
  insurance_accepted: boolean;
  languages_spoken: string;
  brand_color: string;
  specialty: string;
  bio: string;
  phone: string;
  whatsapp_number: string;
  contact_email: string;
  address: string;
  consultation_fee: number;
  open_time: string;
  close_time: string;
  slot_duration: number;
  closed_days: string;
  services: string[];
  departments: string[];
  doctors_count: number;
  allow_online_consultation: boolean;
  allow_whatsapp_booking: boolean;
  allow_email_booking: boolean;
}

const cityFilters = ['All Cities', 'Navi Mumbai', 'Mumbai', 'Thane'];

const filters = [
  { key: 'all', label: 'All Facilities' },
  { key: 'hospital', label: 'Hospitals' },
  { key: 'clinic', label: 'Clinics' },
  { key: 'polyclinic', label: 'Polyclinics' },
  { key: 'online', label: 'Video Consult' },
  { key: 'emergency', label: '24×7 Emergency' },
];

function DirectoryInner() {
  const params = useSearchParams();
  const initialQ = params.get('q') || '';
  const initialFilter =
    params.get('mode') === 'online'
      ? 'online'
      : params.get('type') || 'all';

  const [clinics, setClinics] = useState<PublicClinicCard[]>([]);
  const [query, setQuery] = useState(initialQ);
  const [activeCity, setActiveCity] = useState('All Cities');
  const [activeFilter, setActiveFilter] = useState(initialFilter);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/public/clinics')
      .then((r) => r.json())
      .then((j) => {
        if (j.clinics) setClinics(j.clinics);
        else setError(j.error || 'Could not load clinics.');
      })
      .catch(() => setError('Unable to load clinics right now.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = clinics.filter((c) => {
    if (activeCity !== 'All Cities' && (c.city || '').toLowerCase() !== activeCity.toLowerCase()) {
      return false;
    }
    if (activeFilter === 'hospital' && c.organization_type !== 'hospital') return false;
    if (activeFilter === 'clinic' && c.organization_type !== 'clinic') return false;
    if (activeFilter === 'polyclinic' && c.organization_type !== 'polyclinic') return false;
    if (activeFilter === 'diagnostic' && c.organization_type !== 'diagnostic') return false;
    if (activeFilter === 'online' && !c.allow_online_consultation) return false;
    if (activeFilter === 'emergency' && !c.emergency_phone && !c.ambulance_available) return false;

    const tokens = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return true;
    const hay = `${c.name} ${c.doctor_name} ${c.specialty} ${c.city} ${c.address} ${c.accreditation} ${c.departments.join(' ')} ${c.services.join(' ')}`.toLowerCase();
    return tokens.every((t) => hay.includes(t));
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="hero-mesh rounded-3xl p-6 sm:p-10 text-white shadow-md">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-teal-100 ring-1 ring-white/20">
            <Building2 className="h-3.5 w-3.5" /> Verified Healthcare Network
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold">
            Find Hospitals, Polyclinics &amp; Doctors
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-200">
            Search by department, city, doctor, or facility — book instantly via Online Slot, WhatsApp, or Email.
          </p>
        </div>

        <div className="relative mt-6 max-w-2xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search hospital, clinic, doctor, cardiology, city or service..."
            className="w-full rounded-2xl bg-white py-3.5 pl-11 pr-4 text-sm font-medium text-slate-900 shadow-lg outline-none focus:ring-2 focus:ring-emerald-300"
          />
        </div>

        {/* City Selector Pills (MMR: Navi Mumbai, Mumbai, Thane) */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-200 mr-1">
            City:
          </span>
          {cityFilters.map((city) => {
            const count =
              city === 'All Cities'
                ? clinics.length
                : clinics.filter((c) => (c.city || '').toLowerCase() === city.toLowerCase()).length;
            return (
              <button
                key={city}
                type="button"
                onClick={() => setActiveCity(city)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  activeCity === city
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-md'
                    : 'bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25'
                }`}
              >
                {city} {clinics.length > 0 ? `(${count})` : ''}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setActiveFilter(f.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                activeFilter === f.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-12 text-center text-sm font-medium text-slate-500">
          Loading hospitals &amp; clinics...
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm font-semibold text-rose-700">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <Stethoscope className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-extrabold text-slate-800">
            No hospitals or clinics matched
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {query || activeFilter !== 'all' || activeCity !== 'All Cities'
              ? 'Try clearing your search or selecting a different filter.'
              : 'No active hospitals or clinics are listed yet.'}
          </p>
          {(query || activeFilter !== 'all' || activeCity !== 'All Cities') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveCity('All Cities');
                setActiveFilter('all');
              }}
              className="mt-4 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
            <span>
              Showing <b className="text-slate-900">{filtered.length}</b> of{' '}
              <b className="text-slate-900">{clinics.length}</b> verified hospitals &amp; clinics
              {activeCity !== 'All Cities' ? ` in ${activeCity}` : ''}
            </span>
            {(query || activeFilter !== 'all' || activeCity !== 'All Cities') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveCity('All Cities');
                  setActiveFilter('all');
                }}
                className="font-bold text-teal-700 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const grad = getBrandGradient(c.brand_color);
            const waHref =
              c.allow_whatsapp_booking && (c.whatsapp_number || c.phone)
                ? buildWhatsAppLink(
                    c.whatsapp_number || c.phone,
                    `Namaste ${c.name}, mujhe appointment book karna hai. Please available slots & doctors batayein.`
                  )
                : '';
            const mailHref =
              c.allow_email_booking && c.contact_email
                ? buildMailtoLink(
                    c.contact_email,
                    `Appointment Request — ${c.name}`,
                    `Namaste ${c.name},\n\nMujhe appointment book karna hai.\n\nPatient Name:\nMobile Number:\nDepartment / Doctor:\nPreferred Date & Time:\nMode (In-Clinic / Video):\nReason:\n\nThank you!`
                  )
                : '';
            const mapsHref = c.address ? buildMapsUrl(c.name, c.address) : '';

            return (
              <div
                key={c.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className={`bg-gradient-to-r ${grad} p-5 text-white`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                        {formatOrgTypeLabel(c.organization_type)}
                      </span>
                      {c.accreditation && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/90 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                          <Award className="h-3 w-3" /> {c.accreditation}
                        </span>
                      )}
                    </div>
                    {c.consultation_fee > 0 && (
                      <div className="rounded-xl bg-white/15 px-2.5 py-1 text-right backdrop-blur">
                        <div className="text-[9px] font-semibold opacity-90">From</div>
                        <div className="inline-flex items-center text-sm font-extrabold">
                          <IndianRupee className="h-3.5 w-3.5" />
                          {c.consultation_fee}
                        </div>
                      </div>
                    )}
                  </div>
                  <h2 className="mt-3 text-lg font-extrabold leading-snug">{c.name}</h2>
                  <p className="text-xs text-white/90 font-medium">
                    {c.specialty} • {c.doctor_name}
                  </p>
                </div>

                <div className="flex flex-1 flex-col p-5 space-y-3">
                  {c.bio && <p className="text-xs text-slate-500 line-clamp-2">{c.bio}</p>}

                  {/* Hospital / Facility Metrics */}
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    {c.doctors_count > 1 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-indigo-700">
                        <Users className="h-3 w-3" /> {c.doctors_count} Doctors
                      </span>
                    )}
                    {c.total_beds > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-sky-700">
                        <BedDouble className="h-3 w-3" /> {c.total_beds} Beds
                      </span>
                    )}
                    {c.allow_online_consultation && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2 py-1 text-violet-700">
                        <Video className="h-3 w-3" /> Video Consult
                      </span>
                    )}
                    {c.ambulance_available && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-rose-700">
                        <Ambulance className="h-3 w-3" /> 24×7 Ambulance
                      </span>
                    )}
                    {c.insurance_accepted && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-emerald-700">
                        <ShieldCheck className="h-3 w-3" /> Cashless TPA
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                      <span>
                        {formatTime12h(c.open_time)} – {formatTime12h(c.close_time)}
                        {c.closed_days ? ` (Closed: ${c.closed_days})` : ''}
                      </span>
                    </div>
                    {c.address && (
                      <div className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span className="line-clamp-2">
                          {c.city ? `${c.city} — ` : ''}
                          {c.address}{' '}
                          {mapsHref && (
                            <a
                              href={mapsHref}
                              target="_blank"
                              rel="noreferrer"
                              className="font-bold text-teal-700 hover:underline"
                            >
                              Map
                            </a>
                          )}
                        </span>
                      </div>
                    )}
                    {c.emergency_phone && (
                      <div className="flex items-center gap-1.5 text-rose-700 font-bold">
                        <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                        Emergency: {c.emergency_phone}
                      </div>
                    )}
                  </div>

                  {(c.departments.length > 0 ? c.departments : c.services).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {(c.departments.length > 0 ? c.departments : c.services)
                        .slice(0, 4)
                        .map((item) => (
                          <span
                            key={item}
                            className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                          >
                            {item}
                          </span>
                        ))}
                    </div>
                  )}

                  <div className="mt-auto pt-3 space-y-2">
                    <Link
                      href={`/book/${c.slug}`}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r ${grad} px-4 py-2.5 text-xs font-extrabold text-white shadow-xs hover:opacity-95`}
                    >
                      <CalendarCheck className="h-4 w-4" /> Book Appointment Slot
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                      {waHref ? (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                        </a>
                      ) : c.phone ? (
                        <a
                          href={`tel:${c.phone}`}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
                        >
                          <PhoneCall className="h-3.5 w-3.5" /> Call Desk
                        </a>
                      ) : (
                        <div />
                      )}
                      {mailHref ? (
                        <a
                          href={mailHref}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
                        >
                          <Mail className="h-3.5 w-3.5" /> Email Book
                        </a>
                      ) : mapsHref ? (
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
                        >
                          <MapPin className="h-3.5 w-3.5" /> Directions
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        </>
      )}
    </main>
  );
}

export default function ClinicsDirectoryPage() {
  return (
    <div className="panel-bg-3d min-h-screen">
      <SiteHeader />
      <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading...</div>}>
        <DirectoryInner />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
