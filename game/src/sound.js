// Sound effects for VOWEL HEIST, made with the Web Audio API: no audio files, no
// network, nothing to download. Every sound is a short oscillator tone, created lazily
// on the first player action (browsers only allow audio after a gesture), and guarded so
// a browser without audio never breaks the game. The mute setting survives in localStorage.
const MUTE_KEY = 'vowel-heist.muted';

let audio = null;
let muted = false;
try {
  muted = window.localStorage.getItem(MUTE_KEY) === '1';
} catch {
  muted = false;
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value === true;
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Storage can be off: the setting then lasts this visit only.
  }
  return muted;
}

/** One tone: frequency in Hz, length in seconds, and a wave shape. */
function tone(freq, seconds, type, volume, delay = 0) {
  if (muted) return;
  try {
    if (!audio) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return;
      audio = new Ctor();
    }
    if (audio.state === 'suspended') void audio.resume();
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  } catch {
    // Audio is decoration: never let it stop the game.
  }
}

// The sounds: a click for buttons, a rising pair for a recovered word, a low buzz for a
// wrong guess, a high blip for a hint, a quick zap for a streak milestone, and a four-note
// climb for a perfect game.
export function playSound(name) {
  if (name === 'click') tone(660, 0.06, 'sine', 0.05);
  else if (name === 'correct') {
    tone(523, 0.12, 'sine', 0.08);
    tone(784, 0.18, 'sine', 0.08, 0.09);
  } else if (name === 'wrong') tone(160, 0.22, 'sawtooth', 0.05);
  else if (name === 'hint') tone(880, 0.09, 'sine', 0.06);
  else if (name === 'slam') {
    tone(660, 0.09, 'square', 0.05);
    tone(990, 0.16, 'square', 0.05, 0.07);
  } else if (name === 'win') {
    tone(523, 0.14, 'sine', 0.08);
    tone(659, 0.14, 'sine', 0.08, 0.12);
    tone(784, 0.14, 'sine', 0.08, 0.24);
    tone(1047, 0.24, 'sine', 0.08, 0.36);
  }
}
