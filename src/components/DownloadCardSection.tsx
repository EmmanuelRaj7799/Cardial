import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { Download, FileText, Loader2 } from 'lucide-react';
import { INVITATION_CONFIG } from '../config/invitationConfig';
import { GoldenCrossIcon, OrnamentalDivider } from './SacredOrnaments';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currY);
      line = words[i] + ' ';
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currY);
  }
  return currY;
}

async function renderInvitationCanvas(): Promise<HTMLCanvasElement> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const width = 1200;
  const height = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Base warm ivory background
  ctx.fillStyle = '#FFFDF5';
  ctx.fillRect(0, 0, width, height);

  // Load botanical floral stationery frame
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = INVITATION_CONFIG.assets.floralFrame;
    });
    ctx.drawImage(img, 0, 0, width, height);
  } catch {
    // Graceful ivory fallback border
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, width - 96, height - 96);
  }

  // Soft translucent ivory center veil to ensure crisp typography legibility
  ctx.fillStyle = 'rgba(255, 253, 245, 0.88)';
  ctx.fillRect(190, 260, 820, 1080);

  // Delicate double golden inner border
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(204, 274, 792, 1052);
  ctx.strokeStyle = 'rgba(184, 155, 94, 0.42)';
  ctx.lineWidth = 1;
  ctx.strokeRect(218, 288, 764, 1024);

  const cx = width / 2;

  // Golden cross
  const goldGrad = ctx.createLinearGradient(cx - 40, 320, cx + 40, 440);
  goldGrad.addColorStop(0, '#9A762B');
  goldGrad.addColorStop(0.5, '#E4C25B');
  goldGrad.addColorStop(1, '#8F6B24');
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, 332);
  ctx.lineTo(cx, 442);
  ctx.moveTo(cx - 36, 372);
  ctx.lineTo(cx + 36, 372);
  ctx.stroke();

  // Heading
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8A6826';
  ctx.font = '500 22px Poppins, sans-serif';
  ctx.fillText('YOU ARE CORDIALLY INVITED', cx, 492);

  // Main Title
  const titleGrad = ctx.createLinearGradient(cx - 280, 520, cx + 280, 610);
  titleGrad.addColorStop(0, '#8A6826');
  titleGrad.addColorStop(0.5, '#D4AF37');
  titleGrad.addColorStop(1, '#8A6826');
  ctx.fillStyle = titleGrad;
  ctx.font = '700 46px "Cinzel Decorative", Georgia, serif';
  ctx.fillText('CELEBRATION OF', cx, 558);
  ctx.fillText("GOD'S GRACE", cx, 616);

  // Ornamental line
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 180, 650);
  ctx.lineTo(cx + 180, 650);
  ctx.stroke();

  // Message
  ctx.fillStyle = '#14243D';
  ctx.font = 'italic 27px "Playfair Display", Georgia, serif';
  wrapText(ctx, INVITATION_CONFIG.invitationMessage, cx, 712, 660, 42);

  // Date & Time
  ctx.fillStyle = '#8A6826';
  ctx.font = '600 18px Poppins, sans-serif';
  ctx.fillText('DATE & TIME', cx, 892);

  ctx.fillStyle = '#14243D';
  ctx.font = '600 32px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(
    `${INVITATION_CONFIG.date.dayOfWeek}, ${INVITATION_CONFIG.date.displayDate}`,
    cx,
    936
  );
  ctx.font = '600 28px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(INVITATION_CONFIG.date.timeDisplay, cx, 976);

  // Venue
  ctx.fillStyle = '#8A6826';
  ctx.font = '600 18px Poppins, sans-serif';
  ctx.fillText('VENUE', cx, 1034);

  ctx.fillStyle = '#14243D';
  ctx.font = '600 29px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(INVITATION_CONFIG.venue.name, cx, 1076);
  ctx.font = '400 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('SPG Church Premises, SPG Quarters, Jammalamadugu, AP.', cx, 1112);

  // Invited By
  ctx.fillStyle = '#6E5C35';
  ctx.font = '500 17px Poppins, sans-serif';
  ctx.fillText('CORDIALLY INVITED BY', cx, 1172);

  ctx.fillStyle = titleGrad;
  ctx.font = '400 68px "Great Vibes", cursive';
  ctx.fillText(INVITATION_CONFIG.hosts.combined, cx, 1244);

  // Closing blessing
  ctx.fillStyle = '#14243D';
  ctx.font = '600 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('All Glory to God! Hallelujah! Amen!', cx, 1296);

  return canvas;
}

