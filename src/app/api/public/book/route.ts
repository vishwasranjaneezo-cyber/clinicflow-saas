import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import {
  buildDoctorNewBookingEmailHtml,
  buildStatusEmailHtml,
  sendEmail,
} from '@/lib/email';
import {
  buildGoogleCalendarUrl,
  buildWhatsAppLink,
  formatTime12h,
  formatTokenNumber,
  getAppUrl,
  getBookingRef,
  getDayShortName,
  parseServicesList,
} from '@/lib/utils';

const bookSchema = z.object({
  slug: z.string().min(1),
  patient_name: z.string().min(2).max(100),
  phone: z.string().min(7).max(25),
  email: z.string().email().optional().or(z.literal('')),
  appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  appointment_time: z.string().min(4).max(10),
  reason: z.string().max(250).optional().default(''),
  service_name: z.string().max(120).optional().default(''),
  department_id: z.string().optional().nullable(),
  department_name: z.string().max(120).optional().default(''),
  doctor_id: z.string().optional().nullable(),
  doctor_name: z.string().max(120).optional().default(''),
  visit_mode: z.enum(['in_clinic', 'online']).optional().default('in_clinic'),
  priority: z.enum(['normal', 'followup', 'urgent']).optional().default('normal'),
  patient_age: z.string().max(10).optional().default(''),
  patient_gender: z.string().max(20).optional().default(''),
  consent_given: z.boolean().optional().default(true),
  source: z
    .enum(['public_booking', 'whatsapp_booking', 'email_booking'])
    .optional()
    .default('public_booking'),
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

function generateBookingRef(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'CF-';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`book-get:${ip}`, 80, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: `Rate limit exceeded. Try again in ${rl.resetInSec}s.` }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug');
  const date = searchParams.get('date');
  const doctorId = searchParams.get('doctor_id');
  if (!slug) return NextResponse.json({ error: 'Missing clinic slug' }, { status: 400 });

  try {
    const admin = createAdminSupabase();
    const { data: clinic } = await admin
      .from('clinics')
      .select('*')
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
      const apptQuery = admin
        .from('appointments')
        .select('appointment_time')
        .eq('clinic_id', clinic.id)
        .eq('appointment_date', date)
        .neq('status', 'Cancelled');

      const [{ data: blocks }, { data: booked }] = await Promise.all([
        admin
          .from('clinic_blocked_slots')
          .select('id, block_date, start_time, end_time, is_full_day, reason')
          .eq('clinic_id', clinic.id)
          .eq('block_date', date),
        doctorId ? apptQuery.eq('doctor_id', doctorId) : apptQuery,
      ]);

      blockedSlots = blocks || [];
      if (booked) {
        bookedTimes = booked.map((b) => b.appointment_time);
      } else if (doctorId) {
        // fallback if doctor_id column not yet migrated
        const { data: bookedFallback } = await admin
          .from('appointments')
          .select('appointment_time')
          .eq('clinic_id', clinic.id)
          .eq('appointment_date', date)
          .neq('status', 'Cancelled');
        bookedTimes = (bookedFallback || []).map((b) => b.appointment_time);
      }
    }

    // Safely fetch hospital departments & doctors if upgrade_v4.sql was run
    let departments: Array<Record<string, unknown>> = [];
    let doctors: Array<Record<string, unknown>> = [];
    try {
      const [{ data: deptRows }, { data: docRows }] = await Promise.all([
        admin
          .from('departments')
          .select('id, clinic_id, name, head_doctor, floor_wing, description, active')
          .eq('clinic_id', clinic.id)
          .eq('active', true)
          .order('name', { ascending: true }),
        admin
          .from('doctors')
          .select(
            'id, clinic_id, department_id, name, qualification, specialty, experience_years, consultation_fee, languages, available_days, open_time, close_time, slot_duration, allow_online, active'
          )
          .eq('clinic_id', clinic.id)
          .eq('active', true)
          .order('name', { ascending: true }),
      ]);
      departments = deptRows || [];
      doctors = docRows || [];
    } catch {
      // v4 tables not migrated yet — gracefully continue in single-clinic mode
    }

    return NextResponse.json({
      clinic: {
        name: clinic.name,
        slug: clinic.slug,
        doctor_name: clinic.doctor_name,
        organization_type: clinic.organization_type || 'clinic',
        city: clinic.city || '',
        accreditation: clinic.accreditation || '',
        emergency_phone: clinic.emergency_phone || '',
        total_beds: clinic.total_beds || 0,
        parking_available: Boolean(clinic.parking_available),
        ambulance_available: Boolean(clinic.ambulance_available),
        insurance_accepted: Boolean(clinic.insurance_accepted),
        languages_spoken: clinic.languages_spoken || 'English, Hindi',
        brand_color: clinic.brand_color || 'teal',
        specialty: clinic.specialty || 'General Physician & Clinic',
        bio: clinic.bio || '',
        phone: clinic.phone || '',
        whatsapp_number: clinic.whatsapp_number || clinic.phone || '',
        contact_email: clinic.allow_email_booking === false ? '' : clinic.doctor_email || '',
        address: clinic.address || '',
        gmb_review_link: clinic.gmb_review_link || '',
        consultation_fee: clinic.consultation_fee ?? 500,
        open_time: clinic.open_time || '09:30',
        close_time: clinic.close_time || '20:00',
        slot_duration: clinic.slot_duration || 30,
        closed_days: clinic.closed_days ?? 'Sun',
        services: parseServicesList(clinic.services_list),
        allow_online_consultation: clinic.allow_online_consultation !== false,
        allow_whatsapp_booking: clinic.allow_whatsapp_booking !== false,
        allow_email_booking: clinic.allow_email_booking !== false,
      },
      departments,
      doctors,
      blockedSlots,
      bookedTimes,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`book-post:${ip}`, 15, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Bahut zyada booking requests. Kripya ${rl.resetInSec} seconds baad try karein.` },
      { status: 429 }
    );
  }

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
    if (!input.consent_given) {
      return NextResponse.json(
        { error: 'Booking ke liye Privacy Policy & Data Consent checkbox accept karna zaroori hai.' },
        { status: 400 }
      );
    }

    const admin = createAdminSupabase();
    const { data: clinic } = await admin
      .from('clinics')
      .select('*')
      .eq('slug', input.slug)
      .eq('active', true)
      .single();

    if (!clinic) return NextResponse.json({ error: 'Clinic / Hospital not found' }, { status: 404 });

    // Check closed day (only when no specific multi-doctor schedule overrides it)
    if (!input.doctor_id) {
      const closedDaysStr = String(clinic.closed_days ?? 'Sun');
      const closedDays = closedDaysStr
        .split(',')
        .map((s) => s.trim().toLowerCase().slice(0, 3))
        .filter(Boolean);
      const chosenDay = getDayShortName(input.appointment_date).toLowerCase();
      if (chosenDay && closedDays.includes(chosenDay)) {
        return NextResponse.json(
          { error: `${getDayShortName(input.appointment_date)} ko clinic band rehta hai. Kripya dusri date chunein.` },
          { status: 409 }
        );
      }
    }

    // Check blocked slots & count day bookings for OPD token
    const [{ data: blocks }, { data: dayBookings }] = await Promise.all([
      admin
        .from('clinic_blocked_slots')
        .select('is_full_day, start_time, end_time, reason')
        .eq('clinic_id', clinic.id)
        .eq('block_date', input.appointment_date),
      admin
        .from('appointments')
        .select('id, appointment_time')
        .eq('clinic_id', clinic.id)
        .eq('appointment_date', input.appointment_date)
        .neq('status', 'Cancelled'),
    ]);

    if (blocks && blocks.length > 0 && isTimeBlocked(input.appointment_time, blocks)) {
      const reason = blocks[0].reason ? ` (${blocks[0].reason})` : '';
      return NextResponse.json(
        { error: `Yeh date/time available nahi hai${reason}. Kripya koi dusra slot chunein.` },
        { status: 409 }
      );
    }

    // Check double-booking (per doctor if doctor_id given, otherwise clinic-wide)
    if (input.doctor_id) {
      const { data: docConflicts } = await admin
        .from('appointments')
        .select('id')
        .eq('clinic_id', clinic.id)
        .eq('doctor_id', input.doctor_id)
        .eq('appointment_date', input.appointment_date)
        .eq('appointment_time', input.appointment_time)
        .neq('status', 'Cancelled')
        .limit(1);
      if (docConflicts && docConflicts.length > 0) {
        return NextResponse.json(
          { error: 'Yeh doctor slot already booked hai. Kripya dusra slot chunein.' },
          { status: 409 }
        );
      }
    } else if (dayBookings && dayBookings.some((b) => b.appointment_time === input.appointment_time)) {
      return NextResponse.json(
        { error: 'Yeh time slot already booked hai. Kripya koi dusra available slot chunein.' },
        { status: 409 }
      );
    }

    const bookingRef = generateBookingRef();
    const tokenNumber = formatTokenNumber((dayBookings?.length || 0) + 1);
    const consentAt = new Date().toISOString();

    const combinedReason = [
      input.department_name ? `[${input.department_name}]` : '',
      input.service_name && input.service_name !== input.reason ? input.service_name : '',
      input.reason,
    ]
      .filter(Boolean)
      .join(' — ');

    const v4Payload = {
      clinic_id: clinic.id,
      department_id: input.department_id || null,
      department_name: input.department_name || '',
      doctor_id: input.doctor_id || null,
      doctor_name: input.doctor_name || clinic.doctor_name || '',
      patient_name: input.patient_name,
      phone: input.phone,
      email: input.email || '',
      appointment_date: input.appointment_date,
      appointment_time: input.appointment_time,
      reason: combinedReason || 'Consultation',
      service_name: input.service_name || '',
      visit_mode: input.visit_mode,
      priority: input.priority,
      patient_age: input.patient_age || '',
      patient_gender: input.patient_gender || '',
      booking_ref: bookingRef,
      token_number: tokenNumber,
      consent_given: true,
      consent_at: consentAt,
      status: 'Scheduled' as const,
      source: input.source,
    };

    let { data: appt, error } = await admin
      .from('appointments')
      .insert(v4Payload)
      .select()
      .single();

    // Graceful fallback to v3 payload if upgrade_v4.sql hasn't been run yet
    if (error && error.message.includes('column')) {
      const v3Payload = {
        clinic_id: clinic.id,
        patient_name: input.patient_name,
        phone: input.phone,
        email: input.email || '',
        appointment_date: input.appointment_date,
        appointment_time: input.appointment_time,
        reason: combinedReason || 'Consultation',
        service_name: input.service_name || '',
        visit_mode: input.visit_mode,
        priority: input.priority,
        patient_age: input.patient_age || '',
        patient_gender: input.patient_gender || '',
        booking_ref: bookingRef,
        notes: [
          `Token: ${tokenNumber}`,
          input.doctor_name ? `Doctor: ${input.doctor_name}` : '',
          `DPDP Consent: YES`,
        ]
          .filter(Boolean)
          .join(' | '),
        status: 'Scheduled' as const,
        source: input.source,
      };
      const v3Res = await admin.from('appointments').insert(v3Payload).select().single();
      appt = v3Res.data;
      error = v3Res.error;
    }

    // Graceful fallback to v2 payload if upgrade_v3.sql hasn't been run yet
    if (error && (error.message.includes('column') || error.message.includes('appointments_source_check'))) {
      const metaParts = [
        `Ref: ${bookingRef}`,
        `Token: ${tokenNumber}`,
        `Mode: ${input.visit_mode === 'online' ? 'Video/Call' : 'In-Clinic'}`,
        input.doctor_name ? `Dr: ${input.doctor_name}` : '',
        input.priority === 'urgent' ? 'URGENT' : '',
        input.patient_age ? `Age: ${input.patient_age}` : '',
        input.patient_gender || '',
        `DPDP Consent: YES`,
      ].filter(Boolean);

      const fallbackRes = await admin
        .from('appointments')
        .insert({
          clinic_id: clinic.id,
          patient_name: input.patient_name,
          phone: input.phone,
          email: input.email || '',
          appointment_date: input.appointment_date,
          appointment_time: input.appointment_time,
          reason: combinedReason || 'Consultation',
          notes: metaParts.join(' | '),
          status: 'Scheduled',
          source: 'public_booking',
        })
        .select()
        .single();

      appt = fallbackRes.data;
      error = fallbackRes.error;
    }

    if (error || !appt) {
      return NextResponse.json({ error: error?.message || 'Could not save appointment' }, { status: 500 });
    }

    const finalRef = getBookingRef(appt.id, appt.booking_ref || bookingRef);
    const channelLabel =
      input.source === 'whatsapp_booking'
        ? 'WhatsApp Booking'
        : input.source === 'email_booking'
        ? 'Email Booking'
        : 'Online Portal';

    await admin.from('activity_logs').insert({
      clinic_id: clinic.id,
      action:
        input.source === 'whatsapp_booking'
          ? 'WHATSAPP_BOOKING'
          : input.source === 'email_booking'
          ? 'EMAIL_BOOKING'
          : 'PUBLIC_BOOKING',
      appointment_id: appt.id,
      details: `${input.patient_name} booked via ${channelLabel} (${finalRef}, ${tokenNumber})${
        input.doctor_name ? ` • ${input.doctor_name}` : ''
      } for ${input.appointment_date} ${input.appointment_time} [Consent Verified]`,
    });

    if (input.email) {
      await sendEmail({
        to: input.email,
        subject: `[${clinic.name}] Appointment Request Received (${finalRef} / ${tokenNumber}) — ${input.appointment_date}`,
        html: buildStatusEmailHtml(
          clinic,
          { ...appt, booking_ref: finalRef, token_number: tokenNumber },
          'Booking Received'
        ),
      });
    }

    await sendEmail({
      to: clinic.doctor_email,
      cc: clinic.assistant_email || undefined,
      subject: `[${clinic.name}] New ${channelLabel}: ${input.patient_name} (${tokenNumber})`,
      html: buildDoctorNewBookingEmailHtml(clinic, {
        ...appt,
        booking_ref: finalRef,
        token_number: tokenNumber,
      }),
    });

    const appUrl = getAppUrl();
    const modeLabel = input.visit_mode === 'online' ? 'Online / Video Consultation' : 'In-Clinic Visit';
    const waText = [
      `Namaste ${clinic.name},`,
      `Maine appointment book kiya hai:`,
      `• Ref: ${finalRef} | Token: ${tokenNumber}`,
      input.department_name ? `• Dept: ${input.department_name}` : '',
      input.doctor_name ? `• Doctor: ${input.doctor_name}` : '',
      `• Patient: ${input.patient_name}`,
      `• Phone: ${input.phone}`,
      `• Date: ${input.appointment_date}`,
      `• Time: ${formatTime12h(input.appointment_time)}`,
      `• Mode: ${modeLabel}`,
      input.service_name ? `• Service: ${input.service_name}` : '',
      input.reason ? `• Problem: ${input.reason}` : '',
      input.priority === 'urgent' ? `• Priority: URGENT` : '',
      ``,
      `Please confirm my slot. Thank you!`,
    ]
      .filter(Boolean)
      .join('\n');

    const clinicWaNumber = clinic.whatsapp_number || clinic.phone || '';
    const whatsappUrl = clinicWaNumber ? buildWhatsAppLink(clinicWaNumber, waText) : '';
    const googleCalendarUrl = buildGoogleCalendarUrl({
      title: `Appointment: ${clinic.name} (${input.doctor_name || clinic.doctor_name})`,
      date: appt.appointment_date,
      time: appt.appointment_time,
      durationMins: clinic.slot_duration || 30,
      details: `Booking Ref: ${finalRef}\nToken: ${tokenNumber}\nMode: ${modeLabel}\nReason: ${combinedReason || 'Consultation'}`,
      location: input.visit_mode === 'online' ? 'Online / Video Call' : clinic.address || clinic.name,
    });

    return NextResponse.json({
      ok: true,
      appointment: {
        id: appt.id,
        booking_ref: finalRef,
        token_number: tokenNumber,
        department_name: input.department_name || '',
        doctor_name: input.doctor_name || clinic.doctor_name,
        date: appt.appointment_date,
        time: appt.appointment_time,
        visit_mode: input.visit_mode,
        service_name: input.service_name,
        status: appt.status,
        action_token: appt.action_token,
      },
      whatsappUrl,
      googleCalendarUrl,
      manageUrl: `${appUrl}/my-appointments?ref=${encodeURIComponent(finalRef)}`,
      rescheduleUrl: `${appUrl}/action?id=${encodeURIComponent(appt.id)}&token=${encodeURIComponent(appt.action_token)}&action=reschedule&by=patient`,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
