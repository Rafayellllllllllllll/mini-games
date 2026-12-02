// Tiny Web Audio forge: rivet clangs, lock chimes, smashes and a low rim drone.
// Nothing is fetched; every tone is synthesized on the fly.

export function createForgeAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let context = null;
  let drone = null;
  let muted = false;

  const unlock = () => {
    if (!AudioContextClass || muted) return null;
    if (!context) context = new AudioContextClass();
    if (context.state === 'suspended') context.resume();
    return context;
  };

  const tone = (freq, duration, type, gain, when = 0) => {
    const audio = unlock();
    if (!audio) return;
    const now = audio.currentTime + when;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  };

  const noiseBurst = (duration, gain, when = 0) => {
    const audio = unlock();
    if (!audio) return;
    const length = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    }
    const source = audio.createBufferSource();
    const amp = audio.createGain();
    const filter = audio.createBiquadFilter();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    amp.gain.setValueAtTime(gain, audio.currentTime + when);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + when + duration);
    source.connect(filter);
    filter.connect(amp);
    amp.connect(audio.destination);
    source.start(audio.currentTime + when);
  };

  return {
    unlock,
    mute(value) {
      muted = value;
      if (muted && drone && context) {
        drone.stop();
        drone = null;
      }
    },
    startDrone() {
      const audio = unlock();
      if (!audio || drone) return;
      const osc = audio.createOscillator();
      const amp = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = 64;
      amp.gain.value = 0.03;
      osc.connect(amp);
      amp.connect(audio.destination);
      osc.start();
      drone = osc;
    },
    rivet() {
      tone(420, 0.08, 'square', 0.05);
      tone(180, 0.1, 'triangle', 0.04);
    },
    pin(peak) {
      tone(peak ? 720 : 520, 0.14, 'triangle', 0.06);
      tone(peak ? 1080 : 780, 0.18, 'sine', 0.04, 0.02);
    },
    smash() {
      noiseBurst(0.28, 0.12);
      tone(90, 0.3, 'sawtooth', 0.07);
    },
    hurt() {
      tone(160, 0.2, 'square', 0.06);
      tone(90, 0.3, 'sawtooth', 0.05);
    },
    wave() {
      tone(330, 0.16, 'sine', 0.04);
      tone(495, 0.2, 'sine', 0.035, 0.08);
    },
    over() {
      tone(220, 0.35, 'triangle', 0.05);
      tone(164, 0.5, 'sine', 0.05, 0.1);
    },
  };
}
