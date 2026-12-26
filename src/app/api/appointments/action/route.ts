import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildStatusEmailHtml, sendEmail } from '@/lib/email';
import { addDaysToDate, escapeHtml } from '@/lib/utils';

function htmlResponse(title: string, msgHtml: string, color: string) {
  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>body{font-family:Arial,sans-serif;background:#f1f5f9;display:flex;align-items:center;justify-content:center;min-height:95vh;margin:0;padding:16px;}
  .card{background:#fff;padding:28px;border-radius:14px;max-width:440px;width:100%;box-shadow:0 8px 24px rgba(15,23,42,.08);text-align:center;border-top:5px solid ${color};}
  h2{color:${color};margin-top:0;}p{color:#334155;line-height:1.6;font-size:14px;}</style></head>
  <body><div class="card"><h2>${escapeHtml(title)}</h2><p>${msgHtml}</p></div></body></html>`;
  return new NextResponse(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  const token = searchParams.get('token');
  const action = searchParams.get('action');

  if (!id || !token || !action) {
    return htmlResponse('Invalid Link', 'Missing required parameters.', '#dc2626');
  }

  const statusMap: Record<string, string> = {
    confirm: 'Confirmed',
    cancel: 'Cancelled',
    complete: 'Completed',
  };
  const nextStatus = statusMap[action];
  if (!nextStatus) {
    return htmlResponse('Unknown Action', 'Unsupported action.', '#dc2626');
  }

  try {
    const admin = createAdminSupabase();
    const { data: appt } = await admin
      .from('appointments')
      .select('*')
      .eq('id', id)
      .eq('action_token', token)
      .single();

    if (!appt) {
      return htmlResponse('Invalid Link', 'Yeh link invalid ya expire ho chuka hai.', '#dc2626');
    }

    const { data: updated } = await admin
      .from('appointments')
      .update({ status: nextStatus })
      .eq('id', appt.id)
      .select()
      .single();

    const { data: clinic } = await admin
      .from('clinics')
      .select('*')
      .eq('id', appt.clinic_id)
      .single();

    await admin.from('activity_logs').insert({
      clinic_id: appt.clinic_id,
      action: 'EMAIL_ACTION',
      appointment_id: appt.id,
      details: `Doctor marked ${appt.patient_name} as ${nextStatus} via email link`,
    });

    if (clinic && updated) {
      if (updated.email) {
        await sendEmail({
          to: updated.email,
          subject: `[${clinic.name}] Appointment ${nextStatus} — ${updated.appointment_date}`,
          html: buildStatusEmailHtml(clinic, updated, nextStatus),
        });
      }
      if (clinic.assistant_email) {
        await sendEmail({
          to: clinic.assistant_email,
          subject: `[${clinic.name}] Update: ${updated.patient_name} → ${nextStatus}`,
          html: `<p>Doctor ne <b>${escapeHtml(updated.patient_name)}</b> ka appointment <b>${escapeHtml(nextStatus)}</b> mark kiya hai.</p><p>Date: ${escapeHtml(updated.appointment_date)} ${escapeHtml(updated.appointment_time)}<br>Phone: ${escapeHtml(updated.phone || '-')}</p>`,
        });
      }
    }

    return htmlResponse(
      `Appointment ${nextStatus}`,
      `Patient: <b>${escapeHtml(appt.patient_name)}</b><br>Date: ${escapeHtml(appt.appointment_date)} ${escapeHtml(appt.appointment_time)}<br><br>Patient aur assistant ko update bhej diya gaya hai.`,
      nextStatus === 'Cancelled' ? '#d97706' : '#0f766e'
    );
  } catch (err) {
    return htmlResponse('Error', escapeHtml((err as Error).message), '#dc2626');
  }
}

export async function POST(req: Request) {
  try {
    const { id, token, status, newDate, newTime, notes } = await req.json();
    if (!id || !token || !newDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: appt } = await admin
      .from('appointments')
      .select('*')
      .eq('id', id)
      .eq('action_token', token)
      .single();

    if (!appt) {
      return NextResponse.json({ error: 'Invalid or expired security token.' }, { status: 403 });
    }

    const nextStatus = status === 'Postponed' ? 'Postponed' : 'Rescheduled';
    const nextFollowUpDue = appt.follow_up_days ? addDaysToDate(newDate, appt.follow_up_days) : appt.follow_up_due_date;

    const { data: updated, error } = await admin
      .from('appointments')
      .update({
        status: nextStatus,
        appointment_date: newDate,
        appointment_time: newTime || appt.appointment_time,
        follow_up_due_date: nextFollowUpDue,
        notes: notes !== undefined ? notes : appt.notes,
      })
      .eq('id', appt.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const { data: clinic } = await admin
      .from('clinics')
      .select('*')
      .eq('id', appt.clinic_id)
      .single();

    await admin.from('activity_logs').insert({
      clinic_id: appt.clinic_id,
      action: 'EMAIL_RESCHEDULE',
      appointment_id: appt.id,
      details: `Doctor ${nextStatus.toLowerCase()} ${appt.patient_name} to ${newDate} ${newTime || appt.appointment_time}`,
    });

    if (clinic && updated) {
      if (updated.email) {
        await sendEmail({
          to: updated.email,
          subject: `[${clinic.name}] Appointment ${nextStatus} — ${updated.appointment_date}`,
          html: buildStatusEmailHtml(clinic, updated, nextStatus),
        });
      }
      if (clinic.assistant_email) {
        await sendEmail({
          to: clinic.assistant_email,
          subject: `[${clinic.name}] ${nextStatus}: ${updated.patient_name}`,
          html: `<p>Doctor ne <b>${escapeHtml(updated.patient_name)}</b> ko <b>${escapeHtml(nextStatus)}</b> kiya hai.</p><p>New Date: ${escapeHtml(updated.appointment_date)} ${escapeHtml(updated.appointment_time)}</p>`,
        });
      }
    }

    return NextResponse.json({ ok: true, message: `Appointment ${nextStatus} ho gaya (${newDate})!` });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
