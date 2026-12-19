/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CalendarDays, Church, ChevronDown, Clock, RotateCcw } from 'lucide-react';
import { INVITATION_CONFIG } from './config/invitationConfig';
import { testConnection } from './lib/firebase';
import { musicEngine } from './lib/heavenlyAudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeavenlyCanvas3D } from './components/HeavenlyCanvas3D';
import { Preloader } from './components/Preloader';
import { EnvelopeScene } from './components/EnvelopeScene';
import {
  BackToTopButton,
  FloatingMusicPlayer,
  FloatingNavigation,
  ScrollProgressBar,
} from './components/NavigationAndControls';
import {
  CornerFlourish,
  FloatingPetalsOverlay,
  GoldenCrossIcon,
  InteractiveTiltCard,
  OrnamentalDivider,
} from './components/SacredOrnaments';
import { CountdownSection } from './components/CountdownSection';
import {
  LocationSection,
  SaveTheDateSection,
  ShareSection,
} from './components/ShareAndLocationSections';
import { BlessingsWallSection } from './components/BlessingsWallSection';
import { RsvpSection } from './components/RsvpSection';
import { DownloadCardSection } from './components/DownloadCardSection';

gsap.registerPlugin(ScrollTrigger);

type AppPhase = 'preloader' | 'envelope' | 'main';

