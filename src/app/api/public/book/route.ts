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

function isTimeBlocked(
  time: string,
  slots: Array<{ is_full_day: boolean; start_time: string; end_time: string }>
): boolean {
  return slots.some((s) => {
    if (s.is_full_day) return true;
    return time >= s.start_time && time <= s.end_time;
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug');
  const date = searchParams.get('date');
  if (!slug) return NextResponse.json({ error: 'Missing clinic slug' }, { status: 400 });

  try {
    const admin = createAdminSupabase();
    const { data: clinic } = await admin
      .from('clinics')
      .select('id, name, slug, doctor_name, phone, address, gmb_review_link, active')
      .eq('slug', slug)
      .eq('active', true)
      .single();

    if (!clinic) return NextResponse.json({ error: 'Clinic not found' }, { status: 404 });

    let blockedSlots: Array<{
      id: string;
      block_date: string;
      start_time: string;
      end_time: string;
      is_full_day: boolean;
      reason: string;
    }> = [];
    let bookedTimes: string[] = [];

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const [{ data: blocks }, { data: booked }] = await Promise.all([
        admin
          .from('clinic_blocked_slots')
          .select('id, block_date, start_time, end_time, is_full_day, reason')
          .eq('clinic_id', clinic.id)
          .eq('block_date', date),
        admin
          .from('appointments')
          .select('appointment_time')
          .eq('clinic_id', clinic.id)
          .eq('appointment_date', date)
          .neq('status', 'Cancelled'),
      ]);
      blockedSlots = blocks || [];
      bookedTimes = (booked || []).map((b) => b.appointment_time);
    }

    return NextResponse.json({
      clinic: {
        name: clinic.name,
        slug: clinic.slug,
        doctor_name: clinic.doctor_name,
        phone: clinic.phone,
        address: clinic.address,
        gmb_review_link: clinic.gmb_review_link,
      },
      blockedSlots,
      bookedTimes,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = bookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid booking details' },
        { status: 400 }
      );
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

    // Check blocked slots / doctor leave
    const { data: blocks } = await admin
      .from('clinic_blocked_slots')
      .select('is_full_day, start_time, end_time, reason')
      .eq('clinic_id', clinic.id)
      .eq('block_date', input.appointment_date);

    if (blocks && blocks.length > 0 && isTimeBlocked(input.appointment_time, blocks)) {
      const reason = blocks[0].reason ? ` (${blocks[0].reason})` : '';
      return NextResponse.json(
        { error: `Yeh date/time available nahi hai${reason}. Kripya koi dusra slot chunein.` },
        { status: 409 }
      );
    }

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

    return NextResponse.json({
      ok: true,
      appointment: { id: appt.id, date: appt.appointment_date, time: appt.appointment_time },
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
