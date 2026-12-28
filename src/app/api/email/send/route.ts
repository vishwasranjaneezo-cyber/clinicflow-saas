import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import {
  buildDoctorDigestHtml,
  buildFollowUpEmailHtml,
  buildMonthlyRoiEmailHtml,
  buildNoShowEmailHtml,
  buildReviewEmailHtml,
  buildStatusEmailHtml,
  sendEmail,
} from '@/lib/email';
import { getTodayIST } from '@/lib/utils';

export async function POST(req: Request) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { type, appointmentId, clinicId, label, month, consultationFee } = await req.json();

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, clinic_id')
      .eq('id', user.id)
      .single();

    if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 403 });

    const targetClinicId =
      profile.role === 'super_admin' ? clinicId || profile.clinic_id : profile.clinic_id;
    if (!targetClinicId) return NextResponse.json({ error: 'Clinic not found' }, { status: 400 });

    const { data: clinic } = await supabase
      .from('clinics')
      .select('*')
      .eq('id', targetClinicId)
      .single();

    if (!clinic) return NextResponse.json({ error: 'Clinic not found' }, { status: 404 });

    if (type === 'digest') {
      const today = getTodayIST();
      const { data: all } = await supabase
        .from('appointments')
        .select('*')
        .eq('clinic_id', clinic.id)
        .neq('status', 'Cancelled');

      const todayList = (all || [])
        .filter((a) => a.appointment_date === today)
        .sort((a, b) => a.appointment_time.localeCompare(b.appointment_time));

      const followUpsDue = (all || []).filter(
        (a) => a.follow_up_due_date && a.follow_up_due_date <= today && !a.patient_visited_followup
      );

      const res = await sendEmail({
        to: clinic.doctor_email,
        cc: clinic.assistant_email || undefined,
        subject: `[${clinic.name}] Aaj ke ${todayList.length} Appointments (${today})`,
        html: buildDoctorDigestHtml(clinic, today, todayList, followUpsDue),
      });

      if (!res.ok) return NextResponse.json({ error: res.error || 'Email send failed' }, { status: 500 });
      return NextResponse.json({ ok: true, message: `Doctor digest bhej diya gaya (${clinic.doctor_email})!` });
    }

    if (type === 'roi_report') {
      const selectedMonth = typeof month === 'string' && /^\d{4}-\d{2}$/.test(month)
        ? month
        : getTodayIST().slice(0, 7);
      const [yr, mo] = selectedMonth.split('-').map(Number);
      const monthLabel = new Date(Date.UTC(yr, mo - 1, 1)).toLocaleString('en-US', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      });

      const { data: all } = await supabase
        .from('appointments')
        .select('*')
        .eq('clinic_id', clinic.id);

      const monthRows = (all || []).filter((a) => (a.appointment_date || '').startsWith(selectedMonth));
      const completedVisits = monthRows.filter((a) => a.status === 'Completed').length;
      const gmbBookings = monthRows.filter((a) =>
        ['public_booking', 'whatsapp_booking', 'email_booking'].includes(a.source)
      ).length;
      const ocrEntries = monthRows.filter((a) => a.source === 'ocr').length;
      const recoveredFollowUps = monthRows.filter((a) => a.patient_visited_followup).length;
      const reviewsSent = monthRows.filter((a) => a.review_sent).length;
      const fee = Number(consultationFee || clinic.consultation_fee || 500);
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

      if (!res.ok) return NextResponse.json({ error: res.error || 'Email send failed' }, { status: 500 });
      await supabase.from('activity_logs').insert({
        clinic_id: clinic.id,
        action: 'ROI_REPORT_EMAIL',
        details: `Sent ${monthLabel} ROI report to ${clinic.doctor_email}`,
      });
      return NextResponse.json({ ok: true, message: `Monthly ROI report sent to ${clinic.doctor_email}!` });
    }

    if (!appointmentId) {
      return NextResponse.json({ error: 'Missing appointmentId' }, { status: 400 });
    }

    const { data: appt } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', appointmentId)
      .eq('clinic_id', clinic.id)
      .single();

    if (!appt) return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
    if (!appt.email) {
      return NextResponse.json(
        { error: 'Is patient ka email saved nahi hai. WhatsApp button use karein.' },
        { status: 400 }
      );
    }

    if (type === 'followup') {
      const res = await sendEmail({
        to: appt.email,
        subject: `[${clinic.name}] Follow-Up Reminder — ${appt.patient_name}`,
        html: buildFollowUpEmailHtml(clinic, appt),
      });
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: 500 });

      await supabase.from('appointments').update({ follow_up_sent: true }).eq('id', appt.id);
      await supabase.from('activity_logs').insert({
        clinic_id: clinic.id,
        action: 'FOLLOWUP_EMAIL',
        appointment_id: appt.id,
        details: `Follow-up email sent to ${appt.email}`,
      });
      return NextResponse.json({ ok: true, message: 'Follow-up email bhej diya gaya!' });
    }

    if (type === 'noshow') {
      const res = await sendEmail({
        to: appt.email,
        subject: `[${clinic.name}] We Missed You — Reschedule Your Visit`,
        html: buildNoShowEmailHtml(clinic, appt),
      });
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: 500 });

      await supabase.from('appointments').update({ no_show_sent: true }).eq('id', appt.id);
      await supabase.from('activity_logs').insert({
        clinic_id: clinic.id,
        action: 'NOSHOW_RECOVERY',
        appointment_id: appt.id,
        details: `No-show recovery email sent to ${appt.email}`,
      });
      return NextResponse.json({ ok: true, message: 'No-show recovery email bhej diya gaya!' });
    }

    if (type === 'review') {
      if (!clinic.gmb_review_link) {
        return NextResponse.json(
          { error: 'Settings me pehle GMB Google Review Link save karein.' },
          { status: 400 }
        );
      }
      const res = await sendEmail({
        to: appt.email,
        subject: `Thank you for visiting ${clinic.name}!`,
        html: buildReviewEmailHtml(clinic, appt),
      });
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: 500 });

      await supabase.from('appointments').update({ review_sent: true }).eq('id', appt.id);
      await supabase.from('activity_logs').insert({
        clinic_id: clinic.id,
        action: 'REVIEW_EMAIL',
        appointment_id: appt.id,
        details: `GMB review link sent to ${appt.email}`,
      });
      return NextResponse.json({ ok: true, message: 'GMB Review request email bhej diya gaya!' });
    }

    const res = await sendEmail({
      to: appt.email,
      subject: `[${clinic.name}] Appointment ${label || appt.status} — ${appt.appointment_date}`,
      html: buildStatusEmailHtml(clinic, appt, label || appt.status),
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 500 });
    return NextResponse.json({ ok: true, message: 'Patient email bhej diya gaya!' });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
