import React from 'react';

export function GoldenCrossIcon({ className = 'w-8 h-10', glow = false }: { className?: string; glow?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 88"
      fill="none"
      className={`${className} ${glow ? 'drop-shadow-[0_0_16px_rgba(212,175,55,0.65)]' : ''}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sacredGoldGrad" x1="12" y1="4" x2="52" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9A762B" />
          <stop offset="28%" stopColor="#E6C667" />
          <stop offset="52%" stopColor="#FFF2B8" />
          <stop offset="76%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#8F6B24" />
        </linearGradient>
      </defs>
      {/* Subtle outer halo diamond */}
      <path d="M32 2 L32 86 M10 28 L54 28" stroke="url(#sacredGoldGrad)" strokeWidth="6" strokeLinecap="round" />
      <path d="M32 5 L32 83 M13 28 L51 28" stroke="#FFF9DF" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
      {/* Flared ornamental tips */}
      <circle cx="32" cy="4" r="3" fill="url(#sacredGoldGrad)" />
      <circle cx="32" cy="84" r="3" fill="url(#sacredGoldGrad)" />
      <circle cx="10" cy="28" r="2.6" fill="url(#sacredGoldGrad)" />
      <circle cx="54" cy="28" r="2.6" fill="url(#sacredGoldGrad)" />
      {/* Center sunburst rosette */}
      <circle cx="32" cy="28" r="6" fill="url(#sacredGoldGrad)" stroke="#FFF9DF" strokeWidth="0.8" />
      <circle cx="32" cy="28" r="2.3" fill="#FFFDF5" />
    </svg>
  );
}

export function OrnamentalDivider({ className = '', showCross = true }: { className?: string; showCross?: boolean }) {
  return (
    <div className={`flex items-center justify-center gap-3 select-none ${className}`} aria-hidden="true">
      <div className="h-px w-16 sm:w-28 bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-[#D4AF37]" />
      {showCross ? (
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#C9A238] shrink-0" fill="currentColor">
          <path d="M11 2h2v7h7v2h-7v11h-2V11H4V9h7V2z" />
        </svg>
      ) : (
        <svg viewBox="0 0 18 18" className="w-3 h-3 text-[#C9A238] shrink-0" fill="currentColor">
          <path d="M9 1l2.2 5.8L17 9l-5.8 2.2L9 17l-2.2-5.8L1 9l5.8-2.2L9 1z" />
        </svg>
      )}
      <div className="h-px w-16 sm:w-28 bg-gradient-to-l from-transparent via-[#D4AF37]/80 to-[#D4AF37]" />
    </div>
  );
}

export function CornerFlourish({ className = '', flipX = false, flipY = false }: { className?: string; flipX?: boolean; flipY?: boolean }) {
  const sx = flipX ? -1 : 1;
  const sy = flipY ? -1 : 1;
  return (
    <svg
      viewBox="0 0 90 90"
      fill="none"
      className={className}
      style={{ transform: `scale(${sx}, ${sy})` }}
      aria-hidden="true"
    >
      <path d="M6 84 V22 Q6 6 22 6 H84" stroke="#D4AF37" strokeWidth="1.2" opacity="0.65" />
      <path d="M14 76 V28 Q14 14 28 14 H76" stroke="#B89B5E" strokeWidth="0.7" opacity="0.5" />
      <path d="M22 6 C14 18, 18 28, 8 34" stroke="#A8B5A2" strokeWidth="1.1" opacity="0.7" />
      <circle cx="22" cy="22" r="2.2" fill="#D4AF37" opacity="0.8" />
    </svg>
  );
}

export function FloatingPetalsOverlay({
  count = 16,
  burst = false,
}: {
  count?: number;
  burst?: boolean;
}) {
  const petals = React.useMemo(() => {
    return Array.from({ length: count }).map((_, i) => {
      const left = ((i * 37.3 + 11) % 96) + 2;
      const delay = burst ? (i % 10) * 0.12 : (i * 1.15) % 14;
      const duration = burst ? 3.8 + (i % 5) * 0.65 : 11 + (i % 6) * 2.2;
      const size = 10 + (i % 4) * 4;
      const drift = (i % 2 === 0 ? 1 : -1) * (35 + (i % 5) * 18);
      const isBlueTint = i % 5 === 0;
      return { left, delay, duration, size, drift, isBlueTint, id: i };
    });
  }, [count, burst]);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-[2]" aria-hidden="true">
      {petals.map((p) => (
        <span
          key={p.id}
          className="absolute -top-6 rounded-full"
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${p.size * 1.35}px`,
            borderRadius: '65% 35% 60% 40% / 55% 65% 35% 45%',
            background: p.isBlueTint
              ? 'radial-gradient(circle at 35% 35%, #FFFFFF 0%, #DCEBF5 75%, #C6DCEB 100%)'
              : 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #FFFDF5 65%, #F2E9D5 100%)',
            boxShadow: '0 2px 8px rgba(184, 155, 94, 0.18)',
            opacity: 0,
            ['--drift-x' as string]: `${p.drift}px`,
            animation: `petalFall ${p.duration}s linear ${p.delay}s ${burst ? '1' : 'infinite'}`,
          }}
        />
      ))}
    </div>
  );
}

export function InteractiveTiltCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(1000px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-3px)`;
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`transition-transform duration-300 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}
