/**
 * Lightweight opt-in Web Audio API synthesizer for subtle tactile micro-feedback.
 * Zero external audio assets; AudioContext is only initialized after an explicit
 * user gesture once sound is enabled.
 */
export function createSoundEngine() {
  let enabled = false;
  let audioCtx = null;
  let lastMaskTickMs = 0;

  const ensureContext = () => {
    if (!enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  };

  const playTone = ({
    startFreq,
    endFreq,
    duration,
    gainPeak,
    type = 'sine',
  }) => {
    const ctx = ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // Fail silently if audio graph is blocked by environment.
    }
  };

  return {
    setEnabled(nextEnabled, { announce = false } = {}) {
      enabled = Boolean(nextEnabled);
      if (enabled && announce) {
        playTone({
          startFreq: 520,
          endFreq: 740,
          duration: 0.055,
          gainPeak: 0.035,
          type: 'triangle',
        });
      }
    },

    isEnabled() {
      return enabled;
    },

    playDetent() {
      if (!enabled) return;
      playTone({
        startFreq: 620,
        endFreq: 340,
        duration: 0.024,
        gainPeak: 0.032,
        type: 'sine',
      });
    },

    playMaskEnter() {
      if (!enabled) return;
      const now = performance.now();
      if (now - lastMaskTickMs < 110) return;
      lastMaskTickMs = now;

      playTone({
        startFreq: 860,
        endFreq: 760,
        duration: 0.03,
        gainPeak: 0.02,
        type: 'triangle',
      });
    },

    playThemeFlood(toDark) {
      if (!enabled) return;
      playTone({
        startFreq: toDark ? 420 : 220,
        endFreq: toDark ? 170 : 480,
        duration: 0.13,
        gainPeak: 0.045,
        type: 'sine',
      });
    },
  };
}
