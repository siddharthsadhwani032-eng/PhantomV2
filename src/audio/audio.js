import { settings } from '../ui/menu.js';
let ctx, master, noise;

export function startAudio() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  master = ctx.createGain();
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  play(180, 0.05, 0, true); // wind
  setVolume();
}
export function setVolume() { if (master) master.gain.value = settings.volume; }

function play(freq, gain, seconds, loop = false) {
  if (!ctx) return;
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise; src.loop = loop;
  filter.type = 'lowpass'; filter.frequency.value = freq;
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  if (loop) return src.start();
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  src.start(0, Math.random()); src.stop(ctx.currentTime + seconds);
}
export const footstep = run => play(run ? 700 : 450, run ? 0.5 : 0.25, 0.12);
export const click = () => play(3000, 0.2, 0.04);
export const creak = () => play(320, 0.45, 0.7);
