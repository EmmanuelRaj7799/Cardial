import { useEffect, useState } from 'react';
import { INVITATION_CONFIG } from '../config/invitationConfig';
import { GoldenCrossIcon, OrnamentalDivider } from './SacredOrnaments';

interface PreloaderProps {
  onComplete: () => void;
}

export function Preloader({ onComplete }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const start = Date.now();
    const duration = 2200; // Crisp, reverent, never unnecessarily long

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        setLeaving(true);
        window.setTimeout(onComplete, 620);
      }
    }, 36);

    return () => window.clearInterval(timer);
  }, [onComplete]);

  const handleSkip = () => {
    setLeaving(true);
    window.setTimeout(onComplete, 260);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden transition-opacity duration-700 ${
        leaving ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #FFFDF5 0%, #F4ECDA 38%, #DCEBF5 78%, #C6DCEB 100%)',
      }}
      role="status"
      aria-live="polite"
    >
      {/* Subtle heavenly garden mist background */}
      <img
        src={INVITATION_CONFIG.assets.heavenlyGarden}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(255,253,245,0.65) 0%, rgba(220,235,245,0.58) 55%, rgba(20,36,61,0.12) 100%)',
        }}
      />

      {/* Sunburst ambient rays */}
      <div
        className="pointer-events-none absolute h-[520px] w-[520px] rounded-full animate-ray-breath"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(212,175,55,0.22) 0deg 6deg, transparent 6deg 24deg)',
          maskImage: 'radial-gradient(circle, black 10%, transparent 70%)',
          WebkitMaskImage: 'radial-gradient(circle, black 10%, transparent 70%)',
        }}
      />

      {/* Floating cross centerpiece with rotating golden light rings */}
      <div className="relative z-10 flex h-44 w-44 items-center justify-center animate-gentle-float">
        <div className="absolute inset-0 rounded-full border border-[#D4AF37]/50 animate-slow-spin">
          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#D4AF37]" />
        </div>
        <div className="absolute inset-4 rounded-full border border-dashed border-[#B89B5E]/60 animate-slow-spin-reverse" />
        <div className="absolute inset-8 rounded-full bg-[#FFFDF5]/70 shadow-[0_0_50px_rgba(212,175,55,0.4)]" />
        <GoldenCrossIcon className="relative z-10 h-20 w-16" glow />
      </div>

      {/* Text messages */}
      <div className="relative z-10 mt-8 px-6 text-center">
        <p className="font-heading text-2xl sm:text-3xl tracking-wide text-[#14243D]">
          Preparing a Beautiful Celebration…
        </p>

        <OrnamentalDivider className="my-4" />

        <p className="text-xs sm:text-sm tracking-[0.22em] text-[#6E5C35] uppercase">
          With Love &amp; Gratitude
        </p>
        <p className="font-script mt-1 text-4xl sm:text-5xl gold-text-embossed">
          {INVITATION_CONFIG.hosts.combined}
        </p>

        {/* Refined champagne gold progress bar */}
        <div className="mx-auto mt-7 h-[2px] w-56 sm:w-64 overflow-hidden rounded-full bg-[#14243D]/12">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#B89B5E] via-[#F2DC86] to-[#D4AF37] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleSkip}
        className="absolute bottom-8 z-20 rounded-full border border-[#B89B5E]/50 bg-[#FFFDF5]/85 px-5 py-2 text-xs font-medium tracking-wider text-[#14243D] transition hover:border-[#D4AF37] hover:bg-white cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
}
