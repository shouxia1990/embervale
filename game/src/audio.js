// Tiny synthesized sound effects (WebAudio, no audio files). Silent until the
// player first interacts, as browsers require.
export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ac() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blip(freq, dur, type, vol, slideTo) {
    if (!enabled) return;
    const c = ac();
    if (!c) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.08, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur + 0.02);
    } catch {
      // Audio is decoration; never break the game.
    }
  }

  return {
    unlock() {
      ac();
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    get enabled() {
      return enabled;
    },
    gather() {
      blip(520, 0.09, 'triangle', 0.07, 760);
    },
    craft() {
      blip(300, 0.12, 'triangle', 0.08, 520);
      setTimeout(() => blip(520, 0.12, 'triangle', 0.07, 780), 90);
    },
    eat() {
      blip(440, 0.08, 'sine', 0.06, 620);
    },
    hurt() {
      blip(160, 0.22, 'sawtooth', 0.07, 70);
    },
    wolf() {
      blip(220, 0.4, 'sawtooth', 0.05, 110);
    },
    dawn() {
      blip(392, 0.15, 'sine', 0.06, 523);
      setTimeout(() => blip(523, 0.2, 'sine', 0.06, 659), 130);
    },
    denied() {
      blip(140, 0.12, 'square', 0.05, 110);
    },
  };
}
