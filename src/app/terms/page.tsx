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
              <strong>Medical Emergency Disclaimer:</strong> ClinicFlow Pro sirf appointment scheduling aur communication management platform hai. Yeh medical diagnosis, prescription ya emergency care provide nahi karta. Emergency me turant <strong>108 / 112</strong> call karein ya nearest hospital emergency room jayein.
            </div>
          </div>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">1. Platform Role</h2>
            <p className="mt-2 text-xs sm:text-sm">
              ClinicFlow Pro hospitals, clinics, polyclinics aur diagnostic centers ko appointment booking, OPD token management, follow-up reminders aur review links manage karne ki software facility deta hai. Har medical consultation aur treatment ki zimmedari strictly concerned doctor aur hospital ki hoti hai.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">2. Appointment Booking &amp; Confirmation</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
              <li>Online, WhatsApp ya Email booking request bhejne ke baad final confirmation hospital/clinic staff dwara di jaati hai.</li>
              <li>Doctor ki emergency surgery, leave ya OPD delay ke kaaran appointment reschedule ya cancel ho sakta hai.</li>
              <li>Patients ko sahi naam, mobile number aur booking details dena zaroori hai; fake ya spam bookings rate-limiting aur block ki ja sakti hain.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">3. Cancellation &amp; Rescheduling</h2>
            <p className="mt-2 text-xs sm:text-sm">
              Aap apne appointment ko Email confirmation link ya <Link href="/my-appointments" className="font-bold text-teal-700 underline">My Appointments</Link> portal se visit se pehle kabhi bhi reschedule ya cancel kar sakte hain. Refund/consultation fee policies directly concerned clinic/hospital dwara govern hoti hain.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">4. Hospital &amp; Clinic Staff Responsibilities</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
              <li>Apne staff logins aur passwords confidential rakhein aur unauthorized users ke saath share na karein.</li>
              <li>Accurate clinic timings, emergency numbers, doctors ki qualifications aur fees maintain karein.</li>
              <li>Patient data sirf legitimate healthcare aur appointment follow-up purposes ke liye use karein.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-extrabold text-slate-900">5. Privacy &amp; Security</h2>
            <p className="mt-2 text-xs sm:text-sm">
              Is platform ka upyog karke aap hamari <Link href="/privacy" className="font-bold text-teal-700 underline">Privacy Policy</Link> aur <Link href="/security" className="font-bold text-teal-700 underline">Security Practices</Link> se agree karte hain.
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
