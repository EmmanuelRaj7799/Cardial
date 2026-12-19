import { useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  Navigation,
  Send,
  Share2,
} from 'lucide-react';
import {
  getEventShareUrl,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsEmbedUrl,
  getGoogleMapsSearchUrl,
  INVITATION_CONFIG,
} from '../config/invitationConfig';
import {
  downloadICSFile,
  getGoogleCalendarUrl,
  getOutlookCalendarUrl,
} from '../lib/calendar';
import { OrnamentalDivider } from './SacredOrnaments';

export function LocationSection() {
  const [copied, setCopied] = useState(false);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(INVITATION_CONFIG.venue.fullAddress);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="location" className="relative z-10 py-24 sm:py-32 px-5">
      <div className="mx-auto max-w-5xl">
        <div className="text-center">
          <p className="text-xs font-medium tracking-[0.26em] text-[#8A6826] uppercase">
            Venue &amp; Directions
          </p>
          <h2 className="font-heading mt-3 text-3xl sm:text-5xl font-semibold text-[#14243D]">
            Join Us at This Blessed Place
          </h2>
          <OrnamentalDivider className="my-6" />
        </div>

        <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-5">
          {/* Interactive Map Frame */}
          <div className="relative lg:col-span-3 min-h-[340px] overflow-hidden rounded-2xl gold-border-frame bg-[#DCEBF5]/45 p-1.5">
            <div className="relative h-full w-full overflow-hidden rounded-xl bg-[#EAF2F7]">
              <iframe
                title="SPG Church Community Hall Location Map"
                src={getGoogleMapsEmbedUrl()}
                className="h-full min-h-[328px] w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Venue Address Card */}
          <div className="flex flex-col justify-between rounded-2xl paper-surface gold-border-frame p-7 sm:p-8 lg:col-span-2">
            <div>
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full gold-button">
                <MapPin className="h-5 w-5 text-[#14243D]" />
              </div>
              <h3 className="font-heading text-2xl sm:text-3xl font-semibold text-[#14243D]">
                {INVITATION_CONFIG.venue.name}
              </h3>
              <address className="mt-3 not-italic font-body-serif text-base leading-relaxed text-[#14243D]/80">
                {INVITATION_CONFIG.venue.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
            </div>

            <div className="mt-8 space-y-3">
              <a
                href={getGoogleMapsDirectionsUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-button flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
              >
                <Navigation className="h-4 w-4" />
                Get Directions
              </a>
              <a
                href={getGoogleMapsSearchUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-outline-button flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
              >
                <ExternalLink className="h-4 w-4" />
                Open in Google Maps
              </a>
              <button
                type="button"
                onClick={() => void handleCopyAddress()}
                className="gold-outline-button flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" />
                    Address Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Address
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SaveTheDateSection() {
  const [downloaded, setDownloaded] = useState(false);

  const handleDownloadICS = () => {
    downloadICSFile();
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <section id="save-date" className="relative z-10 py-24 sm:py-32 px-5">
      <div className="mx-auto max-w-4xl text-center">
        <p className="text-xs font-medium tracking-[0.26em] text-[#8A6826] uppercase">
          Mark Your Calendar
        </p>
        <h2 className="font-heading mt-3 text-3xl sm:text-5xl font-semibold text-[#14243D]">
          Save the Date
        </h2>
        <OrnamentalDivider className="my-6" />
        <p className="font-body-serif mx-auto max-w-xl text-base text-[#14243D]/80">
          Sunday, 20th December 2026 · 11:30 AM IST · {INVITATION_CONFIG.venue.name}, Jammalamadugu, AP.
        </p>

        <div className="mx-auto mt-10 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <a
            href={getGoogleCalendarUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="gold-button flex flex-col items-center justify-center gap-2 rounded-2xl px-5 py-6 text-sm font-semibold"
          >
            <Calendar className="h-5 w-5" />
            Google Calendar
          </a>
          <button
            type="button"
            onClick={handleDownloadICS}
            className="gold-outline-button flex flex-col items-center justify-center gap-2 rounded-2xl px-5 py-6 text-sm font-semibold cursor-pointer"
          >
            <Calendar className="h-5 w-5 text-[#8A6826]" />
            Apple Calendar
          </button>
          <a
            href={getOutlookCalendarUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="gold-outline-button flex flex-col items-center justify-center gap-2 rounded-2xl px-5 py-6 text-sm font-semibold"
          >
            <Calendar className="h-5 w-5 text-[#8A6826]" />
            Outlook Calendar
          </a>
          <button
            type="button"
            onClick={handleDownloadICS}
            className="gold-outline-button flex flex-col items-center justify-center gap-2 rounded-2xl px-5 py-6 text-sm font-semibold cursor-pointer"
          >
            {downloaded ? (
              <Check className="h-5 w-5 text-emerald-700" />
            ) : (
              <Download className="h-5 w-5 text-[#8A6826]" />
            )}
            {downloaded ? 'ICS Downloaded' : 'Download ICS'}
          </button>
        </div>
        <p className="mt-5 text-xs text-[#6E5C35]">
          Event start time is confirmed for 11:30 AM IST. Event ending time is not yet confirmed.
        </p>
      </div>
    </section>
  );
}

export function ShareSection() {
  const [copied, setCopied] = useState(false);

  const shareUrl = getEventShareUrl();
  const fullText = shareUrl
    ? `${INVITATION_CONFIG.shareMessage}\n\n${shareUrl}`
    : INVITATION_CONFIG.shareMessage;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(fullText)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
    shareUrl || 'https://example.com'
  )}&text=${encodeURIComponent(INVITATION_CONFIG.shareMessage)}`;
  const mailUrl = `mailto:?subject=${encodeURIComponent(
    INVITATION_CONFIG.eventTitle
  )}&body=${encodeURIComponent(fullText)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl || INVITATION_CONFIG.shareMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2800);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: INVITATION_CONFIG.eventTitle,
          text: INVITATION_CONFIG.shareMessage,
          url: shareUrl || undefined,
        });
      } catch {
        // User dismissed share sheet
      }
    } else {
      await handleCopyLink();
    }
  };

  return (
    <section id="share" className="relative z-10 py-20 sm:py-28 px-5">
      <div className="mx-auto max-w-4xl text-center">
        <p className="text-xs font-medium tracking-[0.26em] text-[#8A6826] uppercase">
          Invite Loved Ones
        </p>
        <h2 className="font-heading mt-3 text-3xl sm:text-5xl font-semibold text-[#14243D]">
          Share the Joy
        </h2>
        <OrnamentalDivider className="my-6" />

        <div className="mx-auto mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="gold-button inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
          >
            <Send className="h-4 w-4" />
            WhatsApp
          </a>
          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="gold-outline-button inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium"
          >
            <Send className="h-4 w-4 text-[#8A6826]" />
            Telegram
          </a>
          <a
            href={mailUrl}
            className="gold-outline-button inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium"
          >
            <Mail className="h-4 w-4 text-[#8A6826]" />
            Email
          </a>
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="gold-outline-button inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium cursor-pointer"
          >
            <Share2 className="h-4 w-4 text-[#8A6826]" />
            Share
          </button>
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="gold-outline-button inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-700" />
                Link Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#8A6826]" />
                Copy Invitation Link
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
