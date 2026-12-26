import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildDoctorDigestHtml, sendEmail } from '@/lib/email';
import { getTodayIST } from '@/lib/utils';

function isAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = req.headers.get('authorization');
  return auth === `Bearer ${secret}`;
}

async function runDigest() {
  const admin = createAdminSupabase();
  const today = getTodayIST();
  const { data: clinics, error } = await admin.from('clinics').select('*').eq('active', true);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results: Array<{ clinic: string; ok: boolean; error?: string }> = [];

  for (const clinic of clinics || []) {
    const { data: appts } = await admin
      .from('appointments')
      .select('*')
      .eq('clinic_id', clinic.id)
      .neq('status', 'Cancelled');

    const todayList = (appts || [])
      .filter((a) => a.appointment_date === today)
      .sort((a, b) => a.appointment_time.localeCompare(b.appointment_time));

    const followUpsDue = (appts || []).filter(
      (a) => a.follow_up_due_date && a.follow_up_due_date <= today && !a.patient_visited_followup
    );

    const res = await sendEmail({
      to: clinic.doctor_email,
      cc: clinic.assistant_email || undefined,
      subject: `[${clinic.name}] Aaj ke ${todayList.length} Appointments (${today})`,
      html: buildDoctorDigestHtml(clinic, today, todayList, followUpsDue),
    });

    await admin.from('activity_logs').insert({
      clinic_id: clinic.id,
      action: 'CRON_DIGEST',
      details: `Digest sent (${todayList.length} today, ${followUpsDue.length} follow-ups)`,
    });

    results.push({ clinic: clinic.name, ok: res.ok, error: res.error });
  }

  return NextResponse.json({ ok: true, today, processed: results.length, results });
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return runDigest();
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return runDigest();
}
