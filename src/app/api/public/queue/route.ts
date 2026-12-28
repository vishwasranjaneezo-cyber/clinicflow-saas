import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { formatTokenNumber, getTodayIST } from '@/lib/utils';

function maskPatientDisplayName(fullName: string): string {
  const parts = (fullName || 'Patient').trim().split(/\s+/);
  if (parts.length <= 1) return parts[0];
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`queue:${ip}`, 60, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug');
  if (!slug) return NextResponse.json({ error: 'Missing clinic slug' }, { status: 400 });

  try {
    const admin = createAdminSupabase();
    const { data: clinic } = await admin
      .from('clinics')
      .select('id, name, slug, doctor_name, emergency_phone, brand_color, organization_type, open_time, close_time')
      .eq('slug', slug)
      .eq('active', true)
      .single();

    if (!clinic) return NextResponse.json({ error: 'Facility not found' }, { status: 404 });

    const today = getTodayIST();
    const { data: appts } = await admin
      .from('appointments')
      .select('*')
      .eq('clinic_id', clinic.id)
      .eq('appointment_date', today)
      .neq('status', 'Cancelled')
      .order('appointment_time', { ascending: true });

    const rows = (appts || []).map((a, idx) => ({
      id: a.id,
      token_number: a.token_number || formatTokenNumber(idx + 1),
      patient_display: maskPatientDisplayName(a.patient_name),
      appointment_time: a.appointment_time,
      status: a.status,
      department_name: a.department_name || '',
      doctor_name: a.doctor_name || clinic.doctor_name,
      visit_mode: a.visit_mode || 'in_clinic',
      priority: a.priority || 'normal',
    }));

    const confirmed = rows.filter((r) => r.status === 'Confirmed');
    const waiting = rows.filter((r) => ['Scheduled', 'Rescheduled', 'Postponed'].includes(r.status));
    const completed = rows.filter((r) => r.status === 'Completed');

    // Now serving = first Confirmed patient (or first Waiting if none confirmed)
    const nowServing = confirmed[0] || waiting[0] || null;
    const upNext = [...confirmed.slice(nowServing === confirmed[0] ? 1 : 0), ...waiting]
      .filter((r) => r.id !== nowServing?.id)
      .slice(0, 8);

    return NextResponse.json({
      clinic: {
        name: clinic.name,
        slug: clinic.slug,
        doctor_name: clinic.doctor_name,
        emergency_phone: clinic.emergency_phone || '',
        brand_color: clinic.brand_color || 'teal',
        open_time: clinic.open_time || '09:00',
        close_time: clinic.close_time || '20:00',
      },
      today,
      stats: {
        total: rows.length,
        waiting: confirmed.length + waiting.length,
        completed: completed.length,
      },
      nowServing,
      upNext,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
