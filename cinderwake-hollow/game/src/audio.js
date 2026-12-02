// Tiny Web Audio cues (no files, no network): picks, swings, crafts, and a low night bed.
export function createAudio() {
  let ctx = null;
  let bed = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, delay) {
    const audio = ensure();
    if (!audio) return;
    const now = audio.currentTime + (delay || 0);
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    start() {
      ensure();
    },
    gather() {
      tone(620, 0.09, 'triangle', 0.05);
      tone(880, 0.12, 'sine', 0.04, 0.04);
    },
    craft() {
      tone(392, 0.1, 'square', 0.03);
      tone(523, 0.14, 'triangle', 0.04, 0.07);
    },
    eat() {
      tone(300, 0.12, 'sine', 0.04);
    },
    swing() {
      tone(240, 0.08, 'sawtooth', 0.03);
    },
    hit() {
      tone(180, 0.14, 'square', 0.05);
    },
    hurt() {
      tone(140, 0.16, 'sawtooth', 0.05);
    },
    setNight(night) {
      const audio = ensure();
      if (!audio) return;
      if (night && !bed) {
        const osc = audio.createOscillator();
        const amp = audio.createGain();
        osc.type = 'sine';
        osc.frequency.value = 62;
        amp.gain.value = 0.012;
        osc.connect(amp);
        amp.connect(audio.destination);
        osc.start();
        bed = { osc, amp };
      } else if (!night && bed) {
        try {
          bed.osc.stop();
        } catch {
          // already ended
        }
        bed = null;
      }
    },
    mute() {
      muted = true;
      if (bed) {
        try {
          bed.osc.stop();
        } catch {
          // already ended
        }
        bed = null;
      }
    },
  };
}
