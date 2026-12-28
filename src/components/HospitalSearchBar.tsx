'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Building2, IndianRupee, MapPin, Search, X } from 'lucide-react';

interface SearchClinicItem {
  id: string;
  name: string;
  slug: string;
  city: string;
  address: string;
  specialty: string;
  accreditation: string;
  consultation_fee: number;
  departments: string[];
  services: string[];
  organization_type: string;
}

const quickChips = ['Navi Mumbai', 'Mumbai', 'Thane', 'Vashi', 'Belapur', 'Bandra', 'Cardiology', 'Dental'];

export default function HospitalSearchBar() {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [items, setItems] = useState<SearchClinicItem[]>([]);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch('/api/public/clinics')
      .then((r) => r.json())
      .then((j) => {
        if (j.clinics) setItems(j.clinics);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const matches = useMemo(() => {
    const tokens = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return items.slice(0, 6);
    return items
      .filter((c) => {
        const hay = `${c.name} ${c.city} ${c.address} ${c.specialty} ${c.accreditation} ${c.departments.join(' ')} ${c.services.join(' ')}`.toLowerCase();
        return tokens.every((t) => hay.includes(t));
      })
      .slice(0, 8);
  }, [items, query]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    router.push(query.trim() ? `/clinics?q=${encodeURIComponent(query.trim())}` : '/clinics');
  }

  return (
    <div ref={wrapperRef} className="relative mt-6 max-w-2xl">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-2xl bg-white/95 p-2 shadow-2xl ring-1 ring-white/40 backdrop-blur"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-700" />
          <input
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Search any hospital, area (Vashi, Bandra, Thane) or specialty..."
            className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-8 text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="btn-3d shrink-0 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-4 sm:px-5 py-2.5 text-xs font-extrabold text-white"
        >
          Search &amp; Book
        </button>
      </form>

      {/* Live Autocomplete Dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-bold text-slate-500">
            <span>
              {query.trim()
                ? `Matching Hospitals & Clinics (${matches.length})`
                : `Top Hospitals & Clinics (${items.length} Available)`}
            </span>
            <Link
              href={query.trim() ? `/clinics?q=${encodeURIComponent(query.trim())}` : '/clinics'}
              onClick={() => setOpen(false)}
              className="text-teal-700 hover:underline"
            >
              View All →
            </Link>
          </div>
          {matches.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500">
              No exact match for &ldquo;{query}&rdquo;. Try searching by city (Navi Mumbai, Mumbai, Thane) or specialty.
            </div>
          ) : (
            <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {matches.map((c) => (
                <Link
                  key={c.id}
                  href={`/book/${c.slug}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-teal-50/70"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-indigo-600 text-white">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-extrabold text-slate-900">
                          {c.name}
                        </span>
                        {c.accreditation && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-800">
                            {c.accreditation}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
                        <MapPin className="h-3 w-3 shrink-0 text-teal-600" />
                        <span className="truncate">
                          {c.city ? `${c.city} — ` : ''}
                          {c.address || c.specialty}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {c.consultation_fee > 0 && (
                      <span className="hidden sm:inline-flex items-center rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-extrabold text-emerald-800">
                        <IndianRupee className="h-3 w-3" />
                        {c.consultation_fee}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-[11px] font-extrabold text-white">
                      Book <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Search Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 mr-1">
          Quick Search:
        </span>
        {quickChips.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => {
              setQuery(chip);
              setOpen(true);
            }}
            className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-white/25"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
