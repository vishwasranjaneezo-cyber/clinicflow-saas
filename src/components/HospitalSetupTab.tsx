'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Building2, Clock, IndianRupee, Plus, Trash2, UserRound, Video } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Clinic, Department, Doctor } from '@/lib/types';
import { formatTime12h } from '@/lib/utils';

interface Props {
  clinic: Clinic;
  onNotify: (msg: string, err?: boolean) => void;
}

export default function HospitalSetupTab({ clinic, onNotify }: Props) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [migrationMissing, setMigrationMissing] = useState(false);

  const [deptForm, setDeptForm] = useState({
    name: '',
    head_doctor: '',
    floor_wing: '',
    description: '',
  });
  const [savingDept, setSavingDept] = useState(false);

  const [docForm, setDocForm] = useState({
    name: '',
    department_id: '',
    qualification: '',
    specialty: '',
    experience_years: '5',
    consultation_fee: String(clinic.consultation_fee || 500),
    available_days: 'Mon, Tue, Wed, Thu, Fri, Sat',
    open_time: clinic.open_time || '09:30',
    close_time: clinic.close_time || '18:00',
    slot_duration: String(clinic.slot_duration || 20),
    allow_online: true,
  });
  const [savingDoc, setSavingDoc] = useState(false);

  const loadHospitalData = useCallback(async () => {
    setLoading(true);
    setMigrationMissing(false);
    try {
      const supabase = createClient();
      const [deptRes, docRes] = await Promise.all([
        supabase
          .from('departments')
          .select('*')
          .eq('clinic_id', clinic.id)
          .order('name', { ascending: true }),
        supabase
          .from('doctors')
          .select('*')
          .eq('clinic_id', clinic.id)
          .order('name', { ascending: true }),
      ]);

      if (deptRes.error?.message.includes('does not exist') || docRes.error?.message.includes('does not exist')) {
        setMigrationMissing(true);
        return;
      }

      setDepartments(deptRes.data || []);
      setDoctors(docRes.data || []);
    } finally {
      setLoading(false);
    }
  }, [clinic.id]);

  useEffect(() => {
    loadHospitalData();
  }, [loadHospitalData]);

  async function addDepartment(e: FormEvent) {
    e.preventDefault();
    if (!deptForm.name.trim()) return;
    setSavingDept(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('departments').insert({
        clinic_id: clinic.id,
        name: deptForm.name.trim(),
        head_doctor: deptForm.head_doctor.trim(),
        floor_wing: deptForm.floor_wing.trim(),
        description: deptForm.description.trim(),
        active: true,
      });
      if (error) {
        onNotify(error.message, true);
        return;
      }
      setDeptForm({ name: '', head_doctor: '', floor_wing: '', description: '' });
      onNotify('Department added!');
      loadHospitalData();
    } finally {
      setSavingDept(false);
    }
  }

  async function deleteDepartment(id: string) {
    if (!confirm('Is department ko delete karein?')) return;
    const supabase = createClient();
    const { error } = await supabase.from('departments').delete().eq('id', id);
    if (error) return onNotify(error.message, true);
    onNotify('Department deleted.');
    loadHospitalData();
  }

  async function addDoctor(e: FormEvent) {
    e.preventDefault();
    if (!docForm.name.trim()) return;
    setSavingDoc(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('doctors').insert({
        clinic_id: clinic.id,
        department_id: docForm.department_id || null,
        name: docForm.name.trim(),
        qualification: docForm.qualification.trim(),
        specialty: docForm.specialty.trim(),
        experience_years: parseInt(docForm.experience_years, 10) || 0,
        consultation_fee: parseInt(docForm.consultation_fee, 10) || 500,
        available_days: docForm.available_days.trim() || 'Mon, Tue, Wed, Thu, Fri, Sat',
        open_time: docForm.open_time || '09:30',
        close_time: docForm.close_time || '18:00',
        slot_duration: parseInt(docForm.slot_duration, 10) || 20,
        allow_online: docForm.allow_online,
        active: true,
      });
      if (error) {
        onNotify(error.message, true);
        return;
      }
      setDocForm({
        ...docForm,
        name: '',
        qualification: '',
        specialty: '',
      });
      onNotify('Doctor profile added!');
      loadHospitalData();
    } finally {
      setSavingDoc(false);
    }
  }

  async function deleteDoctor(id: string) {
    if (!confirm('Is doctor profile ko delete karein?')) return;
    const supabase = createClient();
    const { error } = await supabase.from('doctors').delete().eq('id', id);
    if (error) return onNotify(error.message, true);
    onNotify('Doctor removed.');
    loadHospitalData();
  }

  if (migrationMissing) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900 space-y-2">
        <div className="font-extrabold text-base">Supabase v4 Upgrade Required</div>
        <p className="text-xs leading-relaxed">
          Multi-Department &amp; Multi-Doctor Hospital features enable karne ke liye Supabase SQL Editor me ek baar{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-bold">
            supabase/upgrade_v4.sql
          </code>{' '}
          run karein, phir page refresh karein.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white shadow-sm">
          <div className="text-xs font-bold uppercase tracking-wide text-indigo-100">
            Active Departments
          </div>
          <div className="mt-1 text-3xl font-extrabold">{departments.length}</div>
          <div className="mt-1 text-[11px] text-indigo-100">Cardiology, Pediatrics, Dental, etc.</div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-600 p-5 text-white shadow-sm">
          <div className="text-xs font-bold uppercase tracking-wide text-teal-100">
            Doctors on Roster
          </div>
          <div className="mt-1 text-3xl font-extrabold">{doctors.length}</div>
          <div className="mt-1 text-[11px] text-teal-100">Individual fees &amp; time slots</div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-5 text-white shadow-sm">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-300">
            Patient Booking View
          </div>
          <div className="mt-1 text-lg font-extrabold truncate">/book/{clinic.slug}</div>
          <div className="mt-1 text-[11px] text-emerald-300">Auto-updates in real time</div>
        </div>
      </div>

      {/* Departments Manager */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Hospital Departments / Wings
            </h2>
            <p className="text-xs text-slate-500">
              Add departments so patients can filter doctors easily on your booking page.
            </p>
          </div>
        </div>

        <form onSubmit={addDepartment} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Department Name *</label>
            <input
              required
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              placeholder="e.g. Cardiology"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Floor / Wing</label>
            <input
              value={deptForm.floor_wing}
              onChange={(e) => setDeptForm({ ...deptForm, floor_wing: e.target.value })}
              placeholder="e.g. 2nd Floor, Block A"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Head Doctor</label>
            <input
              value={deptForm.head_doctor}
              onChange={(e) => setDeptForm({ ...deptForm, head_doctor: e.target.value })}
              placeholder="Dr. Sharma"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-600"
            />
          </div>
          <button
            type="submit"
            disabled={savingDept}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-800 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" /> {savingDept ? 'Adding...' : 'Add Department'}
          </button>
        </form>

        {loading ? (
          <p className="text-xs text-slate-400">Loading departments...</p>
        ) : departments.length === 0 ? (
          <p className="text-xs text-slate-400">
            Abhi koi department add nahi hua hai. Upar form se add karein (single clinic ke liye optional hai).
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => (
              <div
                key={d.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 text-xs"
              >
                <div>
                  <div className="font-extrabold text-slate-900">{d.name}</div>
                  {d.floor_wing && <div className="text-indigo-700 font-semibold">{d.floor_wing}</div>}
                  {d.head_doctor && <div className="text-slate-500">Head: {d.head_doctor}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => deleteDepartment(d.id)}
                  className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                  title="Delete department"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Doctors Roster Manager */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <UserRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Doctors Roster &amp; Schedules</h2>
            <p className="text-xs text-slate-500">
              Har doctor ke alag fee, qualification, available days aur slot timings set karein.
            </p>
          </div>
        </div>

        <form onSubmit={addDoctor} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Doctor Name *</label>
            <input
              required
              value={docForm.name}
              onChange={(e) => setDocForm({ ...docForm, name: e.target.value })}
              placeholder="Dr. Rajesh Mehta"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Department</label>
            <select
              value={docForm.department_id}
              onChange={(e) => setDocForm({ ...docForm, department_id: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              <option value="">General / None</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Qualification</label>
            <input
              value={docForm.qualification}
              onChange={(e) => setDocForm({ ...docForm, qualification: e.target.value })}
              placeholder="MBBS, MD"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Specialty</label>
            <input
              value={docForm.specialty}
              onChange={(e) => setDocForm({ ...docForm, specialty: e.target.value })}
              placeholder="Cardiologist"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Fee (₹)</label>
            <input
              type="number"
              min={0}
              value={docForm.consultation_fee}
              onChange={(e) => setDocForm({ ...docForm, consultation_fee: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Experience (Years)</label>
            <input
              type="number"
              min={0}
              value={docForm.experience_years}
              onChange={(e) => setDocForm({ ...docForm, experience_years: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Open Time</label>
            <input
              type="time"
              value={docForm.open_time}
              onChange={(e) => setDocForm({ ...docForm, open_time: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Close Time</label>
            <input
              type="time"
              value={docForm.close_time}
              onChange={(e) => setDocForm({ ...docForm, close_time: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-slate-700">Available Days</label>
            <input
              value={docForm.available_days}
              onChange={(e) => setDocForm({ ...docForm, available_days: e.target.value })}
              placeholder="Mon, Tue, Wed, Thu, Fri, Sat"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Slot Duration (min)</label>
            <select
              value={docForm.slot_duration}
              onChange={(e) => setDocForm({ ...docForm, slot_duration: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              <option value="15">15 min</option>
              <option value="20">20 min</option>
              <option value="30">30 min</option>
              <option value="45">45 min</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={savingDoc}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" /> {savingDoc ? 'Saving...' : 'Add Doctor'}
          </button>
        </form>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={docForm.allow_online}
            onChange={(e) => setDocForm({ ...docForm, allow_online: e.target.checked })}
            className="h-4 w-4 accent-indigo-600"
          />
          Allow Online / Video Consultation for this doctor
        </label>

        {doctors.length === 0 ? (
          <p className="text-xs text-slate-400">
            Abhi koi separate doctor profile nahi hai (default clinic doctor use hoga).
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-2">
            {doctors.map((doc) => {
              const deptName = departments.find((d) => d.id === doc.department_id)?.name;
              return (
                <div
                  key={doc.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">{doc.name}</div>
                      <div className="text-slate-500">
                        {doc.qualification || doc.specialty || 'Specialist'}
                        {doc.experience_years ? ` • ${doc.experience_years} yrs` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteDoctor(doc.id)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      title="Delete doctor"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {deptName && (
                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">
                        {deptName}
                      </span>
                    )}
                    <span className="inline-flex items-center rounded-lg bg-emerald-50 px-2 py-0.5 font-bold text-emerald-800">
                      <IndianRupee className="h-3 w-3" />
                      {doc.consultation_fee}
                    </span>
                    {doc.allow_online && (
                      <span className="inline-flex items-center gap-0.5 rounded-lg bg-violet-50 px-2 py-0.5 font-bold text-violet-700">
                        <Video className="h-3 w-3" /> Video
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-600">
                    <Clock className="h-3 w-3 text-teal-600" />
                    {formatTime12h(doc.open_time || '09:30')} – {formatTime12h(doc.close_time || '18:00')} ({doc.slot_duration}m)
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
