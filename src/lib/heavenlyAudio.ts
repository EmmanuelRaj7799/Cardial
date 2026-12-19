/**
 * Background Music Engine powered by the YouTube IFrame Player API
 * Video: https://www.youtube.com/watch?v=ZiTaD6O9aJs
 * Features: User-gesture playback on "Open Invitation", seamless looping,
 * smooth volume fade-in/out, mute/unmute, and automatic Web Audio fallback
 * if YouTube embeds are blocked or restricted.
 */

export const YOUTUBE_MUSIC_VIDEO_ID = 'ZiTaD6O9aJs';

export interface AudioState {
  playing: boolean;
  muted: boolean;
  started: boolean;
  source: 'youtube' | 'fallback';
}

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (vol: number) => void;
  getVolume: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      height: string | number;
      width: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayer }) => void;
        onStateChange?: (event: { data: number; target: YTPlayer }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

class ProceduralFallbackAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private loopTimer: number | null = null;
  private barIndex = 0;

  private readonly chords: Array<{ bass: number; pad: number[]; arp: number[] }> = [
    { bass: 87.31, pad: [174.61, 220.0, 261.63, 329.63], arp: [261.63, 329.63, 349.23, 440.0, 523.25] },
    { bass: 82.41, pad: [164.81, 196.0, 261.63, 329.63], arp: [261.63, 329.63, 392.0, 523.25, 392.0] },
    { bass: 73.42, pad: [146.83, 174.61, 220.0, 261.63], arp: [220.0, 261.63, 293.66, 349.23, 440.0] },
    { bass: 116.54, pad: [174.61, 233.08, 293.66, 349.23], arp: [233.08, 293.66, 349.23, 440.0, 587.33] },
  ];

  private ensure() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
      const convolver = this.ctx.createConvolver();
      const len = this.ctx.sampleRate * 2.5;
      const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * 0.35;
        }
      }
      convolver.buffer = buf;
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.5;
      this.reverbSend.connect(convolver);
      convolver.connect(this.masterGain);
    }
    return this.ctx;
  }

  private playNote(freq: number, start: number, dur: number, peak: number, type: OscillatorType) {
    if (!this.ctx || !this.masterGain || !this.reverbSend) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peak, start + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    env.connect(this.reverbSend);
    osc.start(start);
    osc.stop(start + dur + 0.15);
  }

  private schedule() {
    if (!this.ctx) return;
    const chord = this.chords[this.barIndex % this.chords.length];
    const now = this.ctx.currentTime + 0.05;
    this.playNote(chord.bass, now, 5.2, 0.05, 'triangle');
    chord.pad.forEach((f) => this.playNote(f, now, 5.2, 0.02, 'sine'));
    chord.arp.forEach((f, i) => this.playNote(f, now + i * 0.9, 2.6, 0.035, 'sine'));
    this.barIndex++;
  }

  start(muted: boolean) {
    const ctx = this.ensure();
    if (!ctx || !this.masterGain) return;
    void ctx.resume();
    this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value || 0.0001, ctx.currentTime);
    this.masterGain.gain.linearRampToValueAtTime(muted ? 0.0001 : 0.35, ctx.currentTime + 1.2);
    if (this.loopTimer !== null) window.clearInterval(this.loopTimer);
    this.schedule();
    this.loopTimer = window.setInterval(() => this.schedule(), 5200);
  }

  pause() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.5);
    }
  }

  setMuted(muted: boolean) {
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.linearRampToValueAtTime(muted ? 0.0001 : 0.35, this.ctx.currentTime + 0.35);
  }
}

class HeavenlyMusicEngine {
  private ytPlayer: YTPlayer | null = null;
  private ytReady = false;
  private ytFailed = false;
  private apiLoading = false;
  private containerId = 'heavenly-youtube-music-player';
  private pendingStart = false;
  private fadeTimer: number | null = null;
  private fallback = new ProceduralFallbackAudio();

  private isPlaying = false;
  private isMuted = false;
  private hasStarted = false;
  private activeSource: 'youtube' | 'fallback' = 'youtube';
  private listeners = new Set<(state: AudioState) => void>();

  private clearFade() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private fadeYouTubeVolume(target: number, durationMs = 1200, onDone?: () => void) {
    if (!this.ytPlayer || !this.ytReady) return;
    this.clearFade();
    const startVol = this.ytPlayer.getVolume?.() ?? (target > 0 ? 0 : 75);
    const steps = 16;
    const stepMs = durationMs / steps;
    let current = 0;

    this.fadeTimer = window.setInterval(() => {
      current++;
      const ratio = current / steps;
      const next = Math.round(startVol + (target - startVol) * ratio);
      try {
        this.ytPlayer?.setVolume(Math.max(0, Math.min(100, next)));
      } catch {
        // Ignore transient API errors
      }
      if (current >= steps) {
        this.clearFade();
        onDone?.();
      }
    }, stepMs);
  }

