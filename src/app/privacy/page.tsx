import Link from 'next/link';
import { FileLock2, Mail, ShieldCheck } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />

      <section className="hero-mesh py-12 text-white">
        <div className="mx-auto max-w-4xl px-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/25 px-3 py-1 text-xs font-bold text-indigo-100 ring-1 ring-indigo-300/30">
            <FileLock2 className="h-3.5 w-3.5" /> Aligned with DPDP Act 2023 (India)
          </span>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Privacy Policy</h1>
          <p className="mt-2 text-sm text-slate-200">
            Effective Date: December 2026 • Applicable to Patients, Doctors, Clinics &amp; Multi-Specialty Hospitals
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs space-y-7 text-sm leading-relaxed text-slate-700">
          <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">
            <strong className="inline-flex items-center gap-1.5 font-extrabold">
              <ShieldCheck className="h-4 w-4 text-teal-700" /> Simple Summary:
            </strong>{' '}
            We never sell your personal data. Your appointment information is shared securely only with the specific hospital or clinic where you choose to book.
          </div>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">1. Information We Collect</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
              <li>
                <strong>Patient Booking Details:</strong> Full name, mobile/WhatsApp number, optional email address, optional age/gender, chosen department/doctor, preferred date &amp; time, visit mode (In-Clinic or Video/Phone), priority, and short reason for visit.
              </li>
              <li>
                <strong>Consent Metadata:</strong> Timestamp and confirmation of your consent to our Privacy Policy &amp; communication updates when submitting a booking.
              </li>
              <li>
                <strong>Hospital / Clinic Staff Data:</strong> Organization name, doctor profiles, clinic timings, email addresses, login credentials (hashed by Supabase Auth), and audit logs.
              </li>
              <li>
                <strong>Optional Photo Scan (OCR):</strong> When clinic staff uploads a paper register or prescription photo for AI scanning, the image is processed solely to extract structured appointment fields.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">2. How We Use Your Data</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
              <li>Appointment slot scheduling, double-booking prevention, and OPD queue token generation.</li>
              <li>Sending booking confirmations, reschedule/cancel links, and follow-up reminders via Email and opt-in WhatsApp links.</li>
              <li>Providing doctors and reception teams with daily schedule digests and missed-visit recovery alerts.</li>
              <li>Fraud/spam prevention, security auditing, and service reliability monitoring.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">3. Multi-Tenant Data Isolation</h2>
            <p className="mt-2 text-xs sm:text-sm">
              Every clinic and hospital operates inside its own isolated database workspace enforced by PostgreSQL Row Level Security (RLS). Bookings placed with Clinic A are never visible to Clinic B.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">4. Trusted Service Providers (Sub-Processors)</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
              <li><strong>Supabase:</strong> Encrypted database storage, Row Level Security &amp; authentication.</li>
              <li><strong>Resend:</strong> Transactional booking confirmations, doctor digests &amp; reminders via email.</li>
              <li><strong>WhatsApp (wa.me):</strong> Patient-initiated WhatsApp message links directly to the chosen hospital/clinic.</li>
              <li><strong>Google Gemini AI (Optional Staff OCR):</strong> Used only when clinic staff scans a register/prescription photo.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">5. Your Rights (DPDP Act 2023)</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
              <li><strong>Access &amp; Review:</strong> View your bookings anytime on the <Link href="/my-appointments" className="font-bold text-teal-700 underline">My Appointments</Link> portal.</li>
              <li><strong>Correction &amp; Rescheduling:</strong> Update visit dates/times via self-service links or request corrections at the clinic desk.</li>
              <li><strong>Withdrawal / Cancellation:</strong> Cancel appointments or withdraw communication consent at any time.</li>
              <li><strong>Erasure / Deletion:</strong> Request deletion of your personal records through the concerned hospital/clinic administrator.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">6. Data Retention &amp; Security</h2>
            <p className="mt-2 text-xs sm:text-sm">
              Records are retained only as long as necessary for appointment fulfillment, follow-up care, or applicable healthcare compliance laws. All data is protected by HTTPS/TLS encryption, strict security headers, rate limiting, cryptographic action tokens, and audit logging. View technical details in our <Link href="/security" className="font-bold text-teal-700 underline">Security Center</Link>.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-base font-extrabold text-slate-900 inline-flex items-center gap-2">
              <Mail className="h-4 w-4 text-teal-700" /> Grievance &amp; Privacy Contact
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-600">
              For data privacy, correction, or deletion requests, please contact the hospital or clinic where you booked, or reach out to the platform operator / Grievance Officer with your registered mobile number and Booking Ref (CF-XXXXXX).
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