export function DownloadCardSection() {
  const [busy, setBusy] = useState<'png' | 'pdf' | null>(null);

  const handleDownloadPNG = async () => {
    setBusy('png');
    try {
      const canvas = await renderInvitationCanvas();
      const url = canvas.toDataURL('image/png', 1.0);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Celebration-of-Gods-Grace-Invitation.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadPDF = async () => {
    setBusy('pdf');
    try {
      const canvas = await renderInvitationCanvas();
      const imgData = canvas.toDataURL('image/jpeg', 0.96);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [1200, 1600],
      });
      pdf.addImage(imgData, 'JPEG', 0, 0, 1200, 1600);
      pdf.save('Celebration-of-Gods-Grace-Invitation.pdf');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section id="download-card" className="relative z-10 py-24 sm:py-32 px-5">
      <div className="mx-auto max-w-4xl text-center">
        <p className="text-xs font-medium tracking-[0.26em] text-[#8A6826] uppercase">
          Digital Keepsake
        </p>
        <h2 className="font-heading mt-3 text-3xl sm:text-5xl font-semibold text-[#14243D]">
          Keep This Beautiful Invitation
        </h2>
        <OrnamentalDivider className="my-6" />

        {/* Portrait Keepsake Preview */}
        <div className="relative mx-auto mt-8 aspect-[3/4] w-full max-w-[400px] overflow-hidden rounded-2xl gold-border-frame shadow-[0_28px_70px_-18px_rgba(20,36,61,0.28)]">
          <img
            src={INVITATION_CONFIG.assets.floralFrame}
            alt="Floral invitation card border"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-[15%] inset-y-[16%] flex flex-col items-center justify-center rounded-sm border border-[#D4AF37]/60 bg-[#FFFDF5]/92 px-4 py-5 text-center shadow-inner">
            <GoldenCrossIcon className="mb-2 h-7 w-5" />
            <p className="text-[9px] font-medium tracking-[0.22em] text-[#8A6826] uppercase">
              You Are Cordially Invited
            </p>
            <p className="font-display mt-1.5 text-sm sm:text-base font-bold leading-tight gold-text-embossed">
              Celebration of
              <br />
              God&apos;s Grace
            </p>
            <p className="font-body-serif mt-2.5 text-[10px] leading-relaxed text-[#14243D]/85">
              {INVITATION_CONFIG.invitationMessage}
            </p>
            <div className="my-2.5 h-px w-14 bg-[#D4AF37]/60" />
            <p className="font-heading text-xs font-semibold text-[#14243D]">
              Sunday, 20th December 2026 · 11:30 AM
            </p>
            <p className="mt-1 text-[10px] leading-snug text-[#14243D]/80">
              {INVITATION_CONFIG.venue.name}
              <br />
              SPG Church Premises, SPG Quarters, Jammalamadugu, AP.
            </p>
            <p className="mt-2.5 text-[8px] tracking-[0.2em] text-[#6E5C35] uppercase">
              Invited By
            </p>
            <p className="font-script text-2xl leading-[1.4] gold-text-embossed">
              {INVITATION_CONFIG.hosts.combined}
            </p>
            <p className="mt-2 font-heading text-[11px] font-semibold text-[#14243D]">
              All Glory to God! Hallelujah! Amen!
            </p>
          </div>
        </div>

        {/* Download Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handleDownloadPNG()}
            className="gold-button inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {busy === 'png' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Download High-Res PNG
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handleDownloadPDF()}
            className="gold-outline-button inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {busy === 'pdf' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            Download Printable PDF
          </button>
        </div>
      </div>
    </section>
  );
}
