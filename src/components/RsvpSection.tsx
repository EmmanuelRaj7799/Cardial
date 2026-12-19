import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Check, Loader2 } from 'lucide-react';
import { INVITATION_CONFIG } from '../config/invitationConfig';
import {
  db,
  generateDocId,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { OrnamentalDivider } from './SacredOrnaments';

export function RsvpSection() {
  const [guestFullName, setGuestFullName] = useState('');
  const [attendanceStatus, setAttendanceStatus] = useState<'attending' | 'unable'>(
    'attending'
  );
  const [attendeesCount, setAttendeesCount] = useState(2);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('grace_rsvp_submitted') === '1';
    } catch {
      return false;
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const cleanName = guestFullName.trim();
    const cleanMessage = message.trim();
    if (
      cleanName.length < INVITATION_CONFIG.validation.rsvpNameMin ||
      cleanName.length > INVITATION_CONFIG.validation.rsvpNameMax
    ) {
      setError('Please enter your full name.');
      return;
    }

    const finalCount =
      attendanceStatus === 'unable'
        ? 0
        : Math.max(
            INVITATION_CONFIG.validation.rsvpAttendeesMin,
            Math.min(
              INVITATION_CONFIG.validation.rsvpAttendeesMax,
              Math.floor(Number(attendeesCount) || 1)
            )
          );

    if (cleanMessage.length > INVITATION_CONFIG.validation.rsvpMessageMax) {
      setError('Optional message must be under 500 characters.');
      return;
    }

    setSubmitting(true);
    const id = generateDocId('rsvp');
    try {
      await setDoc(doc(db, 'rsvps', id), {
        guestFullName: cleanName,
        attendanceStatus,
        attendeesCount: finalCount,
        message: cleanMessage,
        createdAt: serverTimestamp(),
      });
      setConfirmed(true);
      try {
        window.sessionStorage.setItem('grace_rsvp_submitted', '1');
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `rsvps/${id}`);
      } catch {
        setError('Could not save your RSVP right now. Please try again shortly.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!INVITATION_CONFIG.features.rsvpEnabled) return null;

  return (
    <section id="rsvp" className="relative z-10 py-24 sm:py-32 px-5">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <p className="text-xs font-medium tracking-[0.26em] text-[#8A6826] uppercase">
            Kindly Respond
          </p>
          <h2 className="font-heading mt-3 text-3xl sm:text-5xl font-semibold text-[#14243D]">
            We Would Love to Celebrate with You
          </h2>
          <OrnamentalDivider className="my-6" />
        </div>

        <div className="rounded-2xl paper-surface gold-border-frame p-6 sm:p-10">
          {confirmed ? (
            <div className="py-8 text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full gold-button">
                <Check className="h-7 w-7 text-[#14243D]" />
              </div>
              <p className="font-heading text-2xl sm:text-3xl font-semibold text-[#14243D]">
                Thank you for your response. We look forward to celebrating God&apos;s grace
                together.
              </p>
              <p className="mt-5 text-xs tracking-[0.2em] text-[#6E5C35] uppercase">
                With Love,
              </p>
              <p className="font-script mt-1 text-4xl gold-text-embossed">
                {INVITATION_CONFIG.hosts.combined}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="rsvp-name"
                  className="mb-1.5 block text-xs font-medium tracking-wider text-[#14243D] uppercase"
                >
                  Guest Full Name
                </label>
                <input
                  id="rsvp-name"
                  type="text"
                  required
                  maxLength={INVITATION_CONFIG.validation.rsvpNameMax}
                  value={guestFullName}
                  onChange={(e) => setGuestFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-[#B89B5E]/45 bg-white/95 px-4 py-3 text-sm text-[#14243D] outline-none transition focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/25"
                />
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium tracking-wider text-[#14243D] uppercase">
                  Your Attendance
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setAttendanceStatus('attending')}
                    className={`rounded-xl border px-4 py-3 text-sm font-medium transition cursor-pointer ${
                      attendanceStatus === 'attending'
                        ? 'border-[#D4AF37] bg-[#D4AF37]/16 text-[#14243D] shadow-sm'
                        : 'border-[#B89B5E]/35 bg-white/80 text-[#14243D]/70 hover:bg-[#F8F3E7]'
                    }`}
                  >
                    Joyfully Attending
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceStatus('unable')}
                    className={`rounded-xl border px-4 py-3 text-sm font-medium transition cursor-pointer ${
                      attendanceStatus === 'unable'
                        ? 'border-[#D4AF37] bg-[#D4AF37]/16 text-[#14243D] shadow-sm'
                        : 'border-[#B89B5E]/35 bg-white/80 text-[#14243D]/70 hover:bg-[#F8F3E7]'
                    }`}
                  >
                    Unable to Attend
                  </button>
                </div>
              </div>

              {attendanceStatus === 'attending' && (
                <div>
                  <label
                    htmlFor="rsvp-count"
                    className="mb-1.5 block text-xs font-medium tracking-wider text-[#14243D] uppercase"
                  >
                    Number of Attendees
                  </label>
                  <input
                    id="rsvp-count"
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={attendeesCount}
                    onChange={(e) => setAttendeesCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#B89B5E]/45 bg-white/95 px-4 py-3 text-sm tabular-nums text-[#14243D] outline-none transition focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/25"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="rsvp-msg"
                  className="mb-1.5 block text-xs font-medium tracking-wider text-[#14243D] uppercase"
                >
                  Optional Message
                </label>
                <textarea
                  id="rsvp-msg"
                  rows={3}
                  maxLength={INVITATION_CONFIG.validation.rsvpMessageMax}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share a quick note with Sudhakar & Deepthi (optional)"
                  className="w-full resize-none rounded-xl border border-[#B89B5E]/45 bg-white/95 px-4 py-3 text-sm text-[#14243D] outline-none transition focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/25"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
                  {error}
                </p>
              )}

              <div className="pt-2 text-center">
                <button
                  type="submit"
                  disabled={submitting}
                  className="gold-button inline-flex items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold tracking-[0.1em] uppercase disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Confirming…' : 'Confirm My Presence'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
