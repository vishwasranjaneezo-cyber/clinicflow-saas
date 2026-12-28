import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildStatusEmailHtml, sendEmail } from '@/lib/email';
import { addDaysToDate, escapeHtml, formatTime12h, getBookingRef } from '@/lib/utils';

function htmlResponse(title: string, msgHtml: string, color: string) {
  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>body{font-family:Arial,sans-serif;background:#f1f5f9;display:flex;align-items:center;justify-content:center;min-height:95vh;margin:0;padding:16px;}
  .card{background:#fff;padding:28px;border-radius:16px;max-width:460px;width:100%;box-shadow:0 8px 24px rgba(15,23,42,.08);text-align:center;border-top:5px solid ${color};}
  h2{color:${color};margin-top:0;}p{color:#334155;line-height:1.6;font-size:14px;}
  a.btn{display:inline-block;margin-top:14px;padding:10px 18px;background:#0f766e;color:#fff;text-decoration:none;border-radius:10px;font-size:13px;font-weight:700;}</style></head>
  <body><div class="card"><h2>${escapeHtml(title)}</h2><p>${msgHtml}</p><a class="btn" href="/my-appointments">My Appointments</a></div></body></html>`;
  return new NextResponse(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  const token = searchParams.get('token');
  const action = searchParams.get('action');
  const by = searchParams.get('by') === 'patient' ? 'patient' : 'doctor';
  const infoOnly = searchParams.get('info') === '1';

  if (!id || !token) {
    if (infoOnly) return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    return htmlResponse('Invalid Link', 'Missing required parameters.', '#dc2626');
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
      if (infoOnly) return NextResponse.json({ error: 'Invalid or expired link' }, { status: 404 });
      return htmlResponse('Invalid Link', 'Yeh link invalid ya expire ho chuka hai.', '#dc2626');
    }

    const { data: clinic } = await admin
      .from('clinics')
      .select('*')
      .eq('id', appt.clinic_id)
      .single();

    // JSON preview for /action reschedule page
    if (infoOnly) {
      const dateParam = searchParams.get('date') || appt.appointment_date;
      const [{ data: blocks }, { data: booked }] = await Promise.all([
        admin
          .from('clinic_blocked_slots')
          .select('id, block_date, start_time, end_time, is_full_day, reason')
          .eq('clinic_id', appt.clinic_id)
          .eq('block_date', dateParam),
        admin
          .from('appointments')
          .select('id, appointment_time')
          .eq('clinic_id', appt.clinic_id)
          .eq('appointment_date', dateParam)
          .neq('status', 'Cancelled')
          .neq('id', appt.id),
      ]);

      return NextResponse.json({
        appointment: {
          id: appt.id,
          patient_name: appt.patient_name,
          appointment_date: appt.appointment_date,
          appointment_time: appt.appointment_time,
          status: appt.status,
          reason: appt.reason,
          service_name: appt.service_name || '',
          visit_mode: appt.visit_mode || 'in_clinic',
          booking_ref: getBookingRef(appt.id, appt.booking_ref),
        },
        clinic: clinic
          ? {
              name: clinic.name,
              slug: clinic.slug,
              doctor_name: clinic.doctor_name,
              phone: clinic.phone,
              whatsapp_number: clinic.whatsapp_number || clinic.phone,
              open_time: clinic.open_time || '09:30',
              close_time: clinic.close_time || '20:00',
              slot_duration: clinic.slot_duration || 30,
              closed_days: clinic.closed_days ?? 'Sun',
            }
          : null,
        blockedSlots: blocks || [],
        bookedTimes: (booked || []).map((b) => b.appointment_time),
      });
    }

    if (!action) {
      return htmlResponse('Invalid Link', 'Missing action parameter.', '#dc2626');
    }

    // Security: patients can only cancel via direct GET link (never mark Confirmed/Completed)
    const allowedMap: Record<string, string> =
      by === 'patient'
        ? { cancel: 'Cancelled' }
        : {
            confirm: 'Confirmed',
            cancel: 'Cancelled',
            complete: 'Completed',
          };

    const nextStatus = allowedMap[action];
    if (!nextStatus) {
      return htmlResponse('Unknown Action', 'Unsupported action.', '#dc2626');
    }

    const { data: updated } = await admin
      .from('appointments')
      .update({ status: nextStatus })
      .eq('id', appt.id)
      .select()
      .single();

    await admin.from('activity_logs').insert({
      clinic_id: appt.clinic_id,
      action: by === 'patient' ? 'PATIENT_CANCEL' : 'EMAIL_ACTION',
      appointment_id: appt.id,
      details:
        by === 'patient'
          ? `Patient cancelled ${appt.patient_name} (${appt.appointment_date} ${appt.appointment_time}) via self-service link`
          : `Doctor marked ${appt.patient_name} as ${nextStatus} via email link`,
    });

    if (clinic && updated) {
      if (by === 'patient') {
        await sendEmail({
          to: clinic.doctor_email,
          cc: clinic.assistant_email || undefined,
          subject: `[${clinic.name}] Patient Cancelled: ${updated.patient_name}`,
          html: `<p>Patient <b>${escapeHtml(updated.patient_name)}</b> ne apna appointment <b>Cancel</b> kar diya hai.</p>
            <p><b>Date:</b> ${escapeHtml(updated.appointment_date)} ${escapeHtml(formatTime12h(updated.appointment_time))}<br>
            <b>Phone:</b> ${escapeHtml(updated.phone || '-')}</p>`,
        });
        if (updated.email) {
          await sendEmail({
            to: updated.email,
            subject: `[${clinic.name}] Appointment Cancelled — ${updated.appointment_date}`,
            html: buildStatusEmailHtml(clinic, updated, 'Cancelled by You'),
          });
        }
      } else {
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
            html: `<p>Doctor ne <b>${escapeHtml(updated.patient_name)}</b> ka appointment <b>${escapeHtml(nextStatus)}</b> mark kiya hai.</p><p>Date: ${escapeHtml(updated.appointment_date)} ${escapeHtml(formatTime12h(updated.appointment_time))}<br>Phone: ${escapeHtml(updated.phone || '-')}</p>`,
          });
        }
      }
    }

    return htmlResponse(
      `Appointment ${nextStatus}`,
      `Patient: <b>${escapeHtml(appt.patient_name)}</b><br>Date: ${escapeHtml(appt.appointment_date)} at ${escapeHtml(formatTime12h(appt.appointment_time))}<br><br>${
        by === 'patient'
          ? 'Clinic team ko aapka update bhej diya gaya hai.'
          : 'Patient aur assistant ko update bhej diya gaya hai.'
      }`,
      nextStatus === 'Cancelled' ? '#d97706' : '#0f766e'
    );
  } catch (err) {
    if (infoOnly) return NextResponse.json({ error: (err as Error).message }, { status: 500 });
    return htmlResponse('Error', escapeHtml((err as Error).message), '#dc2626');
  }
}

export async function POST(req: Request) {
  try {
    const { id, token, status, newDate, newTime, notes, by } = await req.json();
    const actor = by === 'patient' ? 'patient' : 'doctor';

    if (!id || !token) {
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

    const { data: clinic } = await admin
      .from('clinics')
      .select('*')
      .eq('id', appt.clinic_id)
      .single();

    // Direct cancel via POST (from /my-appointments portal)
    if (status === 'Cancelled') {
      const { data: updated, error } = await admin
        .from('appointments')
        .update({ status: 'Cancelled', notes: notes !== undefined ? notes : appt.notes })
        .eq('id', appt.id)
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await admin.from('activity_logs').insert({
        clinic_id: appt.clinic_id,
        action: actor === 'patient' ? 'PATIENT_CANCEL' : 'DOCTOR_CANCEL',
        appointment_id: appt.id,
        details: `${actor === 'patient' ? 'Patient' : 'Doctor'} cancelled ${appt.patient_name} (${appt.appointment_date} ${appt.appointment_time})`,
      });

      if (clinic && updated) {
        if (actor === 'patient') {
          await sendEmail({
            to: clinic.doctor_email,
            cc: clinic.assistant_email || undefined,
            subject: `[${clinic.name}] Patient Cancelled: ${updated.patient_name}`,
            html: `<p>Patient <b>${escapeHtml(updated.patient_name)}</b> ne apna appointment <b>Cancel</b> kiya hai.</p><p>Date: ${escapeHtml(updated.appointment_date)} ${escapeHtml(formatTime12h(updated.appointment_time))}</p>`,
          });
        }
        if (updated.email) {
          await sendEmail({
            to: updated.email,
            subject: `[${clinic.name}] Appointment Cancelled — ${updated.appointment_date}`,
            html: buildStatusEmailHtml(clinic, updated, 'Cancelled'),
          });
        }
      }

      return NextResponse.json({ ok: true, message: 'Appointment cancel ho gaya.' });
    }

    if (!newDate) {
      return NextResponse.json({ error: 'Please select a new date.' }, { status: 400 });
    }

    // Check blocked slots & double-booking on target slot
    const targetTime = newTime || appt.appointment_time;
    const [{ data: blocks }, { data: conflicts }] = await Promise.all([
      admin
        .from('clinic_blocked_slots')
        .select('is_full_day, start_time, end_time, reason')
        .eq('clinic_id', appt.clinic_id)
        .eq('block_date', newDate),
      admin
        .from('appointments')
        .select('id')
        .eq('clinic_id', appt.clinic_id)
        .eq('appointment_date', newDate)
        .eq('appointment_time', targetTime)
        .neq('status', 'Cancelled')
        .neq('id', appt.id),
    ]);

    if (
      blocks &&
      blocks.some((b) => b.is_full_day || (targetTime >= b.start_time && targetTime <= b.end_time))
    ) {
      return NextResponse.json(
        { error: 'Yeh date/time blocked hai (Doctor unavailable). Koi dusra slot chunein.' },
        { status: 409 }
      );
    }

    if (actor === 'patient' && conflicts && conflicts.length > 0) {
      return NextResponse.json(
        { error: 'Yeh slot already booked hai. Kripya koi dusra available time chunein.' },
        { status: 409 }
      );
    }

    const nextStatus = status === 'Postponed' ? 'Postponed' : 'Rescheduled';
    const nextFollowUpDue = appt.follow_up_days
      ? addDaysToDate(newDate, appt.follow_up_days)
      : appt.follow_up_due_date;

    const { data: updated, error } = await admin
      .from('appointments')
      .update({
        status: nextStatus,
        appointment_date: newDate,
        appointment_time: targetTime,
        follow_up_due_date: nextFollowUpDue,
        notes: notes !== undefined ? notes : appt.notes,
      })
      .eq('id', appt.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await admin.from('activity_logs').insert({
      clinic_id: appt.clinic_id,
      action: actor === 'patient' ? 'PATIENT_RESCHEDULE' : 'EMAIL_RESCHEDULE',
      appointment_id: appt.id,
      details: `${actor === 'patient' ? 'Patient' : 'Doctor'} ${nextStatus.toLowerCase()} ${appt.patient_name} to ${newDate} ${targetTime}`,
    });

    if (clinic && updated) {
      if (updated.email) {
        await sendEmail({
          to: updated.email,
          subject: `[${clinic.name}] Appointment ${nextStatus} — ${updated.appointment_date}`,
          html: buildStatusEmailHtml(clinic, updated, nextStatus),
        });
      }
      if (actor === 'patient') {
        await sendEmail({
          to: clinic.doctor_email,
          cc: clinic.assistant_email || undefined,
          subject: `[${clinic.name}] Patient Rescheduled: ${updated.patient_name}`,
          html: `<p>Patient <b>${escapeHtml(updated.patient_name)}</b> ne apna appointment <b>${escapeHtml(nextStatus)}</b> kiya hai.</p><p>New Date: ${escapeHtml(updated.appointment_date)} at ${escapeHtml(formatTime12h(updated.appointment_time))}</p>`,
        });
      } else if (clinic.assistant_email) {
        await sendEmail({
          to: clinic.assistant_email,
          subject: `[${clinic.name}] ${nextStatus}: ${updated.patient_name}`,
          html: `<p>Doctor ne <b>${escapeHtml(updated.patient_name)}</b> ko <b>${escapeHtml(nextStatus)}</b> kiya hai.</p><p>New Date: ${escapeHtml(updated.appointment_date)} ${escapeHtml(formatTime12h(updated.appointment_time))}</p>`,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      message: `Appointment ${nextStatus} ho gaya (${newDate} at ${formatTime12h(targetTime)})!`,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
