import { Appointment, Clinic } from './types';
import { escapeHtml, getAppUrl } from './utils';

interface SendEmailInput {
  to: string | string[];
  cc?: string | string[];
  subject: string;
  html: string;
}

export async function sendEmail({ to, cc, subject, html }: SendEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'ClinicFlow <onboarding@resend.dev>';

  if (!apiKey || apiKey.includes('YOUR_RESEND')) {
    return { ok: false, skipped: true, error: 'RESEND_API_KEY not configured' };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: Array.isArray(to) ? to : [to],
      ...(cc ? { cc: Array.isArray(cc) ? cc : [cc] } : {}),
      subject,
      html,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    return { ok: false, error: `Resend error (${res.status}): ${errText.slice(0, 200)}` };
  }

  return { ok: true };
}

function actionBtn(href: string, label: string, bg: string): string {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;margin:2px 6px 4px 0;padding:7px 12px;background:${bg};color:#fff;text-decoration:none;border-radius:6px;font-size:12px;font-weight:700;">${escapeHtml(label)}</a>`;
}

export function buildDoctorDigestHtml(
  clinic: Clinic,
  today: string,
  todayList: Appointment[],
  followUpsDue: Appointment[]
): string {
  const appUrl = getAppUrl();

  const rowsHtml =
    todayList.length === 0
      ? '<p style="color:#64748b;font-size:14px;">Aaj koi scheduled appointment nahi hai.</p>'
      : todayList
          .map((a) => {
            const base = `${appUrl}/api/appointments/action?id=${encodeURIComponent(a.id)}&token=${encodeURIComponent(a.action_token)}`;
            const formBase = `${appUrl}/action?id=${encodeURIComponent(a.id)}&token=${encodeURIComponent(a.action_token)}`;
            return `
              <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:10px;background:#fff;">
                <div style="font-size:15px;font-weight:700;color:#0f172a;">${escapeHtml(a.appointment_time)} — ${escapeHtml(a.patient_name)}</div>
                <div style="font-size:13px;color:#475569;margin:4px 0 10px;">
                  Phone: ${escapeHtml(a.phone || '-')} | Reason: ${escapeHtml(a.reason || 'Consultation')} | Status: <b>${escapeHtml(a.status)}</b>
                </div>
                <div>
                  ${actionBtn(`${base}&action=confirm`, 'Confirm', '#0f766e')}
                  ${actionBtn(`${formBase}&action=reschedule`, 'Reschedule', '#2563eb')}
                  ${actionBtn(`${formBase}&action=postpone`, 'Postpone', '#7c3aed')}
                  ${actionBtn(`${base}&action=cancel`, 'Cancel', '#dc2626')}
                  ${actionBtn(`${base}&action=complete`, 'Done', '#16a34a')}
                </div>
              </div>
            `;
          })
          .join('');

  const followUpHtml =
    followUpsDue.length === 0
      ? ''
      : `
        <h3 style="color:#b45309;margin:20px 0 8px;">Follow-Ups Due / Overdue (${followUpsDue.length})</h3>
        <ul style="padding-left:18px;color:#334155;font-size:13px;line-height:1.6;">
          ${followUpsDue
            .map(
              (f) =>
                `<li><b>${escapeHtml(f.patient_name)}</b> (${escapeHtml(f.phone || '-')}) — Due: ${escapeHtml(f.follow_up_due_date)} (Last visit: ${escapeHtml(f.appointment_date)})</li>`
            )
            .join('')}
        </ul>
      `;

  return `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;padding:18px;background:#f8fafc;border-radius:12px;">
      <h2 style="color:#0f766e;margin:0 0 4px;">${escapeHtml(clinic.name)} — Daily Schedule</h2>
      <p style="color:#475569;margin:0 0 16px;font-size:13px;">Namaste ${escapeHtml(clinic.doctor_name)}, aaj (${escapeHtml(today)}) ke <b>${todayList.length}</b> appointments:</p>
      ${rowsHtml}
      ${followUpHtml}
      <p style="margin-top:20px;font-size:12px;color:#64748b;">
        Dashboard open karein: <a href="${escapeHtml(appUrl)}/dashboard" style="color:#0f766e;font-weight:bold;">Open Clinic Dashboard</a>
      </p>
    </div>
  `;
}

