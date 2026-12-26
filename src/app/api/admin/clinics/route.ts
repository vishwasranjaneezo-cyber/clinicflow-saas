import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase } from '@/lib/supabase/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { slugifyClinic } from '@/lib/utils';

const createClinicSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().optional(),
  doctor_name: z.string().min(2).max(100),
  doctor_email: z.string().email(),
  doctor_password: z.string().min(6).max(100).optional().or(z.literal('')),
  assistant_email: z.string().email().optional().or(z.literal('')),
  assistant_password: z.string().min(6).max(100).optional().or(z.literal('')),
  phone: z.string().max(30).optional().default(''),
  address: z.string().max(300).optional().default(''),
  gmb_review_link: z.string().max(500).optional().default(''),
  digest_hour: z.coerce.number().int().min(0).max(23).optional().default(8),
});

async function requireSuperAdmin() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'super_admin') {
    return { error: NextResponse.json({ error: 'Forbidden: Super Admin only' }, { status: 403 }) };
  }
  return { user };
}

export async function GET() {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  try {
    const admin = createAdminSupabase();
    const { data: clinics, error } = await admin
      .from('clinics')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const { data: counts } = await admin
      .from('appointments')
      .select('clinic_id, status');

    const statsMap: Record<string, { total: number; completed: number }> = {};
    (counts || []).forEach((row) => {
      if (!statsMap[row.clinic_id]) statsMap[row.clinic_id] = { total: 0, completed: 0 };
      statsMap[row.clinic_id].total++;
      if (row.status === 'Completed') statsMap[row.clinic_id].completed++;
    });

    return NextResponse.json({
      clinics: (clinics || []).map((c) => ({
        ...c,
        total_appointments: statsMap[c.id]?.total || 0,
        completed_appointments: statsMap[c.id]?.completed || 0,
      })),
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createClinicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid input' }, { status: 400 });
    }

    const input = parsed.data;
    const admin = createAdminSupabase();
    const baseSlug = slugifyClinic(input.slug || input.name) || 'clinic';
    const slug = `${baseSlug}-${Math.floor(Math.random() * 900 + 100)}`;

    const { data: clinic, error: clinicErr } = await admin
      .from('clinics')
      .insert({
        name: input.name,
        slug: input.slug ? slugifyClinic(input.slug) : baseSlug,
        doctor_name: input.doctor_name,
        doctor_email: input.doctor_email,
        assistant_email: input.assistant_email || '',
        phone: input.phone || '',
        address: input.address || '',
        gmb_review_link: input.gmb_review_link || '',
        digest_hour: input.digest_hour,
      })
      .select()
      .single();

    let finalClinic = clinic;
    if (clinicErr && clinicErr.code === '23505') {
      const retry = await admin
        .from('clinics')
        .insert({
          name: input.name,
          slug,
          doctor_name: input.doctor_name,
          doctor_email: input.doctor_email,
          assistant_email: input.assistant_email || '',
          phone: input.phone || '',
          address: input.address || '',
          gmb_review_link: input.gmb_review_link || '',
          digest_hour: input.digest_hour,
        })
        .select()
        .single();
      if (retry.error) return NextResponse.json({ error: retry.error.message }, { status: 500 });
      finalClinic = retry.data;
    } else if (clinicErr) {
      return NextResponse.json({ error: clinicErr.message }, { status: 500 });
    }

    const createdUsers: string[] = [];
    const warnings: string[] = [];

    if (finalClinic && input.doctor_password) {
      const { data: docAuth, error: docErr } = await admin.auth.admin.createUser({
        email: input.doctor_email,
        password: input.doctor_password,
        email_confirm: true,
      });
      if (docErr) {
        warnings.push(`Doctor user: ${docErr.message}`);
      } else if (docAuth.user) {
        await admin.from('profiles').insert({
          id: docAuth.user.id,
          email: input.doctor_email,
          full_name: input.doctor_name,
          role: 'doctor',
          clinic_id: finalClinic.id,
        });
        createdUsers.push(`Doctor login created: ${input.doctor_email}`);
      }
    }

    if (finalClinic && input.assistant_email && input.assistant_password) {
      const { data: asstAuth, error: asstErr } = await admin.auth.admin.createUser({
        email: input.assistant_email,
        password: input.assistant_password,
        email_confirm: true,
      });
      if (asstErr) {
        warnings.push(`Assistant user: ${asstErr.message}`);
      } else if (asstAuth.user) {
        await admin.from('profiles').insert({
          id: asstAuth.user.id,
          email: input.assistant_email,
          full_name: `${input.name} Assistant`,
          role: 'assistant',
          clinic_id: finalClinic.id,
        });
        createdUsers.push(`Assistant login created: ${input.assistant_email}`);
      }
    }

    return NextResponse.json({ ok: true, clinic: finalClinic, createdUsers, warnings });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
