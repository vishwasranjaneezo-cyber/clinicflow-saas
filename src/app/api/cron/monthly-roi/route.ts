import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildMonthlyRoiEmailHtml, sendEmail } from '@/lib/email';
import { getTodayIST } from '@/lib/utils';

function isAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return req.headers.get('authorization') === `Bearer ${secret}`;
}

function getPreviousMonth(): string {
  const [y, m] = getTodayIST().split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return d.toISOString().slice(0, 7);
}

async function runMonthlyRoi(req: Request) {
  const { searchParams } = new URL(req.url);
  const paramMonth = searchParams.get('month');
  const selectedMonth =
    paramMonth && /^\d{4}-\d{2}$/.test(paramMonth) ? paramMonth : getPreviousMonth();

  const [yr, mo] = selectedMonth.split('-').map(Number);
  const monthLabel = new Date(Date.UTC(yr, mo - 1, 1)).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const admin = createAdminSupabase();
  const { data: clinics, error } = await admin.from('clinics').select('*').eq('active', true);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sentCount = 0;
  for (const clinic of clinics || []) {
    const { data: all } = await admin
      .from('appointments')
      .select('*')
      .eq('clinic_id', clinic.id);

    const monthRows = (all || []).filter((a) =>
      (a.appointment_date || '').startsWith(selectedMonth)
    );
    const completedVisits = monthRows.filter((a) => a.status === 'Completed').length;
    const gmbBookings = monthRows.filter((a) =>
      ['public_booking', 'whatsapp_booking', 'email_booking'].includes(a.source)
    ).length;
    const ocrEntries = monthRows.filter((a) => a.source === 'ocr').length;
    const recoveredFollowUps = monthRows.filter((a) => a.patient_visited_followup).length;
    const reviewsSent = monthRows.filter((a) => a.review_sent).length;
    const fee = Number(clinic.consultation_fee || 500);
    const estimatedRevenue = (completedVisits + recoveredFollowUps) * fee;

    const res = await sendEmail({
      to: clinic.doctor_email,
      cc: clinic.assistant_email || undefined,
      subject: `[${clinic.name}] Monthly ROI Report — ${monthLabel} (₹${estimatedRevenue.toLocaleString('en-IN')})`,
      html: buildMonthlyRoiEmailHtml(clinic, {
        monthLabel,
        totalAppointments: monthRows.length,
        completedVisits,
        gmbBookings,
        ocrEntries,
        recoveredFollowUps,
        reviewsSent,
        consultationFee: fee,
        estimatedRevenue,
      }),
    });
    if (res.ok) sentCount++;
  }

  return NextResponse.json({ ok: true, month: selectedMonth, sentCount });
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return runMonthlyRoi(req);
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return runMonthlyRoi(req);
}
