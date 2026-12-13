'use strict';
const prefs = {
  fx: 55,
  music: 23,
  amb: 32,
  muted: false,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
};
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem('campusPrefs') || '{}'));
} catch {}
let mixer = null;
const canSound = () => !!mixer && !prefs.muted && prefs.fx > 0;
const audioFX = () => mixer.fx;
function storePrefs() {
  try {
    localStorage.setItem('campusPrefs', JSON.stringify(prefs));
  } catch {}
  document.body.classList.toggle('reduced', prefs.reduced);
  balance();
}
function balance() {
  if (!mixer) return;
  for (const name of ['music', 'fx', 'amb']) {
    const volume =
      prefs.muted || document.hidden
        ? 0
        : (prefs[name] / 100) * (studio.menuFrozen && name !== 'fx' ? 0.35 : 1);
    mixer[name].gain.setTargetAtTime(volume, _ac.currentTime, 0.065);
  }
}
function toggleMute() {
  prefs.muted = !prefs.muted;
  storePrefs();
  syncHUD();
}
function chime(n) {
  _tone(261.6 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][n % 12] / 12), 'sine', 0.4, 0.15);
}
function unlockAudio() {
  if (mixer) {
    if (_ac.state === 'suspended') _ac.resume();
    return;
  }
  if (!(window.AudioContext || window.webkitAudioContext)) return;
  const c = getAC();
  mixer = {};
  for (const name of ['music', 'fx', 'amb']) {
    const gain = c.createGain();
    gain.gain.value = 0;
    gain.connect(c.destination);
    mixer[name] = gain;
  }
  balance();
  const noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate),
    samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(),
    filter = c.createBiquadFilter(),
    hum = c.createGain();
  src.buffer = noise;
  src.loop = true;
  filter.type = 'lowpass';
  filter.frequency.value = 485;
  hum.gain.value = 0.18;
  src.connect(filter);
  filter.connect(hum);
  hum.connect(mixer.amb);
  src.start();
  let step = 0;
  // Eight-bar modal score. A quiet pulse joins the pad under load.
  function note(n, len, amp, offset = 0, pan = 0) {
    const t = c.currentTime + offset,
      osc = c.createOscillator(),
      gain = c.createGain(),
      p = c.createStereoPanner?.();
    osc.type = 'sine';
    osc.frequency.value = 440 * 2 ** ((n - 69) / 12);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(amp, t + len * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain);
    if (p) {
      p.pan.value = pan;
      gain.connect(p);
      p.connect(mixer.music);
    } else gain.connect(mixer.music);
    osc.start(t);
    osc.stop(t + len + 0.01);
  }
  setInterval(() => {
    if (document.hidden || prefs.muted) return;
    filter.frequency.setTargetAtTime(310 + Math.min(500, pUsed() * 1.7), c.currentTime, 0.5);
    if (!prefs.music || stopped()) return;
    const chord = [
      [45, 52, 59, 60],
      [41, 48, 55, 57],
      [48, 55, 62, 64],
      [43, 50, 57, 59],
    ][(step >> 3) % 4];
    if (step % 8 === 0) chord.forEach((v, i) => note(v, 6, 0.067, i * 0.14, (i - 1.5) * 0.24));
    if (step % 4 === 2 || (g.campus.active && step % 2 === 1))
      note(chord[((step * 7) >> 1) % 4] + 12, 1.7, 0.057, 0, ((step % 5) - 2) * 0.23);
    if (g.cyberRaids.length || isGridOutageActive()) note(45, 0.4, 0.07);
    step++;
  }, 630);
}
document.addEventListener('pointerdown', unlockAudio, { capture: true });
document.addEventListener('keydown', unlockAudio, { capture: true });
