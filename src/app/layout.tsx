import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ClinicFlow — Multi-Clinic Appointment & Follow-Up Manager',
  description: 'Free appointment scheduling, AI photo OCR, daily doctor digest, automated follow-ups, and GMB review automation for clinics.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased bg-slate-100 text-slate-900">
        {children}
      </body>
    </html>
  );
}
