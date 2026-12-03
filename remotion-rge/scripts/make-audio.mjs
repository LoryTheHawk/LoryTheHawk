// Generates public/music.wav for the RgeSaasAd composition. Synthesizes a 23s soundtrack: pad + bass + drums at 110 BPM, plus SFX synced to the visuals.
import fs from 'node:fs';
const SR = 44100, DUR = 19, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan) * 0.5 * 2 / 2; R[i] += v * (1 + pan) * 0.5; L[i] += v * 0.0; } };
const put = (i, l, r) => { if (i >= 0 && i < N) { L[i] += l; R[i] += r; } };
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const BPM = 120, beat = 60 / BPM;

// envelope of overall music (quiet under the end card tail fade)
const master = t => Math.min(1, t / 0.4) * (t > 17.7 ? Math.max(0, 1 - (t - 17.7) / 1.3) : 1);

// chords Am F C G (2 bars each = 8 beats)
const chords = [[48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60]];
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const bar = Math.floor(t / (beat * 4));
  const ch = chords[Math.floor(bar / 1) % 4];
  let pad = 0;
  for (const m of ch) for (const d of [-0.08, 0.08]) pad += Math.sin(2 * Math.PI * mtof(m + 12) * (1 + d / 100) * t) * 0.5 + Math.sin(2 * Math.PI * mtof(m) * t * (1 + d / 50)) * 0.3;
  const swell = 0.5 + 0.5 * Math.sin(t * 0.9);
  const pv = pad * 0.018 * (0.6 + 0.4 * swell) * master(t) * (t < 1.6 ? 0.5 : 1);
  // bass (from 2.4s)
  const bt = (t % beat) / beat;
  const bass = t > 1.6 ? Math.sin(2 * Math.PI * mtof(ch[0] - 12) * t) * Math.exp(-bt * 3) * 0.22 * master(t) : 0;
  put(i, pv + bass, pv * 0.95 + bass);
}
// drums
function kick(t0, g = 1) { const s = Math.floor(t0 * SR); for (let k = 0; k < SR * 0.35; k++) { const t = k / SR; const f = 50 + 120 * Math.exp(-t * 30); const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 9) * 0.55 * g; put(s + k, v, v); } }
function hat(t0, g = 1) { const s = Math.floor(t0 * SR); let p = 0; for (let k = 0; k < SR * 0.05; k++) { const n = rnd(); const v = (n - p) * Math.exp(-k / SR * 90) * 0.12 * g; p = n; put(s + k, v * 0.8, v); } }
function clap(t0, g = 1) { const s = Math.floor(t0 * SR); for (let k = 0; k < SR * 0.15; k++) { const t = k / SR; const v = rnd() * Math.exp(-t * 25) * 0.16 * g * (t < 0.02 ? (Math.sin(t * 900) > 0 ? 1 : .4) : 1); put(s + k, v, v); } }
for (let t = 1.6; t < 17.9; t += beat) {
  const b = Math.round((t - 1.6) / beat);
  if (t > 11.1 && t < 11.45) continue; // breath after the click
  kick(t, 0.9);
  if (b % 2 === 1) clap(t, 1);
  hat(t + beat / 2, 1); if (t > 5.7) hat(t + beat / 4, 0.5);
}
// SFX
function click(t0, g = 1, f = 2200) { const s = Math.floor(t0 * SR); for (let k = 0; k < SR * 0.04; k++) { const t = k / SR; const v = (Math.sin(2 * Math.PI * f * t) * 0.5 + rnd() * 0.5) * Math.exp(-t * 160) * 0.35 * g; put(s + k, v, v); } }
function whoosh(t0, d = 0.6, g = 1) { const s = Math.floor(t0 * SR); let lp = 0; for (let k = 0; k < SR * d; k++) { const x = k / (SR * d); const a = Math.sin(Math.PI * x) ** 2; const c = 0.02 + 0.25 * x; lp += c * (rnd() - lp); const v = lp * a * 0.9 * g; put(s + k, v * (1 - x), v * x + v * 0.3); } }
function boom(t0, g = 1) { const s = Math.floor(t0 * SR); for (let k = 0; k < SR * 1.2; k++) { const t = k / SR; const f = 40 + 60 * Math.exp(-t * 8); const v = (Math.sin(2 * Math.PI * f * t) * 0.8 + rnd() * 0.15 * Math.exp(-t * 20)) * Math.exp(-t * 3) * 0.6 * g; put(s + k, v, v); } }
function chime(t0, notes, g = 1) { notes.forEach((m, j) => { const s = Math.floor((t0 + j * 0.11) * SR); for (let k = 0; k < SR * 1.2; k++) { const t = k / SR; const v = (Math.sin(2 * Math.PI * mtof(m) * t) + 0.3 * Math.sin(4 * Math.PI * mtof(m) * t)) * Math.exp(-t * 4) * 0.13 * g; put(s + k, v, v); } }) }
function riser(t0, d) { const s = Math.floor(t0 * SR); let ph = 0; for (let k = 0; k < SR * d; k++) { const x = k / (SR * d); ph += 2 * Math.PI * (300 + 1400 * x * x) / SR; const v = Math.sin(ph) * x * x * 0.06; put(s + k, v, v); } }
function typeTick(t0) { click(t0, 0.35, 3500 + rnd() * 800); }

const F = (f) => f / 30; // frame -> seconds
const G = (f) => (f + 15) / 30; // scenes after the 3s hook
// Hook (0)
for (let k = 0; k < 13; k++) typeTick(F(4 + k * 16 / 13));
for (let k = 0; k < 11; k++) typeTick(F(20 + k * 12 / 11));
whoosh(F(36), 0.35, 0.8); boom(F(48), 0.9); click(F(48), 1, 900); chime(F(54), [72, 76, 79], 1);
// Product (63)
whoosh(G(60), 0.45, 0.9); whoosh(G(67), 0.5, 0.6);
[[97, 72], [113, 76], [129, 79]].forEach(([f, m]) => { click(G(f), 1.5, 1300); chime(G(f) + 0.03, [m, m + 12], 0.8); });
chime(G(137), [79, 84], 0.8);
// Bento (171)
whoosh(G(168), 0.45, 0.9);
[179, 187, 193, 199].forEach((f) => { click(G(f), 0.9, 1100); whoosh(G(f) - 0.05, 0.2, 0.35); });
for (let k = 0; k < 14; k++) click(G(185 + k * 2.6), 0.3, 3000);
whoosh(G(233), 0.4, 0.5);
// CTA (279)
whoosh(G(276), 0.45, 0.9); riser(G(287), 1.05);
click(G(319), 1.7, 1100); boom(G(320), 1.1); chime(G(325), [72, 76, 79, 84], 1.2);
// Location (357)
whoosh(G(354), 0.45, 0.9);
for (let k = 0; k < 7; k++) click(G(371 + k * 3.6), 0.35, 2600);
boom(G(395), 0.9); click(G(395), 1.1, 900); chime(G(401), [74, 79, 86], 1);
// Outro (420)
whoosh(G(417), 0.6, 1); boom(G(422), 1.1); chime(G(436), [72, 79, 84], 0.8); click(G(450), 0.9, 1500);

// normalise + write wav
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const gain = 0.89 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(Math.tanh(L[i] * gain) * 32000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.tanh(R[i] * gain) * 32000), 46 + i * 4); }
fs.writeFileSync(new URL('../public/music.wav', import.meta.url), buf);
console.log('ok peak', peak.toFixed(3));
