// Sound without sound files: every beep is a WebAudio oscillator, so the
// game loads nothing over the network and ships no audio assets. M mutes.
export function createAudio() {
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
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }
  function tone(freq, duration, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainValue || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }
  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    scan() {
      tone(880, 0.25, 'sine', 0.07, 1320);
    },
    chart() {
      tone(523, 0.12, 'triangle', 0.09);
      setTimeout(() => tone(784, 0.2, 'triangle', 0.09), 110);
    },
    hit() {
      tone(160, 0.25, 'sawtooth', 0.1, 60);
    },
    dock() {
      tone(392, 0.15, 'sine', 0.08, 523);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.09), i * 140));
    },
  };
}
