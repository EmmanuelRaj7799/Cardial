import { useEffect, useState } from 'react';
import { INVITATION_CONFIG } from '../config/invitationConfig';
import { OrnamentalDivider } from './SacredOrnaments';

interface CountdownState {
  phase: 'counting' | 'arrived' | 'completed';
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeCountdown(): CountdownState {
  const target = new Date(INVITATION_CONFIG.date.isoStartIST).getTime();
  const now = Date.now();
  const diff = target - now;

  // Consider event day window as 12 hours after 11:30 AM IST
  const completedAfter = target + 12 * 60 * 60 * 1000;
  if (now >= completedAfter) {
    return { phase: 'completed', days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  if (diff <= 0) {
    return { phase: 'arrived', days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { phase: 'counting', days, hours, minutes, seconds };
}

export function CountdownSection() {
  const [state, setState] = useState<CountdownState>(computeCountdown);

  useEffect(() => {
    const id = window.setInterval(() => {
      setState(computeCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const units = [
    { label: 'Days', value: state.days },
    { label: 'Hours', value: state.hours },
    { label: 'Minutes', value: state.minutes },
    { label: 'Seconds', value: state.seconds },
  ];

  return (
    <section id="countdown" className="relative z-10 py-24 sm:py-32 px-5">
      <div className="mx-auto max-w-5xl text-center">
        <p className="text-xs font-medium tracking-[0.26em] text-[#8A6826] uppercase">
          Sunday · 20th December 2026 · 11:30 AM IST
        </p>
        <h2 className="font-heading mt-3 text-3xl sm:text-5xl font-semibold text-[#14243D]">
          Counting Down to a Blessed Celebration
        </h2>
        <OrnamentalDivider className="my-6" />

        {state.phase === 'counting' ? (
          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
            {units.map((u) => (
              <div
                key={u.label}
                className="relative overflow-hidden rounded-2xl paper-surface gold-border-frame px-4 py-8 sm:py-10 transition-transform duration-300 hover:-translate-y-1"
              >
                <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F4DE8D] to-transparent" />
                <div className="font-heading text-5xl sm:text-6xl font-bold tabular-nums gold-text-embossed">
                  {String(Math.max(0, u.value)).padStart(2, '0')}
                </div>
                <div className="mt-3 text-xs font-medium tracking-[0.22em] text-[#14243D]/75 uppercase">
                  {u.label}
                </div>
              </div>
            ))}
          </div>
        ) : state.phase === 'arrived' ? (
          <div className="mx-auto mt-10 max-w-2xl rounded-2xl paper-surface gold-border-frame px-8 py-12">
            <p className="font-display text-2xl sm:text-3xl gold-shimmer-text">
              The Blessed Day Has Arrived!
            </p>
            <p className="font-body-serif mt-3 text-base text-[#14243D]/80">
              We warmly welcome you and your family to SPG Church Community Hall at 11:30 AM.
            </p>
          </div>
        ) : (
          <div className="mx-auto mt-10 max-w-2xl rounded-2xl paper-surface gold-border-frame px-8 py-12">
            <p className="font-display text-2xl sm:text-3xl gold-text-embossed">
              Thank You for Being Part of This Blessed Celebration.
            </p>
            <p className="font-body-serif mt-3 text-base text-[#14243D]/80">
              With love and gratitude, {INVITATION_CONFIG.hosts.combined}.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