export default function App() {
  const [phase, setPhase] = useState<AppPhase>('preloader');
  const [burstSignal, setBurstSignal] = useState(0);
  const scrollProgressRef = useRef(0);
  const mainRef = useRef<HTMLDivElement>(null);
  const cursorGlowRef = useRef<HTMLDivElement>(null);
  const backdropImgRef = useRef<HTMLImageElement>(null);
  const backdropWashRef = useRef<HTMLDivElement>(null);

  // Startup Firestore connectivity probe & YouTube background music initialization
  useEffect(() => {
    void testConnection();
    musicEngine.initPlayer('heavenly-youtube-music-player');
  }, []);

  // Track scroll progress smoothly for 3D camera choreography & photographic backdrop zoom/parallax
  useEffect(() => {
    const updateScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
      scrollProgressRef.current = p;

      if (backdropImgRef.current) {
        const scale = 1.04 + p * 0.22;
        const translateY = (0.5 - p) * 6.5;
        const translateX = Math.sin(p * Math.PI * 1.4) * 1.8;
        backdropImgRef.current.style.transform = `translate3d(${translateX.toFixed(2)}%, ${translateY.toFixed(2)}%, 0) scale(${scale.toFixed(3)})`;
      }
      if (backdropWashRef.current) {
        const warm = Math.sin(p * Math.PI) * 0.22;
        backdropWashRef.current.style.background = `linear-gradient(180deg, rgba(220,235,245,${(0.28 - warm * 0.4).toFixed(2)}) 0%, rgba(255,250,232,${(0.42 + warm * 0.35).toFixed(2)}) 45%, rgba(248,243,231,${(0.46 + warm * 0.2).toFixed(2)}) 78%, rgba(220,235,245,0.34) 100%)`;
      }
    };
    window.addEventListener('scroll', updateScroll, { passive: true });
    updateScroll();
    return () => window.removeEventListener('scroll', updateScroll);
  }, [phase]);

  // Subtle cursor-following golden glow on desktop
  useEffect(() => {
    const el = cursorGlowRef.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      el.style.transform = `translate3d(${e.clientX - 180}px, ${e.clientY - 180}px, 0)`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // GSAP ScrollTrigger cinematic chapter reveals (reverses gracefully when scrolling up)
  useEffect(() => {
    if (phase !== 'main' || !mainRef.current) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.cinematic-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 38, scale: 0.98 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.95,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              end: 'top 42%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      });
    }, mainRef);

    return () => ctx.revert();
  }, [phase]);

  const handleStartMusic = useCallback(() => {
    void musicEngine.start();
  }, []);

  const handleEnvelopeOpened = useCallback(() => {
    setBurstSignal((n) => n + 1);
    setPhase('main');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleReplayInvitation = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    scrollProgressRef.current = 0;
    setPhase('envelope');
  }, []);

  return (
    <ErrorBoundary>
      <div className="relative isolate min-h-screen overflow-x-clip bg-[#DCEBF5] text-[#14243D]">
        {/* Hidden YouTube IFrame API audio player mount (non-zero size for reliable browser playback) */}
        <div
          className="pointer-events-none fixed bottom-0 left-0 -z-20 h-[200px] w-[200px] overflow-hidden opacity-[0.001]"
          aria-hidden="true"
        >
          <div id="heavenly-youtube-music-player" />
        </div>

        {/* Luminous heavenly sky & garden ambient photographic base layer (scroll-scrubbed zoom & parallax) */}
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            ref={backdropImgRef}
            src={INVITATION_CONFIG.assets.heavenlyGarden}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-86 will-change-transform transition-transform duration-150 ease-out"
            style={{ transform: 'translate3d(0, 3.25%, 0) scale(1.04)' }}
          />
          <div
            ref={backdropWashRef}
            className="absolute inset-0 transition-colors duration-200"
            style={{
              background:
                'linear-gradient(180deg, rgba(220,235,245,0.28) 0%, rgba(255,250,232,0.42) 45%, rgba(248,243,231,0.46) 78%, rgba(220,235,245,0.34) 100%)',
            }}
          />
        </div>

        {/* Continuous Scroll-Controlled 3D Heavenly WebGL Scene */}
        <HeavenlyCanvas3D
          scrollProgressRef={scrollProgressRef}
          burstSignal={burstSignal}
          active={phase === 'main'}
        />

        {/* Ambient floating petals layer */}
        {phase === 'main' && <FloatingPetalsOverlay count={12} />}

        {/* Desktop cursor-following warm golden glow */}
        <div
          ref={cursorGlowRef}
          className="pointer-events-none fixed left-0 top-0 z-10 hidden h-[360px] w-[360px] rounded-full opacity-35 transition-transform duration-150 ease-out md:block"
          style={{
            background:
              'radial-gradient(circle, rgba(243,222,138,0.45) 0%, rgba(212,175,55,0.08) 45%, transparent 72%)',
          }}
          aria-hidden="true"
        />

        {/* Fullscreen Preloader */}
        {phase === 'preloader' && (
          <Preloader onComplete={() => setPhase('envelope')} />
        )}

        {/* Interactive 3D Envelope Opening Scene */}
        {phase === 'envelope' && (
          <EnvelopeScene
            onOpenComplete={handleEnvelopeOpened}
            onStartMusic={handleStartMusic}
          />
        )}

        {/* Main Scroll-Driven Cinematic Invitation Journey */}
        {phase === 'main' && (
          <>
            <ScrollProgressBar />
            <FloatingNavigation />
            <FloatingMusicPlayer />
            <BackToTopButton />

            <main ref={mainRef} className="relative z-10">
              {/* 5. Grand Hero Section – Heavenly Welcome */}
              <section
                id="home"
                className="relative flex min-h-screen flex-col items-center justify-center px-5 pt-28 pb-16 text-center"
              >
                <div className="mx-auto max-w-4xl rounded-3xl bg-[#FFFDF5]/62 px-6 py-12 sm:px-12 sm:py-16 shadow-[0_30px_80px_-28px_rgba(20,36,61,0.2)] border border-[#D4AF37]/38">
                  <div className="mx-auto mb-5 flex justify-center animate-gentle-float">
                    <GoldenCrossIcon className="h-14 w-11 sm:h-16 sm:w-12" glow />
                  </div>

                  <p className="text-xs sm:text-sm font-medium tracking-[0.28em] text-[#7F6124] uppercase">
                    {INVITATION_CONFIG.invitationHeading}
                  </p>

                  <h1 className="font-display mt-4 text-3xl sm:text-5xl lg:text-6xl font-bold leading-snug tracking-wide gold-shimmer-text">
                    {INVITATION_CONFIG.eventTitleUpperLine1}
                    <br />
                    {INVITATION_CONFIG.eventTitleUpperLine2}
                  </h1>

                  <p className="font-heading mt-5 text-xl sm:text-2xl italic text-[#14243D]/90">
                    &ldquo;{INVITATION_CONFIG.subtitle}&rdquo;
                  </p>

                  <OrnamentalDivider className="my-7" />

                  <p className="text-xs font-medium tracking-[0.24em] text-[#6E5C35] uppercase">
                    {INVITATION_CONFIG.hosts.heading}
                  </p>
                  <p className="font-script text-5xl sm:text-6xl lg:text-7xl leading-[1.45] gold-text-embossed">
                    {INVITATION_CONFIG.hosts.combined}
                  </p>

                  <p className="mt-5 text-xs sm:text-sm font-medium tracking-[0.16em] text-[#14243D]/80">
                    {INVITATION_CONFIG.date.dayOfWeek}, {INVITATION_CONFIG.date.displayDate}{' '}
                    <span className="mx-2 text-[#C9A238]" aria-hidden="true">·</span>{' '}
                    {INVITATION_CONFIG.date.timeDisplay}{' '}
                    <span className="mx-2 text-[#C9A238]" aria-hidden="true">·</span>{' '}
                    Jammalamadugu, AP
                  </p>
                </div>

                <a
                  href="#invitation"
                  className="mt-10 flex flex-col items-center gap-1.5 text-xs font-medium tracking-[0.22em] text-[#14243D]/75 uppercase transition hover:text-[#14243D]"
                >
                  <span>Scroll to Discover</span>
                  <ChevronDown className="h-5 w-5 animate-bounce text-[#C9A238]" />
                </a>
              </section>

              {/* 7. Heartfelt Invitation Section */}
              <section id="invitation" className="relative py-24 sm:py-32 px-5">
                <div className="cinematic-reveal relative mx-auto max-w-3xl overflow-hidden rounded-3xl paper-surface gold-border-frame px-7 py-14 sm:px-14 sm:py-20 text-center">
                  {/* Ornamental corner flourishes */}
                  <CornerFlourish className="pointer-events-none absolute top-3 left-3 h-14 w-14 sm:h-16 sm:w-16" />
                  <CornerFlourish flipX className="pointer-events-none absolute top-3 right-3 h-14 w-14 sm:h-16 sm:w-16" />
                  <CornerFlourish flipY className="pointer-events-none absolute bottom-3 left-3 h-14 w-14 sm:h-16 sm:w-16" />
                  <CornerFlourish flipX flipY className="pointer-events-none absolute bottom-3 right-3 h-14 w-14 sm:h-16 sm:w-16" />

                  <p className="text-xs font-medium tracking-[0.26em] text-[#8A6826] uppercase">
                    Warmest Greetings
                  </p>
                  <h2 className="font-heading mt-3 text-3xl sm:text-5xl font-semibold text-[#14243D]">
                    {INVITATION_CONFIG.heartfeltHeading}
                  </h2>

                  <OrnamentalDivider className="my-7" />

                  <p className="font-body-serif mx-auto max-w-2xl text-lg sm:text-xl leading-relaxed text-[#14243D]/90">
                    &ldquo;{INVITATION_CONFIG.invitationMessage}&rdquo;
                  </p>

                  <p className="mt-10 text-xs font-medium tracking-[0.24em] text-[#6E5C35] uppercase">
                    With Love &amp; Prayers
                  </p>
                  <p className="font-script mt-1 text-5xl sm:text-6xl gold-text-embossed">
                    {INVITATION_CONFIG.hosts.combined}
                  </p>
                </div>
              </section>

              {/* 8. Dedicated Host Section */}
              <section id="hosts" className="relative py-24 sm:py-32 px-5">
                <div className="cinematic-reveal relative mx-auto max-w-4xl overflow-hidden rounded-3xl gold-border-frame bg-[#FFFDF5]/92">
                  {/* Soft floral surround */}
                  <img
                    src={INVITATION_CONFIG.assets.floralFrame}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-32"
                  />
                  <div className="relative z-10 flex flex-col items-center px-7 py-16 sm:px-14 sm:py-24 text-center">
                    <GoldenCrossIcon className="mb-4 h-12 w-9" glow />
                    <p className="text-xs font-medium tracking-[0.28em] text-[#8A6826] uppercase">
                      {INVITATION_CONFIG.hosts.heading}
                    </p>

                    {INVITATION_CONFIG.hosts.photoUrl && (
                      <img
                        src={INVITATION_CONFIG.hosts.photoUrl}
                        alt={INVITATION_CONFIG.hosts.combined}
                        referrerPolicy="no-referrer"
                        className="mt-6 h-40 w-40 rounded-full object-cover border-2 border-[#D4AF37] shadow-md"
                      />
                    )}

                    <div className="mt-4 flex flex-col items-center overflow-visible">
                      <span className="font-script text-6xl sm:text-7xl lg:text-8xl leading-[1.35] gold-text-embossed">
                        {INVITATION_CONFIG.hosts.first}
                      </span>
                      <span className="font-heading -my-2 text-3xl sm:text-4xl italic text-[#B89B5E]">
                        &amp;
                      </span>
                      <span className="font-script text-6xl sm:text-7xl lg:text-8xl leading-[1.35] gold-text-embossed">
                        {INVITATION_CONFIG.hosts.second}
                      </span>
                    </div>

                    <OrnamentalDivider className="my-8" />

                    <p className="font-body-serif max-w-2xl text-base sm:text-lg leading-relaxed text-[#14243D]/88">
                      &ldquo;{INVITATION_CONFIG.hosts.note1}&rdquo;
                    </p>
                    <p className="font-body-serif mt-4 max-w-xl text-base italic text-[#14243D]/80">
                      &ldquo;{INVITATION_CONFIG.hosts.note2}&rdquo;
                    </p>
                  </div>
                </div>
              </section>

              {/* 9. Bible Verse Section – Illuminated Bible on Marble Pedestal */}
              <section id="verse" className="relative py-24 sm:py-32 px-5">
                <div className="cinematic-reveal mx-auto grid max-w-5xl items-stretch gap-0 overflow-hidden rounded-3xl paper-surface gold-border-frame lg:grid-cols-2">
                  <div className="relative min-h-[300px] overflow-hidden bg-[#DCEBF5]/45">
                    <img
                      src={INVITATION_CONFIG.assets.biblePedestal}
                      alt="Illuminated open Bible resting on a white marble pedestal with lilies and candles"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-1000 hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-col items-center justify-center px-8 py-14 sm:px-12 text-center">
                    <p className="text-xs font-medium tracking-[0.26em] text-[#8A6826] uppercase">
                      Sacred Scripture
                    </p>
                    <OrnamentalDivider className="my-5" showCross={false} />
                    <blockquote className="font-heading text-3xl sm:text-4xl font-medium italic leading-snug text-[#14243D]">
                      &ldquo;{INVITATION_CONFIG.bibleVerse.text}&rdquo;
                    </blockquote>
                    <p className="mt-6 text-sm font-semibold tracking-[0.18em] text-[#8A6826] uppercase">
                      {INVITATION_CONFIG.bibleVerse.reference}
                    </p>
                  </div>
                </div>
              </section>

              {/* 10. Event Details Section */}
              <section id="details" className="relative py-24 sm:py-32 px-5">
                <div className="mx-auto max-w-5xl">
                  <div className="cinematic-reveal text-center">
                    <p className="text-xs font-medium tracking-[0.26em] text-[#8A6826] uppercase">
                      When &amp; Where
                    </p>
                    <h2 className="font-heading mt-3 text-3xl sm:text-5xl font-semibold text-[#14243D]">
                      Celebration Details
                    </h2>
                    <OrnamentalDivider className="my-6" />
                  </div>

                  <div className="mt-10 grid items-stretch gap-6 md:grid-cols-3">
                    {/* Date Card */}
                    <InteractiveTiltCard className="h-full">
                      <div className="flex h-full flex-col items-center justify-center rounded-2xl paper-surface gold-border-frame px-7 py-10 text-center">
                        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full gold-button">
                          <CalendarDays className="h-7 w-7 text-[#14243D]" />
                        </div>
                        <p className="text-xs font-medium tracking-[0.22em] text-[#8A6826] uppercase">
                          Date
                        </p>
                        <p className="font-heading mt-3 text-3xl font-semibold text-[#14243D]">
                          {INVITATION_CONFIG.date.dayOfWeek}
                        </p>
                        <p className="font-body-serif mt-1 text-lg text-[#14243D]/85">
                          {INVITATION_CONFIG.date.displayDate}
                        </p>
                      </div>
                    </InteractiveTiltCard>

                    {/* Time Card */}
                    <InteractiveTiltCard className="h-full">
                      <div className="flex h-full flex-col items-center justify-center rounded-2xl paper-surface gold-border-frame px-7 py-10 text-center">
                        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full gold-button">
                          <Clock className="h-7 w-7 text-[#14243D]" />
                        </div>
                        <p className="text-xs font-medium tracking-[0.22em] text-[#8A6826] uppercase">
                          Time
                        </p>
                        <p className="font-heading mt-3 text-4xl font-semibold tabular-nums gold-text-embossed">
                          {INVITATION_CONFIG.date.timeDisplay}
                        </p>
                        <p className="mt-2 text-xs text-[#6E5C35]">
                          India Standard Time (IST)
                        </p>
                      </div>
                    </InteractiveTiltCard>

                    {/* Venue Card */}
                    <InteractiveTiltCard className="h-full">
                      <div className="flex h-full flex-col items-center justify-center rounded-2xl paper-surface gold-border-frame px-7 py-10 text-center">
                        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full gold-button">
                          <Church className="h-7 w-7 text-[#14243D]" />
                        </div>
                        <p className="text-xs font-medium tracking-[0.22em] text-[#8A6826] uppercase">
                          Venue
                        </p>
                        <p className="font-heading mt-3 text-2xl font-semibold leading-snug text-[#14243D]">
                          {INVITATION_CONFIG.venue.name}
                        </p>
                        <p className="font-body-serif mt-2 text-sm leading-relaxed text-[#14243D]/80">
                          {INVITATION_CONFIG.venue.addressLines.map((line) => (
                            <span key={line} className="block">
                              {line}
                            </span>
                          ))}
                        </p>
                      </div>
                    </InteractiveTiltCard>
                  </div>
                </div>
              </section>

              {/* 11. Live Countdown Timer */}
              <CountdownSection />

              {/* 12. Interactive Location Map and Navigation */}
              <LocationSection />

              {/* 13. Save the Date – Calendar Integration */}
              <SaveTheDateSection />

              {/* 14. Interactive Guest Blessings and Prayer Wall */}
              <BlessingsWallSection />

              {/* 15. Optional RSVP Section */}
              <RsvpSection />

              {/* 19. Interactive Invitation Sharing */}
              <ShareSection />

              {/* 20. Downloadable Invitation Card */}
              <DownloadCardSection />

              {/* 21. Grand Cinematic Closing Scene */}
              <section className="relative overflow-hidden py-28 sm:py-36 px-5 text-center">
                <div className="cinematic-reveal relative mx-auto max-w-4xl overflow-hidden rounded-3xl gold-border-frame bg-[#FFFDF5]/78 px-6 py-16 sm:px-14 sm:py-24 shadow-[0_32px_90px_-24px_rgba(20,36,61,0.22)]">
                  <img
                    src={INVITATION_CONFIG.assets.doveSky}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
                  />
                  <div className="relative z-10 flex flex-col items-center">
                    <GoldenCrossIcon className="mb-6 h-16 w-12 animate-gentle-float" glow />

                    <p className="font-display text-2xl sm:text-4xl font-bold gold-shimmer-text">
                      {INVITATION_CONFIG.closing.exclamation1}
                    </p>
                    <p className="font-display mt-2 text-2xl sm:text-4xl font-bold gold-text-embossed">
                      {INVITATION_CONFIG.closing.exclamation2}
                    </p>
                    <p className="font-display mt-2 text-2xl sm:text-4xl font-bold gold-text-embossed">
                      {INVITATION_CONFIG.closing.exclamation3}
                    </p>

                    <OrnamentalDivider className="my-8" />

                    <p className="font-body-serif max-w-2xl text-base sm:text-lg leading-relaxed text-[#14243D]/90">
                      {INVITATION_CONFIG.closing.message1}
                    </p>
                    <p className="font-body-serif mt-2 max-w-2xl text-base sm:text-lg italic text-[#14243D]/85">
                      {INVITATION_CONFIG.closing.message2}
                    </p>

                    <p className="mt-10 text-xs font-medium tracking-[0.24em] text-[#6E5C35] uppercase">
                      {INVITATION_CONFIG.closing.signOff}
                    </p>
                    <p className="mt-1 text-xs tracking-[0.22em] text-[#8A6826] uppercase">
                      Invited By
                    </p>
                    <h2 className="font-script mt-2 text-6xl sm:text-7xl lg:text-8xl leading-[1.4] gold-text-embossed overflow-visible">
                      {INVITATION_CONFIG.hosts.combined}
                    </h2>

                    <button
                      type="button"
                      onClick={handleReplayInvitation}
                      className="gold-button mt-12 inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold tracking-wider uppercase cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Experience the Invitation Again
                    </button>
                  </div>
                </div>
              </section>
            </main>

            {/* 22. Premium Footer */}
            <footer className="relative z-10 border-t border-[#D4AF37]/35 bg-[#FFFDF5]/90 px-5 py-14 text-center">
              <div className="mx-auto max-w-2xl flex flex-col items-center">
                <GoldenCrossIcon className="mb-3 h-8 w-6" />
                <p className="font-heading text-2xl font-semibold text-[#14243D]">
                  {INVITATION_CONFIG.eventTitle}
                </p>
                <p className="mt-1 text-xs tracking-[0.2em] text-[#6E5C35] uppercase">
                  {INVITATION_CONFIG.date.displayDate}
                </p>
                <OrnamentalDivider className="my-5" showCross={false} />
                <p className="text-xs tracking-[0.2em] text-[#6E5C35] uppercase">
                  Cordially Invited By
                </p>
                <p className="font-script mt-1 text-4xl gold-text-embossed">
                  {INVITATION_CONFIG.hosts.combined}
                </p>
                <p className="font-body-serif mt-4 italic text-sm text-[#14243D]/75">
                  &ldquo;{INVITATION_CONFIG.closing.footerVerse}&rdquo;
                </p>
              </div>
            </footer>
          </>
        )}
      </div>
    </ErrorBoundary>
  );
}
