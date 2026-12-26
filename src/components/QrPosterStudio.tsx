'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CalendarCheck, Download, ExternalLink, Printer, Star } from 'lucide-react';
import { Clinic } from '@/lib/types';

interface Props {
  clinic: Clinic;
  bookingUrl: string;
  onNotify: (msg: string, err?: boolean) => void;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export default function QrPosterStudio({ clinic, bookingUrl, onNotify }: Props) {
  const [bookingQr, setBookingQr] = useState('');
  const [reviewQr, setReviewQr] = useState('');

  useEffect(() => {
    if (bookingUrl) {
      QRCode.toDataURL(bookingUrl, { width: 520, margin: 2, color: { dark: '#0f172a', light: '#ffffff' } })
        .then(setBookingQr)
        .catch(() => {});
    }
    if (clinic.gmb_review_link) {
      QRCode.toDataURL(clinic.gmb_review_link, {
        width: 520,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      })
        .then(setReviewQr)
        .catch(() => {});
    } else {
      setReviewQr('');
    }
  }, [bookingUrl, clinic.gmb_review_link]);

  async function downloadPoster(type: 'booking' | 'review') {
    const targetUrl = type === 'booking' ? bookingUrl : clinic.gmb_review_link;
    if (!targetUrl) {
      onNotify('Pehle Settings tab me apna GMB Google Review Link save karein.', true);
      return;
    }

    const qrDataUrl = type === 'booking' ? bookingQr : reviewQr;
    if (!qrDataUrl) return;

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1400;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 1080, 1400);
    if (type === 'booking') {
      grad.addColorStop(0, '#0f766e');
      grad.addColorStop(1, '#047857');
    } else {
      grad.addColorStop(0, '#b45309');
      grad.addColorStop(1, '#d97706');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1400);

    // White inner card
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 70, 90, 940, 1220, 44);
    ctx.fill();

    // Top badge
    ctx.fillStyle = type === 'booking' ? '#ccfbf1' : '#fef3c7';
    roundRect(ctx, 310, 150, 460, 58, 29);
    ctx.fill();
    ctx.fillStyle = type === 'booking' ? '#0f766e' : '#b45309';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(type === 'booking' ? 'ONLINE APPOINTMENT' : 'GOOGLE REVIEW', 540, 188);

    // Clinic & Doctor Name
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 54px Arial, sans-serif';
    ctx.fillText(clinic.name.slice(0, 26), 540, 275);
    ctx.fillStyle = '#475569';
    ctx.font = '30px Arial, sans-serif';
    ctx.fillText(clinic.doctor_name || '', 540, 325);

    // Headline
    ctx.fillStyle = type === 'booking' ? '#0f766e' : '#b45309';
    ctx.font = 'bold 46px Arial, sans-serif';
    ctx.fillText(
      type === 'booking' ? 'Scan to Book Appointment' : 'Scan to Leave a Google Review',
      540,
      415
    );

    // QR Code Frame
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = type === 'booking' ? '#99f6e4' : '#fde68a';
    ctx.lineWidth = 6;
    roundRect(ctx, 240, 465, 600, 600, 32);
    ctx.fill();
    ctx.stroke();

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 280, 505, 520, 520);

      // Stars line for review poster
      if (type === 'review') {
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 48px Arial, sans-serif';
        ctx.fillText('★ ★ ★ ★ ★', 540, 1132);
      } else {
        ctx.fillStyle = '#334155';
        ctx.font = 'bold 28px Arial, sans-serif';
        ctx.fillText('Fast • Zero Waiting • Instant Confirmation', 540, 1126);
      }

      // Footer contact info
      ctx.fillStyle = '#64748b';
      ctx.font = '24px Arial, sans-serif';
      const contact = [clinic.phone ? `Call: ${clinic.phone}` : '', clinic.address || '']
        .filter(Boolean)
        .join('  •  ')
        .slice(0, 65);
      ctx.fillText(contact || 'Open phone camera & scan QR code above', 540, 1200);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '20px Arial, sans-serif';
      ctx.fillText('Powered by ClinicFlow', 540, 1265);

      const link = document.createElement('a');
      link.download = `${clinic.slug}-${type}-qr-poster.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      onNotify(`${type === 'booking' ? 'Booking' : 'Google Review'} QR Poster download ho gaya!`);
    };
    img.src = qrDataUrl;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
        <div>
          <h2 className="text-base font-bold text-slate-900">Reception QR Code Poster Generator</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            In high-resolution posters ko download ya print karke clinic reception desk par lagayein — direct online bookings &amp; Google reviews 3x fast badhenge!
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" /> Print Posters
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Poster 1: Online Appointment Booking */}
        <div className="rounded-3xl bg-gradient-to-br from-teal-700 to-emerald-700 p-4 shadow-md">
          <div className="rounded-2xl bg-white p-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-teal-800 ring-1 ring-teal-200">
              <CalendarCheck className="h-3.5 w-3.5" /> Online Appointment
            </span>
            <h3 className="mt-3 text-xl font-extrabold text-slate-900">{clinic.name}</h3>
            <p className="text-xs font-medium text-slate-500">{clinic.doctor_name}</p>
            <p className="mt-3 text-sm font-bold text-teal-700">Scan to Book Appointment</p>
            <div className="mx-auto mt-4 flex h-56 w-56 items-center justify-center rounded-2xl border-2 border-teal-100 bg-slate-50 p-3">
              {bookingQr ? (
                <img src={bookingQr} alt="Booking QR Code" className="h-full w-full object-contain" />
              ) : (
                <span className="text-xs text-slate-400">Generating QR...</span>
              )}
            </div>
            <p className="mt-3 text-[11px] font-semibold text-slate-600">
              Fast • Zero Waiting • Instant Confirmation
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => downloadPoster('booking')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
              >
                <Download className="h-3.5 w-3.5" /> Download PNG Poster
              </button>
              <a
                href={bookingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open
              </a>
            </div>
          </div>
        </div>

        {/* Poster 2: Google Review Standee */}
        <div className="rounded-3xl bg-gradient-to-br from-amber-600 to-orange-500 p-4 shadow-md">
          <div className="rounded-2xl bg-white p-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-800 ring-1 ring-amber-200">
              <Star className="h-3.5 w-3.5" /> Google Review
            </span>
            <h3 className="mt-3 text-xl font-extrabold text-slate-900">{clinic.name}</h3>
            <p className="text-xs font-medium text-slate-500">{clinic.doctor_name}</p>
            <p className="mt-3 text-sm font-bold text-amber-700">Scan to Leave a Google Review</p>
            <div className="mx-auto mt-4 flex h-56 w-56 items-center justify-center rounded-2xl border-2 border-amber-100 bg-slate-50 p-3">
              {reviewQr ? (
                <img src={reviewQr} alt="Google Review QR Code" className="h-full w-full object-contain" />
              ) : (
                <p className="px-3 text-xs text-slate-500">
                  Settings tab me apna <b>GMB Google Review Link</b> add karein — QR automatically ban jayega!
                </p>
              )}
            </div>
            <p className="mt-3 text-lg font-bold tracking-widest text-amber-500">★ ★ ★ ★ ★</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 print:hidden">
              <button
                type="button"
                disabled={!reviewQr}
                onClick={() => downloadPoster('review')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-45"
              >
                <Download className="h-3.5 w-3.5" /> Download PNG Poster
              </button>
              {clinic.gmb_review_link && (
                <a
                  href={clinic.gmb_review_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