export function buildFollowUpEmailHtml(clinic: Clinic, appt: Appointment): string {
  const appUrl = getAppUrl();
  const bookUrl = `${appUrl}/book/${encodeURIComponent(clinic.slug)}`;
  const daysText = appt.follow_up_days ? `${appt.follow_up_days} days` : 'follow-up';

  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;padding:18px;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="color:#b45309;margin-top:0;">Follow-Up Reminder</h2>
      <p style="color:#334155;font-size:14px;line-height:1.6;">Namaste <b>${escapeHtml(appt.patient_name)}</b>,</p>
      <p style="color:#334155;font-size:14px;line-height:1.6;">
        Aapki consultation <b>${escapeHtml(appt.appointment_date)}</b> ko <b>${escapeHtml(clinic.name)}</b> me hui thi aur doctor ne <b>${escapeHtml(daysText)} ka follow-up</b> bataya tha.
      </p>
      <p style="color:#334155;font-size:14px;line-height:1.6;">
        Humare record ke hisaab se aap abhi tak follow-up ke liye visit nahi kar paye hain. Aapki health ke liye time par checkup zaroori hai.
      </p>
      <p style="margin:20px 0;">
        <a href="${escapeHtml(bookUrl)}" style="background:#0f766e;color:#fff;padding:11px 18px;border-radius:8px;text-decoration:none;font-weight:700;">Appointment Book / Reschedule Karein</a>
      </p>
      <p style="color:#0f172a;font-size:13px;">
        ${clinic.phone ? `Call / WhatsApp: <b>${escapeHtml(clinic.phone)}</b><br>` : ''}
        ${clinic.address ? `Address: ${escapeHtml(clinic.address)}` : ''}
      </p>
      <p style="font-size:12px;color:#64748b;margin-top:16px;">— ${escapeHtml(clinic.doctor_name)}, ${escapeHtml(clinic.name)}</p>
    </div>
  `;
}

export function buildNoShowEmailHtml(clinic: Clinic, appt: Appointment): string {
  const appUrl = getAppUrl();
  const bookUrl = `${appUrl}/book/${encodeURIComponent(clinic.slug)}`;

  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;padding:18px;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="color:#2563eb;margin-top:0;">We Missed You Today!</h2>
      <p style="color:#334155;font-size:14px;line-height:1.6;">Namaste <b>${escapeHtml(appt.patient_name)}</b>,</p>
      <p style="color:#334155;font-size:14px;line-height:1.6;">
        Aapka appointment <b>${escapeHtml(appt.appointment_date)} (${escapeHtml(appt.appointment_time)})</b> ko <b>${escapeHtml(clinic.name)}</b> me scheduled tha, lekin aap visit nahi kar paye.
      </p>
      <p style="color:#334155;font-size:14px;line-height:1.6;">
        Koi baat nahi — aap apni suvidha ke hisaab se naya slot 1 click me book kar sakte hain:
      </p>
      <p style="margin:20px 0;">
        <a href="${escapeHtml(bookUrl)}" style="background:#0f766e;color:#fff;padding:11px 18px;border-radius:8px;text-decoration:none;font-weight:700;">Reschedule Appointment</a>
      </p>
      <p style="color:#0f172a;font-size:13px;">
        ${clinic.phone ? `Call / WhatsApp: <b>${escapeHtml(clinic.phone)}</b><br>` : ''}
        ${clinic.address ? `Address: ${escapeHtml(clinic.address)}` : ''}
      </p>
      <p style="font-size:12px;color:#64748b;margin-top:16px;">— ${escapeHtml(clinic.doctor_name)}, ${escapeHtml(clinic.name)}</p>
    </div>
  `;
}

