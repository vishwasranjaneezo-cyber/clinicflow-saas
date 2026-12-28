import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getBookingRef, normalizePhoneDigits, phonesMatch } from '@/lib/utils';

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`my-appts:${ip}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Bahut zyada lookup requests. Security ke liye ${rl.resetInSec}s baad try karein.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const phoneInput = String(body.phone || '').trim();
    const emailInput = String(body.email || '').trim().toLowerCase();
    const refInput = String(body.booking_ref || '').trim().toUpperCase();

    const phoneDigits = normalizePhoneDigits(phoneInput);
    const hasPhone = phoneDigits.length >= 7;
    const hasEmail = emailInput.includes('@');
    const hasRef = refInput.length >= 4;

    if (!hasPhone && !hasEmail) {
      return NextResponse.json(
        { error: 'Kripya apna registered Mobile Number ya Email enter karein.' },
        { status: 400 }
      );
    }

    const admin = createAdminSupabase();

    let query = admin
      .from('appointments')
      .select('*')
      .order('appointment_date', { ascending: false })
      .order('appointment_time', { ascending: false })
      .limit(120);

    if (hasPhone) {
      const tail = phoneDigits.slice(-6);
      query = query.ilike('phone', `%${tail}%`);
    } else if (hasEmail) {
      query = query.ilike('email', emailInput);
    }

    const { data: candidates, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const matched = (candidates || []).filter((a) => {
      const ref = getBookingRef(a.id, a.booking_ref);
      const phoneOk = !hasPhone || phonesMatch(a.phone || '', phoneInput);
      const emailOk = !hasEmail || (a.email || '').trim().toLowerCase() === emailInput;
      const refOk = !hasRef || ref === refInput || ref.endsWith(refInput.replace(/^CF-/, ''));
      return phoneOk && emailOk && refOk;
    });

    if (matched.length === 0) {
      return NextResponse.json({ appointments: [] });
    }

    const clinicIds = Array.from(new Set(matched.map((a) => a.clinic_id)));
    const { data: clinics } = await admin
      .from('clinics')
      .select(
        'id, name, slug, doctor_name, phone, address, gmb_review_link, slot_duration, whatsapp_number, consultation_fee'
      )
      .in('id', clinicIds);

    const clinicMap: Record<string, (typeof clinics extends Array<infer T> | null ? T : never)> = {};
    (clinics || []).forEach((c) => {
      clinicMap[c.id] = c;
    });

    return NextResponse.json({
      appointments: matched.map((a) => {
        const c = clinicMap[a.clinic_id];
        return {
          id: a.id,
          clinic_id: a.clinic_id,
          booking_ref: getBookingRef(a.id, a.booking_ref),
          token_number: a.token_number || '',
          department_name: a.department_name || '',
          doctor_name: a.doctor_name || c?.doctor_name || '',
          patient_name: a.patient_name,
          appointment_date: a.appointment_date,
          appointment_time: a.appointment_time,
          status: a.status,
          reason: a.reason,
          service_name: a.service_name || '',
          visit_mode: a.visit_mode || 'in_clinic',
          priority: a.priority || 'normal',
          source: a.source,
          action_token: a.action_token,
          clinic: c
            ? {
                name: c.name,
                slug: c.slug,
                doctor_name: c.doctor_name,
                phone: c.phone || '',
                whatsapp_number: (c as { whatsapp_number?: string }).whatsapp_number || c.phone || '',
                address: c.address || '',
                gmb_review_link: c.gmb_review_link || '',
                slot_duration: (c as { slot_duration?: number }).slot_duration || 30,
                consultation_fee: c.consultation_fee ?? 500,
              }
            : null,
        };
      }),
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
