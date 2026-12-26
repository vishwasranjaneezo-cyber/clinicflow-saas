import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildStatusEmailHtml, sendEmail } from '@/lib/email';
import { escapeHtml } from '@/lib/utils';

const bookSchema = z.object({
  slug: z.string().min(1),
  patient_name: z.string().min(2).max(100),
  phone: z.string().min(7).max(25),
  email: z.string().email().optional().or(z.literal('')),
  appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  appointment_time: z.string().min(4).max(10),
  reason: z.string().max(200).optional().default(''),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug');
  if (!slug) return NextResponse.json({ error: 'Missing clinic slug' }, { status: 400 });

  try {
    const admin = createAdminSupabase();
    const { data: clinic } = await admin
      .from('clinics')
      .select('name, slug, doctor_name, phone, address, gmb_review_link, active')
      .eq('slug', slug)
      .eq('active', true)
      .single();

    if (!clinic) return NextResponse.json({ error: 'Clinic not found' }, { status: 404 });
    return NextResponse.json({ clinic });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = bookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid booking details' }, { status: 400 });
    }

    const input = parsed.data;
    const admin = createAdminSupabase();
    const { data: clinic } = await admin
      .from('clinics')
      .select('*')
      .eq('slug', input.slug)
      .eq('active', true)
      .single();

    if (!clinic) return NextResponse.json({ error: 'Clinic not found' }, { status: 404 });

    const { data: appt, error } = await admin
      .from('appointments')
      .insert({
        clinic_id: clinic.id,
        patient_name: input.patient_name,
        phone: input.phone,
        email: input.email || '',
        appointment_date: input.appointment_date,
        appointment_time: input.appointment_time,
        reason: input.reason || 'Consultation',
        status: 'Scheduled',
        source: 'public_booking',
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await admin.from('activity_logs').insert({
      clinic_id: clinic.id,
      action: 'PUBLIC_BOOKING',
      appointment_id: appt.id,
      details: `${input.patient_name} booked via GMB/public link for ${input.appointment_date} ${input.appointment_time}`,
    });

    if (input.email) {
      await sendEmail({
        to: input.email,
        subject: `[${clinic.name}] Appointment Request Received — ${input.appointment_date}`,
        html: buildStatusEmailHtml(clinic, appt, 'Booking Received'),
      });
    }

    await sendEmail({
      to: clinic.doctor_email,
      cc: clinic.assistant_email || undefined,
      subject: `[${clinic.name}] New Online Booking: ${input.patient_name}`,
      html: `<p>Naya online booking aaya hai (GMB/Website link se):</p>
        <p><b>Patient:</b> ${escapeHtml(input.patient_name)}<br>
        <b>Phone:</b> ${escapeHtml(input.phone)}<br>
        <b>Date/Time:</b> ${escapeHtml(input.appointment_date)} ${escapeHtml(input.appointment_time)}<br>
        <b>Reason:</b> ${escapeHtml(input.reason || 'Consultation')}</p>`,
    });

    return NextResponse.json({ ok: true, appointment: { id: appt.id, date: appt.appointment_date, time: appt.appointment_time } });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
