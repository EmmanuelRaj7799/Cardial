import { useEffect, useState } from 'react';
import {
  ArrowUp,
  Menu,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { INVITATION_CONFIG } from '../config/invitationConfig';
import { musicEngine, type AudioState } from '../lib/heavenlyAudio';

export interface NavItem {
  id: string;
  label: string;
}

export const ALL_NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'invitation', label: 'Invitation' },
  { id: 'hosts', label: 'Hosts' },
  { id: 'verse', label: 'Bible Verse' },
  { id: 'details', label: 'Event Details' },
  { id: 'countdown', label: 'Countdown' },
  { id: 'location', label: 'Location' },
  { id: 'save-date', label: 'Save the Date' },
  ...(INVITATION_CONFIG.features.blessingsEnabled
    ? [{ id: 'blessings', label: 'Blessings' }]
    : []),
  ...(INVITATION_CONFIG.features.rsvpEnabled
    ? [{ id: 'rsvp', label: 'RSVP' }]
    : []),
];

export function ScrollProgressBar() {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const value = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
      setPct(Math.max(0, Math.min(100, value)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      className="fixed top-0 left-0 right-0 z-40 h-[3px] bg-[#14243D]/8 pointer-events-none"
      aria-hidden="true"
    >
      <div
        className="h-full bg-gradient-to-r from-[#B89B5E] via-[#F2DB82] to-[#D4AF37] transition-[width] duration-75"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function FloatingNavigation() {
  const [activeId, setActiveId] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    ALL_NAV_ITEMS.forEach((item) => {
      const el = document.getElementById(item.id);
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveId(item.id);
            }
          });
        },
        { rootMargin: '-38% 0px -52% 0px', threshold: 0.01 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const handleJump = (id: string) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="fixed top-3 left-1/2 z-30 w-[min(1180px,94vw)] -translate-x-1/2">
      <div className="flex items-center justify-between gap-4 rounded-full border border-[#D4AF37]/40 bg-[#FFFDF5]/94 px-4 sm:px-6 py-2.5 shadow-[0_12px_36px_-14px_rgba(20,36,61,0.2)]">
        <button
          type="button"
          onClick={() => handleJump('home')}
          className="font-heading text-base sm:text-lg font-semibold tracking-wide text-[#14243D] whitespace-nowrap shrink-0 cursor-pointer"
        >
          God&apos;s Grace
        </button>

        {/* Desktop Minimal Golden Nav */}
        <nav
          className="hidden lg:flex items-center gap-4 text-xs font-medium tracking-wide text-[#14243D]/75"
          aria-label="Invitation sections"
        >
          {ALL_NAV_ITEMS.map((item) => {
            const active = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleJump(item.id)}
                className={`relative whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#8F6B24] font-semibold'
                    : 'hover:text-[#14243D]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="flex lg:hidden h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/45 text-[#14243D] cursor-pointer"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Expandable Mobile Menu */}
      {menuOpen && (
        <div className="mt-2 rounded-2xl border border-[#D4AF37]/45 bg-[#FFFDF5]/98 p-3 shadow-[0_24px_50px_-14px_rgba(20,36,61,0.24)] lg:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            {ALL_NAV_ITEMS.map((item) => {
              const active = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleJump(item.id)}
                  className={`rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#D4AF37]/18 text-[#7C5B1C] font-semibold'
                      : 'text-[#14243D]/80 hover:bg-[#F8F3E7]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}

export function FloatingMusicPlayer() {
  const [audio, setAudio] = useState<AudioState>(() => musicEngine.getState());

  useEffect(() => {
    return musicEngine.subscribe(setAudio);
  }, []);

  return (
    <div className="fixed bottom-5 left-5 z-30 flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#FFFDF5]/95 p-1.5 pr-3 shadow-[0_12px_30px_-8px_rgba(20,36,61,0.24)]">
      <button
        type="button"
        onClick={() => musicEngine.togglePlay()}
        className="flex h-10 w-10 items-center justify-center rounded-full gold-button cursor-pointer"
        aria-label={audio.playing ? 'Pause music' : 'Play music'}
      >
        {audio.playing ? (
          <Pause className="h-4 w-4 text-[#14243D]" />
        ) : (
          <Play className="h-4 w-4 translate-x-[1px] text-[#14243D]" />
        )}
      </button>

      <button
        type="button"
        onClick={() => musicEngine.toggleMute()}
        className="flex h-9 w-9 items-center justify-center rounded-full text-[#14243D]/80 transition hover:bg-[#F8F3E7] hover:text-[#14243D] cursor-pointer"
        aria-label={audio.muted ? 'Unmute music' : 'Mute music'}
      >
        {audio.muted ? (
          <VolumeX className="h-4 w-4" />
        ) : (
          <Volume2 className="h-4 w-4" />
        )}
      </button>

      {/* Subtle animated equalizer bars */}
      <div className="flex h-4 items-end gap-[2.5px]" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-[2.5px] rounded-full bg-[#C9A238]"
            style={{
              height: '100%',
              transformOrigin: 'bottom',
              transform: audio.playing && !audio.muted ? undefined : 'scaleY(0.28)',
              animation:
                audio.playing && !audio.muted
                  ? `musicBar ${0.95 + i * 0.2}s ease-in-out ${i * 0.15}s infinite`
                  : 'none',
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className="fixed bottom-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full gold-button shadow-[0_14px_30px_-8px_rgba(184,147,53,0.65)] cursor-pointer"
    >
      <ArrowUp className="h-5 w-5 text-[#14243D]" />
    </button>
  );
}
