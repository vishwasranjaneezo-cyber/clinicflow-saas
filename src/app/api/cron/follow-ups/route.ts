import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildFollowUpEmailHtml, sendEmail } from '@/lib/email';
import { escapeHtml, getTodayIST } from '@/lib/utils';

function isAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = req.headers.get('authorization');
  return auth === `Bearer ${secret}`;
}

async function runFollowUps() {
  const admin = createAdminSupabase();
  const today = getTodayIST();
  const { data: clinics, error } = await admin.from('clinics').select('*').eq('active', true);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let totalSent = 0;
  let totalNoEmail = 0;

  for (const clinic of clinics || []) {
    const { data: due } = await admin
      .from('appointments')
      .select('*')
      .eq('clinic_id', clinic.id)
      .lte('follow_up_due_date', today)
      .eq('follow_up_sent', false)
      .eq('patient_visited_followup', false)
      .neq('status', 'Cancelled');

    if (!due || due.length === 0) continue;

    const sentTo: string[] = [];
    const missed: string[] = [];

    for (const appt of due) {
      if (appt.email) {
        const res = await sendEmail({
          to: appt.email,
          subject: `[${clinic.name}] Follow-Up Reminder — ${appt.patient_name}`,
          html: buildFollowUpEmailHtml(clinic, appt),
        });
        if (res.ok) {
          await admin.from('appointments').update({ follow_up_sent: true }).eq('id', appt.id);
          await admin.from('activity_logs').insert({
            clinic_id: clinic.id,
            action: 'CRON_FOLLOWUP',
            appointment_id: appt.id,
            details: `Auto follow-up sent to ${appt.email}`,
          });
          sentTo.push(`${appt.patient_name} (${appt.email})`);
          totalSent++;
        }
      } else {
        missed.push(`${appt.patient_name} (${appt.phone || 'No Phone'})`);
        totalNoEmail++;
      }
    }

    if ((sentTo.length > 0 || missed.length > 0) && clinic.doctor_email) {
      await sendEmail({
        to: clinic.doctor_email,
        cc: clinic.assistant_email || undefined,
        subject: `[${clinic.name}] Auto Follow-Up Report (${sentTo.length + missed.length} Patients)`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;padding:16px;">
            <h3 style="color:#0f766e;">Auto Follow-Up Summary (${escapeHtml(today)})</h3>
            ${sentTo.length ? `<p><b>Auto Email Sent (${sentTo.length}):</b><br>${sentTo.map(escapeHtml).join('<br>')}</p>` : ''}
            ${missed.length ? `<p><b>No Email — WhatsApp / Call Karein (${missed.length}):</b><br>${missed.map(escapeHtml).join('<br>')}</p>` : ''}
          </div>
        `,
      });
    }
  }

  return NextResponse.json({ ok: true, today, totalSent, totalNoEmail });
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return runFollowUps();
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return runFollowUps();
}