export function buildStatusEmailHtml(clinic: Clinic, appt: Appointment, label: string): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;padding:18px;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="color:#0f766e;margin-top:0;">${escapeHtml(clinic.name)} — ${escapeHtml(label)}</h2>
      <p style="color:#334155;font-size:14px;">Namaste <b>${escapeHtml(appt.patient_name)}</b>,</p>
      <div style="background:#f1f5f9;padding:12px;border-radius:8px;font-size:14px;color:#0f172a;line-height:1.6;">
        <b>Status:</b> ${escapeHtml(appt.status)}<br>
        <b>Date:</b> ${escapeHtml(appt.appointment_date)}<br>
        <b>Time:</b> ${escapeHtml(appt.appointment_time)}<br>
        ${clinic.phone ? `<b>Clinic Phone:</b> ${escapeHtml(clinic.phone)}<br>` : ''}
        ${clinic.address ? `<b>Address:</b> ${escapeHtml(clinic.address)}` : ''}
      </div>
      <p style="font-size:12px;color:#64748b;margin-top:14px;">Kisi bhi change ke liye clinic par call ya reply karein.</p>
    </div>
  `;
}

export function buildReviewEmailHtml(clinic: Clinic, appt: Appointment): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;padding:18px;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="color:#0f766e;margin-top:0;">Thank You, ${escapeHtml(appt.patient_name)}!</h2>
      <p style="color:#334155;font-size:14px;line-height:1.6;">
        ${escapeHtml(clinic.name)} visit karne ke liye dhanyavaad. Agar aapka experience accha raha, toh please 30 seconds nikal kar hume Google par review dein:
      </p>
      <p style="margin:20px 0;">
        <a href="${escapeHtml(clinic.gmb_review_link)}" style="background:#0f766e;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">Give a Google Review</a>
      </p>
      <p style="font-size:12px;color:#64748b;">— ${escapeHtml(clinic.doctor_name)}, ${escapeHtml(clinic.name)}</p>
    </div>
  `;
}

export interface MonthlyRoiStats {
  monthLabel: string;
  totalAppointments: number;
  completedVisits: number;
  gmbBookings: number;
  ocrEntries: number;
  recoveredFollowUps: number;
  reviewsSent: number;
  consultationFee: number;
  estimatedRevenue: number;
}

export function buildMonthlyRoiEmailHtml(clinic: Clinic, stats: MonthlyRoiStats): string {
  const appUrl = getAppUrl();
  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;background:#f8fafc;border-radius:14px;">
      <div style="background:#0f766e;color:#fff;padding:18px 20px;border-radius:12px;">
        <div style="font-size:12px;opacity:0.85;text-transform:uppercase;letter-spacing:0.6px;">Monthly Growth &amp; ROI Report</div>
        <h2 style="margin:4px 0 0;font-size:22px;">${escapeHtml(clinic.name)} — ${escapeHtml(stats.monthLabel)}</h2>
      </div>
      <div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px;margin-top:14px;">
        <p style="margin:0 0 14px;color:#334155;font-size:14px;">Namaste <b>${escapeHtml(clinic.doctor_name)}</b>, yeh raha aapke clinic ka <b>${escapeHtml(stats.monthLabel)}</b> ka performance snapshot:</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;color:#475569;">Total Appointments</td>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:700;color:#0f172a;">${stats.totalAppointments}</td>
          </tr>
          <tr>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;color:#475569;">Completed Visits</td>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:700;color:#059669;">${stats.completedVisits}</td>
          </tr>
          <tr>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;color:#475569;">Direct GMB Online Bookings</td>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:700;color:#2563eb;">${stats.gmbBookings}</td>
          </tr>
          <tr>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;color:#475569;">Recovered Follow-Ups</td>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:700;color:#d97706;">${stats.recoveredFollowUps}</td>
          </tr>
          <tr>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;color:#475569;">AI Photo Scans Used</td>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:700;color:#7c3aed;">${stats.ocrEntries}</td>
          </tr>
          <tr>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;color:#475569;">Google Review Requests Sent</td>
            <td style="padding:10px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:700;color:#0f766e;">${stats.reviewsSent}</td>
          </tr>
        </table>
        <div style="margin-top:16px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:14px;text-align:center;">
          <div style="font-size:12px;color:#065f46;font-weight:700;text-transform:uppercase;">Estimated Revenue Impact</div>
          <div style="font-size:28px;font-weight:800;color:#047857;margin-top:4px;">₹${stats.estimatedRevenue.toLocaleString('en-IN')}</div>
          <div style="font-size:11px;color:#065f46;margin-top:2px;">Based on ₹${stats.consultationFee}/visit × (${stats.completedVisits} completed + ${stats.recoveredFollowUps} recovered)</div>
        </div>
        <p style="margin:18px 0 0;text-align:center;">
          <a href="${escapeHtml(appUrl)}/dashboard" style="background:#0f766e;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700;font-size:13px;">Open Full Dashboard</a>
        </p>
      </div>
      <p style="margin-top:14px;text-align:center;font-size:11px;color:#64748b;">Powered by ClinicFlow • SEO &amp; GMB Automation</p>
    </div>
  `;
}
