// Sound, synthesised in code with WebAudio: no audio files, no network.
// A short blip for a step is too much; sounds mark pickups, doors, traps,
// the exit fanfare and a soft thud for a bumped wall.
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
    if (context && context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(frequency, duration, type, gainValue, delay = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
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
    ember() {
      tone(880, 0.12, 'sine', 0.12);
      tone(1318, 0.14, 'sine', 0.08, 0.06);
    },
    key() {
      tone(523, 0.1, 'triangle', 0.12);
      tone(784, 0.16, 'triangle', 0.12, 0.08);
    },
    door() {
      tone(220, 0.2, 'sawtooth', 0.06);
      tone(330, 0.24, 'sawtooth', 0.06, 0.1);
    },
    trap() {
      tone(160, 0.25, 'square', 0.08);
      tone(110, 0.3, 'square', 0.08, 0.08);
    },
    bump() {
      tone(90, 0.07, 'sine', 0.08);
    },
    exit() {
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.12, i * 0.09));
    },
    victory() {
      [523, 659, 784, 1046, 1318, 1568].forEach((freq, i) => tone(freq, 0.3, 'triangle', 0.12, i * 0.11));
    },
  };
}
