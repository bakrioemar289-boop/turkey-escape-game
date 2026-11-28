// Sound, synthesized live with WebAudio: no audio files, no network. Every effect
// is a short oscillator blip, so the game stays a handful of static files.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(280, 0.14, 'square', 0.05, 560);
    },
    corn() {
      tone(880, 0.09, 'sine', 0.08, 1320);
      setTimeout(() => tone(1320, 0.08, 'sine', 0.06), 70);
    },
    hit() {
      tone(160, 0.22, 'sawtooth', 0.1, 60);
    },
    level() {
      tone(523, 0.1, 'triangle', 0.08);
      setTimeout(() => tone(659, 0.1, 'triangle', 0.08), 90);
      setTimeout(() => tone(784, 0.16, 'triangle', 0.08), 180);
    },
    caught() {
      tone(392, 0.16, 'sawtooth', 0.09, 330);
      setTimeout(() => tone(311, 0.16, 'sawtooth', 0.09, 262), 150);
      setTimeout(() => tone(233, 0.3, 'sawtooth', 0.09, 175), 300);
    },
    escaped() {
      tone(523, 0.12, 'triangle', 0.09);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.09), 110);
      setTimeout(() => tone(784, 0.12, 'triangle', 0.09), 220);
      setTimeout(() => tone(1047, 0.28, 'triangle', 0.1), 330);
    },
  };
}
