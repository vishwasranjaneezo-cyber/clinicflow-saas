export function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getTodayIST(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date()); // YYYY-MM-DD
}

export function getCurrentTimeIST(): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return formatter.format(new Date()); // HH:MM
}

export function addDaysToDate(dateStr: string, days: number): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function getDayShortName(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()];
}

export function getNextDaysIST(count = 7): Array<{ date: string; day: string; label: string }> {
  const today = getTodayIST();
  const out: Array<{ date: string; day: string; label: string }> = [];
  for (let i = 0; i < count; i++) {
    const date = addDaysToDate(today, i);
    const parts = date.split('-').map(Number);
    const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    const day =
      i === 0
        ? 'Today'
        : i === 1
        ? 'Tomorrow'
        : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()];
    const monthShort = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    out.push({ date, day, label: `${parts[2]} ${monthShort}` });
  }
  return out;
}

export function slugifyClinic(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 48);
}

export function normalizePhoneDigits(phone: string): string {
  return (phone || '').replace(/\D/g, '');
}

export function phonesMatch(a: string, b: string): boolean {
  const da = normalizePhoneDigits(a);
  const db = normalizePhoneDigits(b);
  if (da.length < 7 || db.length < 7) return false;
  if (da === db) return true;
  if (da.length >= 10 && db.length >= 10) {
    return da.slice(-10) === db.slice(-10);
  }
  return false;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  if (!phone) return '';
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 10) digits = '91' + digits;
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoLink(to: string, subject: string, body: string): string {
  if (!to) return '';
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildMapsUrl(name: string, address: string): string {
  const q = [name, address].filter(Boolean).join(', ');
  if (!q) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function getBookingRef(id: string, explicitRef?: string): string {
  if (explicitRef && explicitRef.trim()) return explicitRef.trim().toUpperCase();
  const clean = (id || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `CF-${clean.slice(0, 6) || '000000'}`;
}

export function parseTimeToMinutes(hhmm: string): number {
  const parts = (hhmm || '').split(':').map(Number);
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return -1;
  return parts[0] * 60 + parts[1];
}

export function formatMinutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const mins = parseTimeToMinutes(hhmm);
  if (mins < 0) return hhmm;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function generateTimeSlots(
  openTime = '09:30',
  closeTime = '20:00',
  durationMins = 30
): string[] {
  const start = parseTimeToMinutes(openTime);
  const end = parseTimeToMinutes(closeTime);
  const step = Math.max(10, Math.min(120, Number(durationMins) || 30));
  if (start < 0 || end <= start) {
    return generateTimeSlots('09:30', '20:00', 30);
  }
  const slots: string[] = [];
  for (let m = start; m < end; m += step) {
    slots.push(formatMinutesToTime(m));
  }
  return slots;
}

export function groupSlotsByPeriod(slots: string[]): {
  morning: string[];
  afternoon: string[];
  evening: string[];
} {
  const morning: string[] = [];
  const afternoon: string[] = [];
  const evening: string[] = [];
  for (const s of slots) {
    const mins = parseTimeToMinutes(s);
    if (mins < 12 * 60) morning.push(s);
    else if (mins < 17 * 60) afternoon.push(s);
    else evening.push(s);
  }
  return { morning, afternoon, evening };
}

export function parseServicesList(raw?: string): string[] {
  const defaults = ['General Consultation', 'Follow-Up Checkup', 'Health Checkup', 'Emergency / Urgent'];
  if (!raw || !raw.trim()) return defaults;
  const items = raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 ? items : defaults;
}

export function buildGoogleCalendarUrl(input: {
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  durationMins?: number;
  details?: string;
  location?: string;
}): string {
  const dParts = input.date.split('-').map(Number);
  const tParts = (input.time || '10:00').split(':').map(Number);
  if (dParts.length !== 3 || dParts.some(Number.isNaN)) return '';
  const dur = Math.max(15, input.durationMins || 30);
  const startUtc = new Date(
    Date.UTC(dParts[0], dParts[1] - 1, dParts[2], tParts[0] || 10, tParts[1] || 0) -
      5.5 * 60 * 60 * 1000
  );
  const endUtc = new Date(startUtc.getTime() + dur * 60 * 1000);
  const fmt = (dt: Date) => dt.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: input.title,
    dates: `${fmt(startUtc)}/${fmt(endUtc)}`,
    details: input.details || '',
    location: input.location || '',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcsContent(input: {
  uid: string;
  title: string;
  date: string;
  time: string;
  durationMins?: number;
  details?: string;
  location?: string;
}): string {
  const dParts = input.date.split('-').map(Number);
  const tParts = (input.time || '10:00').split(':').map(Number);
  const dur = Math.max(15, input.durationMins || 30);
  const startUtc = new Date(
    Date.UTC(dParts[0], dParts[1] - 1, dParts[2], tParts[0] || 10, tParts[1] || 0) -
      5.5 * 60 * 60 * 1000
  );
  const endUtc = new Date(startUtc.getTime() + dur * 60 * 1000);
  const fmt = (dt: Date) => dt.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const esc = (s: string) => s.replace(/[\r\n]+/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ClinicFlow//Appointment//EN',
    'BEGIN:VEVENT',
    `UID:${esc(input.uid)}@clinicflow`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(startUtc)}`,
    `DTEND:${fmt(endUtc)}`,
    `SUMMARY:${esc(input.title)}`,
    `DESCRIPTION:${esc(input.details || '')}`,
    `LOCATION:${esc(input.location || '')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('YOUR_PROJECT')
  );
}

export function maskPhone(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  if (digits.length < 6) return '***';
  return `${digits.slice(0, 2)}••••${digits.slice(-4)}`;
}

export function maskEmail(email: string): string {
  const parts = (email || '').split('@');
  if (parts.length !== 2 || !parts[0]) return '***';
  const name = parts[0];
  const masked = name.length <= 2 ? `${name[0]}*` : `${name.slice(0, 2)}***`;
  return `${masked}@${parts[1]}`;
}

export function getBrandGradient(color?: string): string {
  switch (color) {
    case 'blue':
      return 'from-blue-800 via-blue-700 to-cyan-600';
    case 'indigo':
      return 'from-indigo-800 via-violet-700 to-blue-600';
    case 'emerald':
      return 'from-emerald-800 via-emerald-700 to-teal-600';
    case 'rose':
      return 'from-rose-800 via-pink-700 to-orange-600';
    default:
      return 'from-teal-800 via-teal-700 to-emerald-600';
  }
}

export function formatOrgTypeLabel(type?: string): string {
  switch (type) {
    case 'hospital':
      return 'Multi-Specialty Hospital';
    case 'polyclinic':
      return 'Polyclinic';
    case 'diagnostic':
      return 'Diagnostic Center';
    default:
      return 'Clinic';
  }
}

export function formatTokenNumber(countForDay: number): string {
  return `OPD-${String(Math.max(1, countForDay)).padStart(3, '0')}`;
}
