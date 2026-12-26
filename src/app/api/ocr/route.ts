import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { getTodayIST } from '@/lib/utils';

export async function POST(req: Request) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes('YOUR_GEMINI')) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY server environment variable set nahi hai.' },
      { status: 400 }
    );
  }

  try {
    const { base64Data, mimeType } = await req.json();
    if (!base64Data) {
      return NextResponse.json({ error: 'Image data missing.' }, { status: 400 });
    }

    const today = getTodayIST();
    const prompt = [
      'You are reading a photo of a clinic appointment register, prescription, or patient slip.',
      `Today date is ${today}.`,
      'Extract details and return ONLY valid JSON with these exact keys (use empty string "" if missing):',
      'patientName, phone, email, appointmentDate (YYYY-MM-DD), appointmentTime (HH:MM 24h), reason, followUpDays (number or ""), notes.',
      'If the image mentions "after 15 days" or "15d follow up" or "review after 2 weeks", set followUpDays to 15 or 14 accordingly.',
    ].join('\n');

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType || 'image/jpeg',
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
      }
    );

    if (!res.ok) {
      const txt = await res.text();
      return NextResponse.json(
        { error: `Gemini API error (${res.status}): ${txt.slice(0, 180)}` },
        { status: 500 }
      );
    }

    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText) {
      return NextResponse.json({ error: 'AI photo se details read nahi kar paya.' }, { status: 422 });
    }

    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const data = JSON.parse(cleaned);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
