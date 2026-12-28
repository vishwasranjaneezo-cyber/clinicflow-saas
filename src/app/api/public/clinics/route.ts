import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { parseServicesList } from '@/lib/utils';

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`clinics:${ip}`, 60, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Too many requests. Please wait ${rl.resetInSec}s.` },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const typeFilter = (searchParams.get('type') || '').trim().toLowerCase();
  const modeFilter = (searchParams.get('mode') || '').trim().toLowerCase();

  try {
    const admin = createAdminSupabase();
    const { data: rows, error } = await admin
      .from('clinics')
      .select('*')
      .eq('active', true)
      .order('name', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Safely fetch departments & doctors counts if v4 tables exist
    const deptMap: Record<string, string[]> = {};
    const doctorCountMap: Record<string, number> = {};
    try {
      const [{ data: depts }, { data: docs }] = await Promise.all([
        admin.from('departments').select('clinic_id, name').eq('active', true),
        admin.from('doctors').select('clinic_id').eq('active', true),
      ]);
      (depts || []).forEach((d) => {
        if (!deptMap[d.clinic_id]) deptMap[d.clinic_id] = [];
        deptMap[d.clinic_id].push(d.name);
      });
      (docs || []).forEach((d) => {
        doctorCountMap[d.clinic_id] = (doctorCountMap[d.clinic_id] || 0) + 1;
      });
    } catch {
      // upgrade_v4.sql not run yet — continue gracefully
    }

    const clinics = (rows || [])
      .map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        doctor_name: c.doctor_name,
        organization_type: c.organization_type || 'clinic',
        city: c.city || '',
        accreditation: c.accreditation || '',
        emergency_phone: c.emergency_phone || '',
        total_beds: c.total_beds || 0,
        parking_available: Boolean(c.parking_available),
        ambulance_available: Boolean(c.ambulance_available),
        insurance_accepted: Boolean(c.insurance_accepted),
        languages_spoken: c.languages_spoken || 'English, Hindi',
        brand_color: c.brand_color || 'teal',
        specialty: c.specialty || 'General Physician & Clinic',
        bio: c.bio || '',
        phone: c.phone || '',
        whatsapp_number: c.whatsapp_number || c.phone || '',
        contact_email: c.allow_email_booking === false ? '' : c.doctor_email || '',
        address: c.address || '',
        consultation_fee: c.consultation_fee ?? 500,
        open_time: c.open_time || '09:30',
        close_time: c.close_time || '20:00',
        slot_duration: c.slot_duration || 30,
        closed_days: c.closed_days ?? 'Sun',
        services: parseServicesList(c.services_list),
        departments: deptMap[c.id] || [],
        doctors_count: doctorCountMap[c.id] || 1,
        allow_online_consultation: c.allow_online_consultation !== false,
        allow_whatsapp_booking: c.allow_whatsapp_booking !== false,
        allow_email_booking: c.allow_email_booking !== false,
        gmb_review_link: c.gmb_review_link || '',
      }))
      .filter((c) => {
        if (typeFilter && c.organization_type !== typeFilter) return false;
        if (modeFilter === 'online' && !c.allow_online_consultation) return false;
        if (modeFilter === 'emergency' && !c.emergency_phone && !c.ambulance_available) return false;
        if (!q) return true;
        return `${c.name} ${c.doctor_name} ${c.specialty} ${c.city} ${c.address} ${c.accreditation} ${c.departments.join(' ')} ${c.services.join(' ')}`
          .toLowerCase()
          .includes(q);
      });

    return NextResponse.json({ clinics });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