  public initPlayer(containerId = 'heavenly-youtube-music-player') {
    if (typeof window === 'undefined') return;
    this.containerId = containerId;
    if (this.ytPlayer || this.ytFailed || this.apiLoading) return;

    const create = () => {
      if (!window.YT || !window.YT.Player || this.ytPlayer) return;
      const el = document.getElementById(this.containerId);
      if (!el) return;
      try {
        this.ytPlayer = new window.YT.Player(this.containerId, {
          height: '200',
          width: '200',
          videoId: YOUTUBE_MUSIC_VIDEO_ID,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            loop: 1,
            modestbranding: 1,
            playsinline: 1,
            playlist: YOUTUBE_MUSIC_VIDEO_ID,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              this.ytReady = true;
              this.activeSource = 'youtube';
              try {
                ev.target.setVolume(this.isMuted ? 0 : 75);
                if (this.isMuted) ev.target.mute();
                else ev.target.unMute();
                if (this.pendingStart && this.isPlaying) {
                  ev.target.setVolume(0);
                  ev.target.playVideo();
                  if (!this.isMuted) {
                    this.fadeYouTubeVolume(75, 1400);
                  }
                }
              } catch {
                // Ignore
              }
              this.emit();
            },
            onStateChange: (ev) => {
              if (!window.YT) return;
              if (ev.data === window.YT.PlayerState.ENDED) {
                try {
                  ev.target.playVideo();
                } catch {
                  // Loop guard
                }
              }
            },
            onError: () => {
              // If uploader restricts embedding or network blocks YouTube, gracefully fall back
              this.ytFailed = true;
              this.ytReady = false;
              this.activeSource = 'fallback';
              if (this.isPlaying) {
                this.fallback.start(this.isMuted);
              }
              this.emit();
            },
          },
        });
      } catch {
        this.ytFailed = true;
        this.activeSource = 'fallback';
      }
    };

    if (window.YT && window.YT.Player) {
      create();
      return;
    }

    this.apiLoading = true;
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      this.apiLoading = false;
      prevCallback?.();
      create();
    };

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        this.apiLoading = false;
        this.ytFailed = true;
        this.activeSource = 'fallback';
        if (this.isPlaying) {
          this.fallback.start(this.isMuted);
        }
        this.emit();
      };
      document.head.appendChild(script);
    }
  }

  public async start() {
    this.hasStarted = true;
    this.isPlaying = true;
    this.pendingStart = true;

    if (!this.ytPlayer && !this.ytFailed) {
      this.initPlayer(this.containerId);
    }

    if (this.ytReady && this.ytPlayer && !this.ytFailed) {
      this.activeSource = 'youtube';
      this.fallback.pause();
      try {
        if (this.isMuted) {
          this.ytPlayer.mute();
          this.ytPlayer.setVolume(0);
          this.ytPlayer.playVideo();
        } else {
          this.ytPlayer.unMute();
          this.ytPlayer.setVolume(0);
          this.ytPlayer.playVideo();
          this.fadeYouTubeVolume(75, 1400);
        }
      } catch {
        // Fallback if playVideo throws
        this.activeSource = 'fallback';
        this.fallback.start(this.isMuted);
      }
    } else if (this.ytFailed) {
      this.activeSource = 'fallback';
      this.fallback.start(this.isMuted);
    }

    this.emit();
  }

  public pause() {
    this.isPlaying = false;
    this.pendingStart = false;
    this.clearFade();

    if (this.ytReady && this.ytPlayer && !this.ytFailed) {
      this.fadeYouTubeVolume(0, 500, () => {
        try {
          if (!this.isPlaying) this.ytPlayer?.pauseVideo();
        } catch {
          // Ignore
        }
      });
    }
    this.fallback.pause();
    this.emit();
  }

  public togglePlay() {
    if (this.isPlaying) this.pause();
    else void this.start();
  }

  public toggleMute() {
    this.isMuted = !this.isMuted;

    if (this.ytReady && this.ytPlayer && !this.ytFailed) {
      try {
        if (this.isMuted) {
          this.clearFade();
          this.ytPlayer.mute();
        } else {
          this.ytPlayer.unMute();
          if (this.isPlaying) {
            this.fadeYouTubeVolume(75, 500);
          } else {
            this.ytPlayer.setVolume(75);
          }
        }
      } catch {
        // Ignore
      }
    }
    this.fallback.setMuted(this.isMuted);
    this.emit();
  }

  public getState(): AudioState {
    return {
      playing: this.isPlaying,
      muted: this.isMuted,
      started: this.hasStarted,
      source: this.activeSource,
    };
  }

  public subscribe(listener: (state: AudioState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const s = this.getState();
    this.listeners.forEach((l) => l(s));
  }
}

export const musicEngine = new HeavenlyMusicEngine();
