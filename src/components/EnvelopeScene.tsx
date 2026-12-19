import { useState } from 'react';
import { INVITATION_CONFIG } from '../config/invitationConfig';
import {
  FloatingPetalsOverlay,
  GoldenCrossIcon,
  OrnamentalDivider,
} from './SacredOrnaments';

interface EnvelopeSceneProps {
  onOpenComplete: () => void;
  onStartMusic: () => void;
}

export function EnvelopeScene({
  onOpenComplete,
  onStartMusic,
}: EnvelopeSceneProps) {
  const [stage, setStage] = useState<
    'sealed' | 'breaking' | 'opening' | 'revealed' | 'zooming'
  >('sealed');

  const handleOpen = () => {
    if (stage !== 'sealed') return;
    onStartMusic();
    setStage('breaking');
    window.setTimeout(() => setStage('opening'), 480);
    window.setTimeout(() => setStage('revealed'), 1280);
    window.setTimeout(() => setStage('zooming'), 2350);
    window.setTimeout(() => onOpenComplete(), 3150);
  };

  const handleSkip = () => {
    onStartMusic();
    onOpenComplete();
  };

  const isOpened = stage === 'opening' || stage === 'revealed' || stage === 'zooming';

  return (
    <div
      className={`fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden px-4 py-8 transition-opacity duration-700 ${
        stage === 'zooming' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 44%, #FFFDF5 0%, #EFE8D8 38%, #DCEBF5 78%, #BFD4E6 100%)',
      }}
    >
      {/* Ambient dove flight sky backdrop */}
      <img
        src={INVITATION_CONFIG.assets.doveSky}
        alt=""
        referrerPolicy="no-referrer"
        className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ${
          isOpened ? 'opacity-55 scale-105' : 'opacity-28 scale-100'
        }`}
      />

      {/* Golden heavenly spotlight behind envelope */}
      <div
        className={`pointer-events-none absolute h-[560px] w-[560px] rounded-full transition-all duration-1000 ${
          isOpened ? 'scale-150 opacity-100' : 'scale-100 opacity-65'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(255,244,196,0.92) 0%, rgba(212,175,55,0.28) 38%, transparent 72%)',
        }}
      />

      {/* Petal shower on envelope opening */}
      {isOpened && <FloatingPetalsOverlay count={26} burst />}

      {/* 3D Interactive Envelope */}
      <div
        className={`perspective-1600 relative z-10 w-full max-w-[490px] transition-transform duration-1000 ease-out ${
          stage === 'zooming' ? 'scale-125 -translate-y-4' : 'scale-100'
        }`}
      >
        {/* Decorative floral accents peeking behind envelope corners */}
        <img
          src={INVITATION_CONFIG.assets.floralFrame}
          alt=""
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute -inset-8 h-[calc(100%+4rem)] w-[calc(100%+4rem)] rounded-2xl object-cover opacity-35 mix-blend-multiply"
        />

        <div className="relative mx-auto aspect-[4/3] w-full">
          {/* Emerging Invitation Card */}
          <div
            className={`absolute inset-x-4 top-3 bottom-3 z-10 flex flex-col items-center justify-center rounded-xl paper-surface gold-border-frame px-6 py-5 text-center transition-all duration-1000 ease-out ${
              stage === 'revealed' || stage === 'zooming'
                ? '-translate-y-24 scale-[1.03] shadow-[0_30px_70px_-15px_rgba(20,36,61,0.28)]'
                : stage === 'opening'
                ? '-translate-y-12'
                : 'translate-y-0'
            }`}
          >
            <GoldenCrossIcon className="mb-2 h-8 w-6" glow />
            <p className="text-[11px] tracking-[0.22em] text-[#7D6534] uppercase">
              {INVITATION_CONFIG.invitationHeading}
            </p>
            <h2 className="font-display mt-2 text-lg sm:text-xl leading-snug gold-text-embossed">
              {INVITATION_CONFIG.eventTitle}
            </h2>
            <OrnamentalDivider className="my-2.5 scale-90" />
            <p className="font-body-serif text-xs sm:text-sm text-[#14243D]/85">
              {INVITATION_CONFIG.date.dayOfWeek}, {INVITATION_CONFIG.date.displayDate} ·{' '}
              {INVITATION_CONFIG.date.timeDisplay}
            </p>
            <p className="mt-2 text-[11px] tracking-[0.18em] text-[#6E5C35] uppercase">
              With Love,
            </p>
            <p className="font-script text-3xl sm:text-4xl leading-[1.4] gold-text-embossed">
              {INVITATION_CONFIG.hosts.combined}
            </p>
          </div>

          {/* Envelope Base Body */}
          <div className="relative z-20 h-full w-full overflow-hidden rounded-xl paper-surface gold-border-frame shadow-[0_28px_70px_-18px_rgba(20,36,61,0.3)]">
            {/* Inner diagonal fold lines */}
            <svg
              viewBox="0 0 400 300"
              className="pointer-events-none absolute inset-0 h-full w-full"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0 300 L200 155 L400 300 Z"
                fill="rgba(248, 243, 231, 0.92)"
                stroke="rgba(184, 155, 94, 0.42)"
                strokeWidth="1.2"
              />
              <path
                d="M0 0 L190 155 L0 300 Z"
                fill="rgba(255, 253, 245, 0.72)"
                stroke="rgba(184, 155, 94, 0.3)"
                strokeWidth="1"
              />
              <path
                d="M400 0 L210 155 L400 300 Z"
                fill="rgba(255, 253, 245, 0.72)"
                stroke="rgba(184, 155, 94, 0.3)"
                strokeWidth="1"
              />
            </svg>

            {/* Front Typography on Envelope */}
            <div className="relative z-10 flex h-full flex-col items-center justify-end px-6 pb-6 sm:pb-8 text-center">
              <p className="text-[11px] font-medium tracking-[0.22em] text-[#786130] uppercase">
                {INVITATION_CONFIG.invitationHeading}
              </p>
              <p className="font-display mt-1 text-base sm:text-lg font-bold tracking-wide text-[#14243D]">
                {INVITATION_CONFIG.eventTitle}
              </p>
              <p className="mt-2 text-[11px] tracking-[0.18em] text-[#6E5C35] uppercase">
                With Love,
              </p>
              <p className="font-script text-3xl sm:text-4xl leading-[1.4] gold-text-embossed">
                {INVITATION_CONFIG.hosts.combined}
              </p>
            </div>
          </div>

          {/* 3D Top Flap */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-30 origin-top transition-transform duration-1000 ease-in-out"
            style={{
              height: '58%',
              transform: isOpened ? 'rotateX(172deg)' : 'rotateX(0deg)',
              transformStyle: 'preserve-3d',
            }}
          >
            <svg
              viewBox="0 0 400 180"
              className="h-full w-full drop-shadow-[0_12px_18px_rgba(20,36,61,0.14)]"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="flapPaperGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFFDF5" />
                  <stop offset="100%" stopColor="#F1E9D6" />
                </linearGradient>
                <linearGradient id="goldTrimGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#B89B5E" />
                  <stop offset="50%" stopColor="#F0D87F" />
                  <stop offset="100%" stopColor="#B89B5E" />
                </linearGradient>
              </defs>
              <path
                d="M0 0 H400 L200 176 Z"
                fill="url(#flapPaperGrad)"
                stroke="url(#goldTrimGrad)"
                strokeWidth="2"
              />
              <path
                d="M16 8 H384 L200 162 Z"
                fill="none"
                stroke="#D4AF37"
                strokeWidth="0.9"
                strokeDasharray="4 4"
                opacity="0.7"
              />
            </svg>

            {/* Embossed Golden Wax Seal */}
            <button
              type="button"
              onClick={handleOpen}
              aria-label="Break golden wax seal and open invitation"
              className={`pointer-events-auto absolute left-1/2 bottom-0 flex h-16 w-16 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border-2 border-[#FFF1BE]/80 shadow-[0_10px_28px_rgba(138,104,38,0.55)] transition-all duration-500 cursor-pointer ${
                stage === 'breaking'
                  ? 'scale-125 opacity-0 rotate-12'
                  : isOpened
                  ? 'scale-0 opacity-0'
                  : 'hover:scale-105'
              }`}
              style={{
                background:
                  'radial-gradient(circle at 35% 30%, #F7E396 0%, #D4AF37 45%, #9C7627 90%)',
              }}
            >
              <GoldenCrossIcon className="h-8 w-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Primary Open Action */}
      <div
        className={`relative z-20 mt-10 flex flex-col items-center gap-3 transition-all duration-500 ${
          stage !== 'sealed' ? 'opacity-0 pointer-events-none translate-y-2' : 'opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={handleOpen}
          className="gold-button rounded-full px-9 py-3.5 text-sm font-semibold tracking-[0.14em] uppercase cursor-pointer"
        >
          Open Invitation
        </button>
        <button
          type="button"
          onClick={handleSkip}
          className="text-xs font-medium tracking-wider text-[#14243D]/70 underline underline-offset-4 transition hover:text-[#14243D] cursor-pointer"
        >
          Skip Animation
        </button>
      </div>
    </div>
  );
}
