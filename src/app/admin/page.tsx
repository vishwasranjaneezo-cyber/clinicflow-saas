'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, ExternalLink, LogOut, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Clinic } from '@/lib/types';

interface AdminClinic extends Clinic {
  total_appointments: number;
  completed_appointments: number;
}

const emptyForm = {
  name: '',
  slug: '',
  doctor_name: '',
  doctor_email: '',
  doctor_password: '',
  assistant_email: '',
  assistant_password: '',
  phone: '',
  address: '',
  gmb_review_link: '',
  digest_hour: '8',
};

export default function AdminPage() {
  const router = useRouter();
  const [clinics, setClinics] = useState<AdminClinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);

  function notify(msg: string, err = false) {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 4000);
  }

  const loadClinics = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/admin/clinics');
    if (res.status === 401) {
      router.push('/login');
      return;
    }
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || 'Failed to load clinics', true);
      setLoading(false);
      return;
    }
    setClinics(json.clinics || []);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadClinics();
  }, [loadClinics]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch('/api/admin/clinics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      notify(json.error || 'Could not create clinic', true);
      return;
    }
    const extras = [...(json.createdUsers || []), ...(json.warnings || [])].join(' | ');
    notify(`Clinic added! ${extras}`);
    setForm(emptyForm);
    setShowCreate(false);
    loadClinics();
  }

  async function toggleActive(c: AdminClinic) {
    const res = await fetch(`/api/admin/clinics/${c.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !c.active }),
    });
    if (res.ok) {
      notify(`${c.name} is now ${!c.active ? 'Active' : 'Paused'}`);
      loadClinics();
    }
  }

  async function deleteClinic(c: AdminClinic) {
    if (!confirm(`Delete "${c.name}" and all its appointments?`)) return;
    const res = await fetch(`/api/admin/clinics/${c.id}`, { method: 'DELETE' });
    if (res.ok) {
      notify(`${c.name} deleted.`);
      loadClinics();
    }
  }

  async function sendTestDigest(clinicId: string) {
    const res = await fetch('/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'digest', clinicId }),
    });
    const json = await res.json();
    notify(json.message || json.error || 'Done', !res.ok);
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="panel-bg-3d min-h-screen">
      <header className="hero-mesh sticky top-0 z-20 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">Super Admin Console</h1>
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200 ring-1 ring-emerald-300/30">
                3D Pro Panel
              </span>
            </div>
            <p className="text-xs text-slate-200">
              Manage all multi-specialty hospitals, polyclinics, and client clinics from one secure workspace
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/ClinicFlow_Pro_English_Brochure.pdf"
              download
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25 ring-1 ring-white/20"
            >
              Guide PDF
            </a>
            <button
              onClick={loadClinics}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25 ring-1 ring-white/20"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <button
              onClick={() => setShowCreate((v) => !v)}
              className="btn-3d inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-3.5 py-2 text-xs font-extrabold text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" /> Add Facility
            </button>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25 ring-1 ring-white/20"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="stat-3d rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-600 p-5 text-white">
            <div className="text-3xl font-extrabold">{clinics.length}</div>
            <div className="mt-0.5 text-xs font-semibold text-teal-100">Total Facilities</div>
          </div>
          <div className="stat-3d rounded-2xl bg-gradient-to-br from-emerald-600 to-green-600 p-5 text-white">
            <div className="text-3xl font-extrabold">
              {clinics.filter((c) => c.active).length}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-emerald-100">Active Online</div>
          </div>
          <div className="stat-3d rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white">
            <div className="text-3xl font-extrabold">
              {clinics.reduce((s, c) => s + c.total_appointments, 0)}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-indigo-100">Total Appointments</div>
          </div>
          <div className="stat-3d rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-600 p-5 text-white">
            <div className="text-3xl font-extrabold">
              {clinics.reduce((s, c) => s + c.completed_appointments, 0)}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-blue-100">Completed Visits</div>
          </div>
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Add New Client Clinic (+ Auto Logins)</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="text-xs text-slate-500 hover:underline">
                Close
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Clinic Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Smile Dental Clinic"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Booking URL Slug (optional)</label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="smile-dental"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Doctor Name *</label>
                <input
                  required
                  value={form.doctor_name}
                  onChange={(e) => setForm({ ...form, doctor_name: e.target.value })}
                  placeholder="Dr. Mehta"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Doctor Email *</label>
                <input
                  type="email"
                  required
                  value={form.doctor_email}
                  onChange={(e) => setForm({ ...form, doctor_email: e.target.value })}
                  placeholder="doctor@gmail.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Doctor Password (creates login)</label>
                <input
                  type="text"
                  value={form.doctor_password}
                  onChange={(e) => setForm({ ...form, doctor_password: e.target.value })}
                  placeholder="Min 6 chars"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Clinic Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="9876543210"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Assistant Email (optional)</label>
                <input
                  type="email"
                  value={form.assistant_email}
                  onChange={(e) => setForm({ ...form, assistant_email: e.target.value })}
                  placeholder="reception@gmail.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Assistant Password (optional)</label>
                <input
                  type="text"
                  value={form.assistant_password}
                  onChange={(e) => setForm({ ...form, assistant_password: e.target.value })}
                  placeholder="Min 6 chars"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">GMB Google Review Link</label>
                <input
                  value={form.gmb_review_link}
                  onChange={(e) => setForm({ ...form, gmb_review_link: e.target.value })}
                  placeholder="https://g.page/r/..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Clinic Address</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Shop 12, Main Road..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create Clinic Account'}
            </button>
          </form>
        )}

        <div className="panel-3d-shell rounded-3xl p-6">
          <h2 className="mb-4 text-base font-extrabold text-slate-900">Registered Hospitals &amp; Clinics</h2>
          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Loading facilities...</p>
          ) : clinics.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No facilities added yet. Click &ldquo;Add Facility&rdquo; above to create your first client account.
            </p>
          ) : (
            <div className="space-y-3">
              {clinics.map((c) => {
                const bookUrl = `${origin}/book/${c.slug}`;
                const queueUrl = `${origin}/queue/${c.slug}`;
                return (
                  <div
                    key={c.id}
                    className="card-3d flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-slate-900">{c.name}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                            c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {c.active ? 'Active' : 'Paused'}
                        </span>
                        {c.organization_type && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 ring-1 ring-indigo-200">
                            {c.organization_type}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-slate-600">
                        {c.doctor_name} ({c.doctor_email}) {c.assistant_email ? `• Asst: ${c.assistant_email}` : ''}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        Appointments: <b>{c.total_appointments}</b> | Completed: <b>{c.completed_appointments}</b> | Booking:{' '}
                        <a href={bookUrl} target="_blank" rel="noreferrer" className="font-semibold text-teal-700 hover:underline">
                          /book/{c.slug}
                        </a>{' '}
                        | TV Queue:{' '}
                        <a href={queueUrl} target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 hover:underline">
                          /queue/{c.slug}
                        </a>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(bookUrl);
                          notify('Booking link copied to clipboard!');
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold hover:bg-slate-50"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Link
                      </button>
                      <a
                        href={queueUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                      >
                        TV Queue
                      </a>
                      <a
                        href={bookUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold hover:bg-slate-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open
                      </a>
                      <button
                        onClick={() => sendTestDigest(c.id)}
                        className="rounded-xl bg-blue-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        Test Digest
                      </button>
                      <button
                        onClick={() => toggleActive(c)}
                        className="rounded-xl bg-amber-500 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
                      >
                        {c.active ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        onClick={() => deleteClinic(c)}
                        className="inline-flex items-center rounded-xl bg-rose-600 p-1.5 text-white hover:bg-rose-700"
                        title="Delete facility"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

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
