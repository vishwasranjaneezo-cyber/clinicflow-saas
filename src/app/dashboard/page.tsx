'use client';

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Copy, LogOut, RefreshCw, Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ActivityLog, Appointment, AppointmentStatus, Clinic } from '@/lib/types';
import { addDaysToDate, buildWhatsAppLink, getTodayIST } from '@/lib/utils';

type TabKey = 'overview' | 'add' | 'all' | 'settings';

const badgeClass: Record<AppointmentStatus, string> = {
  Scheduled: 'bg-slate-200 text-slate-700',
  Confirmed: 'bg-teal-100 text-teal-800',
  Rescheduled: 'bg-blue-100 text-blue-800',
  Postponed: 'bg-violet-100 text-violet-800',
  Completed: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-red-100 text-red-700',
};

export default function DashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>('overview');
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);

  const today = getTodayIST();

  // Add / OCR Form
  const [form, setForm] = useState({
    patient_name: '',
    phone: '',
    email: '',
    appointment_date: today,
    appointment_time: '10:30',
    reason: '',
    follow_up_days: '',
    notes: '',
    send_email: true,
    source: 'manual' as 'manual' | 'ocr',
  });
  const [photoBase64, setPhotoBase64] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [scanning, setScanning] = useState(false);

  // Filters & Edit Modal
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [editDraft, setEditDraft] = useState({
    status: 'Scheduled' as AppointmentStatus,
    appointment_date: '',
    appointment_time: '',
    follow_up_days: '',
    notes: '',
  });

  // Settings form
  const [settingsForm, setSettingsForm] = useState({
    name: '',
    doctor_name: '',
    doctor_email: '',
    assistant_email: '',
    phone: '',
    address: '',
    gmb_review_link: '',
    digest_hour: 8,
  });

  function notify(msg: string, err = false) {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 4000);
  }

  const loadData = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, clinic_id')
      .eq('id', user.id)
      .single();

    if (profile?.role === 'super_admin' && !profile.clinic_id) {
      router.push('/admin');
      return;
    }
    if (!profile?.clinic_id) {
      notify('No clinic assigned to your account. Contact your SEO agency admin.', true);
      setLoading(false);
      return;
    }

    const [{ data: c }, { data: appts }, { data: logRows }] = await Promise.all([
      supabase.from('clinics').select('*').eq('id', profile.clinic_id).single(),
      supabase
        .from('appointments')
        .select('*')
        .eq('clinic_id', profile.clinic_id)
        .order('created_at', { ascending: false }),
      supabase
        .from('activity_logs')
        .select('*')
        .eq('clinic_id', profile.clinic_id)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    if (c) {
      setClinic(c);
      setSettingsForm({
        name: c.name || '',
        doctor_name: c.doctor_name || '',
        doctor_email: c.doctor_email || '',
        assistant_email: c.assistant_email || '',
        phone: c.phone || '',
        address: c.address || '',
        gmb_review_link: c.gmb_review_link || '',
        digest_hour: c.digest_hour ?? 8,
      });
    }
    setAppointments(appts || []);
    setLogs(logRows || []);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handlePhotoSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1400;
        let w = img.width;
        let h = img.height;
        if (w > maxW) {
          h = Math.round(h * (maxW / w));
          w = maxW;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d')?.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        setPhotoPreview(compressed);
        setPhotoBase64(compressed.split(',')[1]);
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  }

  async function runPhotoScan() {
    if (!photoBase64) return;
    setScanning(true);
    const res = await fetch('/api/ocr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64Data: photoBase64, mimeType: 'image/jpeg' }),
    });
    const json = await res.json();
    setScanning(false);
    if (!res.ok) {
      notify(json.error || 'Photo scan failed', true);
      return;
    }
    const d = json.data || {};
    setForm((prev) => ({
      ...prev,
      patient_name: d.patientName || prev.patient_name,
      phone: d.phone || prev.phone,
      email: d.email || prev.email,
      appointment_date: d.appointmentDate || prev.appointment_date,
      appointment_time: d.appointmentTime || prev.appointment_time,
      reason: d.reason || prev.reason,
      follow_up_days: d.followUpDays ? String(d.followUpDays) : prev.follow_up_days,
      notes: d.notes || prev.notes,
      source: 'ocr',
    }));
    notify('AI ne details auto-fill kar di! Verify karke Save dabayein.');
  }

  async function saveNewAppointment(e: FormEvent) {
    e.preventDefault();
    if (!clinic) return;
    const supabase = createClient();
    const days = parseInt(form.follow_up_days, 10) || 0;
    const followUpDue = days > 0 ? addDaysToDate(form.appointment_date, days) : null;

    const { data: inserted, error } = await supabase
      .from('appointments')
      .insert({
        clinic_id: clinic.id,
        patient_name: form.patient_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        appointment_date: form.appointment_date,
        appointment_time: form.appointment_time || '10:30',
        reason: form.reason.trim(),
        status: 'Scheduled',
        follow_up_days: days > 0 ? days : null,
        follow_up_due_date: followUpDue,
        notes: form.notes.trim(),
        source: form.source,
      })
      .select()
      .single();

    if (error) {
      notify(error.message, true);
      return;
    }

    await supabase.from('activity_logs').insert({
      clinic_id: clinic.id,
      action: form.source === 'ocr' ? 'OCR_ENTRY' : 'MANUAL_ENTRY',
      appointment_id: inserted.id,
      details: `Added ${inserted.patient_name} for ${inserted.appointment_date}${days ? ` (Follow-up: ${days}d)` : ''}`,
    });

    if (form.send_email && form.email.trim()) {
      await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'status', appointmentId: inserted.id, label: 'Appointment Booked' }),
      });
    }

    notify('Appointment save ho gaya!');
    setForm({
      patient_name: '',
      phone: '',
      email: '',
      appointment_date: today,
      appointment_time: '10:30',
      reason: '',
      follow_up_days: '',
      notes: '',
      send_email: true,
      source: 'manual',
    });
    setPhotoBase64('');
    setPhotoPreview('');
    setTab('overview');
    loadData();
  }

  async function quickStatus(a: Appointment, status: AppointmentStatus) {
    const supabase = createClient();
    const { error } = await supabase.from('appointments').update({ status }).eq('id', a.id);
    if (error) return notify(error.message, true);

    await supabase.from('activity_logs').insert({
      clinic_id: a.clinic_id,
      action: 'STATUS_UPDATE',
      appointment_id: a.id,
      details: `${a.patient_name} -> ${status}`,
    });
    if (a.email) {
      await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'status', appointmentId: a.id, label: status }),
      });
    }
    notify(`Status updated: ${status}`);
    loadData();
  }

  async function markVisited(a: Appointment) {
    const supabase = createClient();
    const { error } = await supabase
      .from('appointments')
      .update({ patient_visited_followup: true })
      .eq('id', a.id);
    if (error) return notify(error.message, true);
    notify(`${a.patient_name} marked as Visited!`);
    loadData();
  }

  async function triggerEmail(type: 'followup' | 'review' | 'digest', appointmentId?: string) {
    const res = await fetch('/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, appointmentId, clinicId: clinic?.id }),
    });
    const json = await res.json();
    notify(json.message || json.error || 'Done', !res.ok);
    if (res.ok) loadData();
  }

  function openEdit(a: Appointment, forcedStatus?: AppointmentStatus) {
    setEditing(a);
    setEditDraft({
      status: forcedStatus || a.status,
      appointment_date: a.appointment_date,
      appointment_time: a.appointment_time || '10:30',
      follow_up_days: a.follow_up_days ? String(a.follow_up_days) : '',
      notes: a.notes || '',
    });
  }

  async function saveEdit() {
    if (!editing) return;
    const supabase = createClient();
    const days = parseInt(editDraft.follow_up_days, 10) || 0;
    const due = days > 0 ? addDaysToDate(editDraft.appointment_date, days) : null;

    const { error } = await supabase
      .from('appointments')
      .update({
        status: editDraft.status,
        appointment_date: editDraft.appointment_date,
        appointment_time: editDraft.appointment_time,
        follow_up_days: days > 0 ? days : null,
        follow_up_due_date: due,
        notes: editDraft.notes,
      })
      .eq('id', editing.id);

    if (error) return notify(error.message, true);
    setEditing(null);
    notify('Appointment updated!');
    loadData();
  }

  async function deleteAppt(a: Appointment) {
    if (!confirm(`Delete appointment for ${a.patient_name}?`)) return;
    const supabase = createClient();
    const { error } = await supabase.from('appointments').delete().eq('id', a.id);
    if (error) return notify(error.message, true);
    notify('Appointment deleted.');
    loadData();
  }

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    if (!clinic) return;
    const supabase = createClient();
    const { error } = await supabase.from('clinics').update(settingsForm).eq('id', clinic.id);
    if (error) return notify(error.message, true);
    notify('Clinic settings saved!');
    loadData();
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  }

  const todayAppointments = appointments
    .filter((a) => a.appointment_date === today)
    .sort((a, b) => a.appointment_time.localeCompare(b.appointment_time));

  const followUpsDue = appointments
    .filter(
      (a) =>
        a.follow_up_due_date &&
        a.follow_up_due_date <= today &&
        !a.patient_visited_followup &&
        a.status !== 'Cancelled'
    )
    .sort((a, b) => (a.follow_up_due_date || '').localeCompare(b.follow_up_due_date || ''));

  const upcoming = appointments
    .filter((a) => a.appointment_date > today && a.status !== 'Cancelled' && a.status !== 'Completed')
    .sort((a, b) => `${a.appointment_date} ${a.appointment_time}`.localeCompare(`${b.appointment_date} ${b.appointment_time}`));

  const filteredAll = appointments.filter((a) => {
    if (statusFilter && a.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${a.patient_name} ${a.phone} ${a.email} ${a.reason}`.toLowerCase().includes(q);
  });

  const publicBookingUrl =
    typeof window !== 'undefined' && clinic ? `${window.location.origin}/book/${clinic.slug}` : '';

  function renderCard(a: Appointment, mode: 'today' | 'followup' | 'upcoming') {
    const clinicName = clinic?.name || 'Clinic';
    const followMsg = `Namaste ${a.patient_name}, aapki consultation ${a.appointment_date} ko ${clinicName} me hui thi aur doctor ne ${a.follow_up_days || 'follow-up'} days ka follow-up bataya tha. Aap abhi tak visit nahi kar paye hain. Appointment book karne ke liye reply karein.`;
    const apptMsg = `Namaste ${a.patient_name}, ${clinicName} se reminder: Aapka appointment ${a.appointment_date} ko ${a.appointment_time} baje hai. Confirm ya reschedule karne ke liye reply karein.`;
    const reviewMsg = `Namaste ${a.patient_name}, ${clinicName} visit karne ke liye thank you! Please Google par review dein: ${clinic?.gmb_review_link || ''}`;

    const waHref = buildWhatsAppLink(a.phone, mode === 'followup' ? followMsg : apptMsg);
    const revWaHref = clinic?.gmb_review_link ? buildWhatsAppLink(a.phone, reviewMsg) : '';

    return (
      <div
        key={a.id}
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
      >
        <div className="min-w-[240px] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900">{a.patient_name}</span>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeClass[a.status]}`}>
              {a.status}
            </span>
          </div>
          <div className="mt-1 text-xs leading-relaxed text-slate-600">
            {a.phone || '-'} {a.email ? `• ${a.email}` : ''}
            <br />
            <b>{a.appointment_date}</b> {a.appointment_time} {a.reason ? `• ${a.reason}` : ''}
            {a.follow_up_due_date && (
              <>
                <br />
                Follow-up Due: <b>{a.follow_up_due_date}</b> (Email: {a.follow_up_sent ? 'Sent' : 'Pending'}, Visited:{' '}
                {a.patient_visited_followup ? 'YES' : 'NO'})
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {mode === 'followup' ? (
            <>
              <button onClick={() => markVisited(a)} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white">
                Mark Visited
              </button>
              {a.email && (
                <button onClick={() => triggerEmail('followup', a.id)} className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white">
                  Send Email
                </button>
              )}
              {waHref && (
                <a href={waHref} target="_blank" rel="noreferrer" className="rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-semibold text-white">
                  WhatsApp
                </a>
              )}
              <button onClick={() => openEdit(a, 'Rescheduled')} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold">
                Book Again
              </button>
            </>
          ) : (
            <>
              {a.status !== 'Confirmed' && a.status !== 'Completed' && (
                <button onClick={() => quickStatus(a, 'Confirmed')} className="rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white">
                  Confirm
                </button>
              )}
              <button onClick={() => openEdit(a, 'Rescheduled')} className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white">
                Reschedule
              </button>
              <button onClick={() => openEdit(a, 'Postponed')} className="rounded-lg bg-violet-600 px-2.5 py-1.5 text-xs font-semibold text-white">
                Postpone
              </button>
              {a.status !== 'Cancelled' && (
                <button onClick={() => quickStatus(a, 'Cancelled')} className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white">
                  Cancel
                </button>
              )}
              {a.status !== 'Completed' ? (
                <button onClick={() => quickStatus(a, 'Completed')} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white">
                  Done
                </button>
              ) : (
                clinic?.gmb_review_link &&
                !a.review_sent && (
                  <>
                    {a.email && (
                      <button onClick={() => triggerEmail('review', a.id)} className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-white">
                        GMB Review
                      </button>
                    )}
                    {revWaHref && (
                      <a href={revWaHref} target="_blank" rel="noreferrer" className="rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-semibold text-white">
                        Review WA
                      </a>
                    )}
                  </>
                )
              )}
              {waHref && (
                <a href={waHref} target="_blank" rel="noreferrer" className="rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-semibold text-white">
                  WhatsApp
                </a>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-20 bg-teal-700 text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3.5">
          <div>
            <h1 className="text-lg font-bold">{clinic?.name || 'Clinic Dashboard'}</h1>
            <p className="text-xs text-teal-100">
              {clinic?.doctor_name || 'Doctor'} • Today: {today}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={loadData} className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <button onClick={logout} className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 space-y-5">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['overview', 'Today & Follow-Ups'],
              ['add', '+ Add / Photo Scan'],
              ['all', 'All Patients'],
              ['settings', 'Settings & GMB Link'],
            ] as Array<[TabKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-xl px-4 py-2 text-xs font-bold border ${
                tab === key
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading clinic data...
          </div>
        ) : (
          <>
            {tab === 'overview' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="text-2xl font-extrabold text-teal-700">{todayAppointments.length}</div>
                    <div className="text-xs text-slate-500">Aaj ke Appointments</div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="text-2xl font-extrabold text-amber-600">{followUpsDue.length}</div>
                    <div className="text-xs text-slate-500">Follow-Ups Due / Overdue</div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="text-2xl font-extrabold text-teal-700">
                      {appointments.filter((a) => a.status === 'Confirmed').length}
                    </div>
                    <div className="text-xs text-slate-500">Confirmed</div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="text-2xl font-extrabold text-emerald-700">
                      {appointments.filter((a) => a.status === 'Completed').length}
                    </div>
                    <div className="text-xs text-slate-500">Completed</div>
                  </div>
                </div>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <h2 className="text-base font-bold text-slate-900">Aaj Ke Appointments ({today})</h2>
                  {todayAppointments.length === 0 ? (
                    <p className="text-sm text-slate-500">Aaj koi appointment nahi hai.</p>
                  ) : (
                    todayAppointments.map((a) => renderCard(a, 'today'))
                  )}
                </section>

                <section className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 space-y-3">
                  <h2 className="text-base font-bold text-amber-900">Follow-Ups Due / Overdue (Abhi tak visit nahi kiye)</h2>
                  {followUpsDue.length === 0 ? (
                    <p className="text-sm text-slate-500">Koi overdue follow-up nahi hai!</p>
                  ) : (
                    followUpsDue.map((a) => renderCard(a, 'followup'))
                  )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <h2 className="text-base font-bold text-slate-900">Upcoming Appointments</h2>
                  {upcoming.length === 0 ? (
                    <p className="text-sm text-slate-500">Koi upcoming appointment nahi hai.</p>
                  ) : (
                    upcoming.slice(0, 12).map((a) => renderCard(a, 'upcoming'))
                  )}
                </section>
              </div>
            )}

            {tab === 'add' && (
              <div className="space-y-5">
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
                    <Camera className="h-4 w-4 text-teal-700" /> Photo Upload Se Auto-Fill (AI OCR)
                  </h2>
                  <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center">
                    <p className="mb-3 text-xs text-slate-600">
                      Register, appointment slip ya prescription ki photo upload karein — AI form auto-fill kar dega.
                    </p>
                    <input type="file" accept="image/*" onChange={handlePhotoSelect} className="text-xs" />
                    {photoPreview && (
                      <div className="mt-3">
                        <img src={photoPreview} alt="Upload preview" className="mx-auto max-h-56 rounded-lg border" />
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={!photoBase64 || scanning}
                      onClick={runPhotoScan}
                      className="mt-3 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                    >
                      {scanning ? 'Scanning photo...' : 'AI Se Photo Read Karein'}
                    </button>
                  </div>
                </section>

                <form onSubmit={saveNewAppointment} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                  <h2 className="text-base font-bold text-slate-900">New Appointment / Manual Entry</h2>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Patient Name *</label>
                      <input
                        required
                        value={form.patient_name}
                        onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                        placeholder="Rahul Verma"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Phone (WhatsApp)</label>
                      <input
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="9876543210"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Email (Auto reminders)</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="patient@gmail.com"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Appointment Date *</label>
                      <input
                        type="date"
                        required
                        value={form.appointment_date}
                        onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Time</label>
                      <input
                        type="time"
                        value={form.appointment_time}
                        onChange={(e) => setForm({ ...form, appointment_time: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Follow-Up After (Days)</label>
                      <input
                        type="number"
                        min={0}
                        value={form.follow_up_days}
                        onChange={(e) => setForm({ ...form, follow_up_days: e.target.value })}
                        placeholder="e.g., 15"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <div className="mt-1.5 flex gap-1.5">
                        {['0', '7', '15', '30'].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setForm({ ...form, follow_up_days: d === '0' ? '' : d })}
                            className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold hover:bg-slate-300"
                          >
                            {d === '0' ? 'None' : `${d}d`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Reason</label>
                    <input
                      value={form.reason}
                      onChange={(e) => setForm({ ...form, reason: e.target.value })}
                      placeholder="Dental checkup / Skin consultation"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Notes</label>
                    <textarea
                      rows={2}
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.send_email}
                      onChange={(e) => setForm({ ...form, send_email: e.target.checked })}
                    />
                    Patient ko confirmation email bhi bhejein (agar email diya hai)
                  </label>
                  <button
                    type="submit"
                    className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
                  >
                    Save Appointment
                  </button>
                </form>
              </div>
            )}

            {tab === 'all' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">All Patients ({filteredAll.length})</h2>
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search name / phone / email"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    >
                      <option value="">All Status</option>
                      {['Scheduled', 'Confirmed', 'Rescheduled', 'Postponed', 'Completed', 'Cancelled'].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b bg-slate-50 text-slate-600">
                        <th className="p-2.5">Patient</th>
                        <th className="p-2.5">Date &amp; Time</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5">Follow-Up</th>
                        <th className="p-2.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAll.map((a) => (
                        <tr key={a.id} className="border-b border-slate-100">
                          <td className="p-2.5">
                            <div className="font-bold text-slate-900">{a.patient_name}</div>
                            <div className="text-slate-500">{a.phone || '-'}</div>
                            <div className="text-slate-500">{a.email || ''}</div>
                          </td>
                          <td className="p-2.5">
                            {a.appointment_date}
                            <div className="text-slate-500">{a.appointment_time}</div>
                          </td>
                          <td className="p-2.5">
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeClass[a.status]}`}>
                              {a.status}
                            </span>
                          </td>
                          <td className="p-2.5">
                            {a.follow_up_due_date ? (
                              <>
                                <div>{a.follow_up_due_date}</div>
                                <div className="text-slate-500">
                                  Sent: {a.follow_up_sent ? 'YES' : 'NO'} | Visited: {a.patient_visited_followup ? 'YES' : 'NO'}
                                </div>
                              </>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="p-2.5 space-x-1.5 whitespace-nowrap">
                            <button onClick={() => openEdit(a)} className="rounded bg-blue-600 px-2 py-1 font-semibold text-white">
                              Edit
                            </button>
                            <button onClick={() => deleteAppt(a)} className="rounded bg-red-600 px-2 py-1 font-semibold text-white">
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'settings' && (
              <div className="space-y-5">
                {publicBookingUrl && (
                  <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-teal-900">Your GMB Public Booking Link</div>
                      <div className="text-sm font-medium text-teal-800 break-all">{publicBookingUrl}</div>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(publicBookingUrl);
                        notify('Booking link copied! GMB profile pe lagayein.');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy Link
                    </button>
                  </div>
                )}

                <form onSubmit={saveSettings} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                  <h2 className="text-base font-bold text-slate-900">Clinic Settings</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Clinic Name</label>
                      <input
                        value={settingsForm.name}
                        onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Doctor Name</label>
                      <input
                        value={settingsForm.doctor_name}
                        onChange={(e) => setSettingsForm({ ...settingsForm, doctor_name: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Doctor Email</label>
                      <input
                        type="email"
                        value={settingsForm.doctor_email}
                        onChange={(e) => setSettingsForm({ ...settingsForm, doctor_email: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Assistant Email (CC)</label>
                      <input
                        type="email"
                        value={settingsForm.assistant_email}
                        onChange={(e) => setSettingsForm({ ...settingsForm, assistant_email: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Clinic Phone</label>
                      <input
                        value={settingsForm.phone}
                        onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">GMB Google Review Link</label>
                      <input
                        value={settingsForm.gmb_review_link}
                        onChange={(e) => setSettingsForm({ ...settingsForm, gmb_review_link: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Address</label>
                    <input
                      value={settingsForm.address}
                      onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800">
                      Save Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerEmail('digest')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                    >
                      <Send className="h-4 w-4" /> Send Test Doctor Digest Now
                    </button>
                  </div>
                </form>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="mb-3 text-base font-bold text-slate-900">Recent Activity Log</h2>
                  {logs.length === 0 ? (
                    <p className="text-xs text-slate-500">No activity yet.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {logs.map((l) => (
                        <div key={l.id} className="border-b border-slate-100 pb-1.5 text-slate-600">
                          <b className="text-slate-900">{l.action}</b> • {new Date(l.created_at).toLocaleString()} — {l.details}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl space-y-3">
            <h3 className="text-base font-bold text-slate-900">Update: {editing.patient_name}</h3>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Status</label>
              <select
                value={editDraft.status}
                onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value as AppointmentStatus })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {['Scheduled', 'Confirmed', 'Rescheduled', 'Postponed', 'Completed', 'Cancelled'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Date</label>
                <input
                  type="date"
                  value={editDraft.appointment_date}
                  onChange={(e) => setEditDraft({ ...editDraft, appointment_date: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Time</label>
                <input
                  type="time"
                  value={editDraft.appointment_time}
                  onChange={(e) => setEditDraft({ ...editDraft, appointment_time: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Follow-Up Days</label>
              <input
                type="number"
                min={0}
                value={editDraft.follow_up_days}
                onChange={(e) => setEditDraft({ ...editDraft, follow_up_days: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Notes</label>
              <textarea
                rows={2}
                value={editDraft.notes}
                onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEditing(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button onClick={saveEdit} className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white">
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg ${
            toast.err ? 'bg-red-600' : 'bg-slate-900'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
