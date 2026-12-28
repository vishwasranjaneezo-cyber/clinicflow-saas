import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ClinicFlow Pro — Hospitals & Clinics Appointment Platform',
  description:
    'Modern, secure appointment booking & OPD management for clinics and multi-specialty hospitals. Book online, via WhatsApp or Email with DPDP-aligned privacy & RLS security.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
