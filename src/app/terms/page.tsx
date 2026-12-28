import Link from 'next/link';
import { AlertTriangle, FileText } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />

      <section className="hero-mesh py-12 text-white">
        <div className="mx-auto max-w-4xl px-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/25 px-3 py-1 text-xs font-bold text-teal-100 ring-1 ring-teal-300/30">
            <FileText className="h-3.5 w-3.5" /> Usage Guidelines &amp; Legal Notice
          </span>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Terms of Service</h1>
          <p className="mt-2 text-sm text-slate-200">
            Last Updated: December 2026 • ClinicFlow Pro Hospitals &amp; Clinics Platform
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs space-y-6 text-sm leading-relaxed text-slate-700">
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <strong>Medical Emergency Disclaimer:</strong> ClinicFlow Pro is strictly an appointment scheduling and communication management platform. It does not provide medical diagnosis, prescriptions, or emergency care. In an emergency, call <strong>108 / 112</strong> or visit the nearest hospital emergency department immediately.
            </div>
          </div>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">1. Platform Role</h2>
            <p className="mt-2 text-xs sm:text-sm">
              ClinicFlow Pro provides hospitals, clinics, polyclinics, and diagnostic centers with software tools to manage appointment bookings, OPD tokens, follow-up reminders, and review requests. All clinical consultations and treatments remain the sole responsibility of the treating doctor and facility.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">2. Appointment Booking &amp; Confirmation</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
              <li>Final confirmation of Online, WhatsApp, or Email booking requests is provided by the concerned hospital/clinic staff.</li>
              <li>Appointment times may be rescheduled or cancelled due to doctor emergencies, surgeries, or OPD delays.</li>
              <li>Patients must provide accurate contact information; fake or spam requests may be rate-limited or blocked.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">3. Cancellation &amp; Rescheduling</h2>
            <p className="mt-2 text-xs sm:text-sm">
              You may reschedule or cancel your booking anytime prior to your visit using the confirmation email links or the <Link href="/my-appointments" className="font-bold text-teal-700 underline">My Appointments</Link> portal. Fee refunds and policies are governed directly by the concerned clinic or hospital.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">4. Hospital &amp; Clinic Staff Responsibilities</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
              <li>Keep staff login credentials confidential and never share accounts across unauthorized personnel.</li>
              <li>Maintain accurate clinic timings, emergency numbers, doctor qualifications, and consultation fees.</li>
              <li>Use patient data strictly for legitimate healthcare delivery and appointment communication.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">5. Privacy &amp; Security</h2>
            <p className="mt-2 text-xs sm:text-sm">
              By using this platform, you agree to our <Link href="/privacy" className="font-bold text-teal-700 underline">Privacy Policy</Link> and <Link href="/security" className="font-bold text-teal-700 underline">Security Practices</Link>.
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
