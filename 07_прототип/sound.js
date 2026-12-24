const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// Собирает звук из трёх признаков
async function synth({ r, p, s }, dur = 2.6) {
  const sr = 44100, C = new OfflineAudioContext(1, sr * dur, sr), f = 70 * Math.pow(28, p);
  const out = C.createGain(); out.gain.value = .8; out.connect(C.destination);
  const env = C.createGain(); env.connect(out);
  if (r < .5) { env.gain.setValueAtTime(0, 0); env.gain.linearRampToValueAtTime(.8, .08); env.gain.setValueAtTime(.8, dur - .15); env.gain.linearRampToValueAtTime(0, dur); }
  else { env.gain.setValueAtTime(0, 0); const gap = 1 / r, tail = Math.min(gap * .75, .1 + .22 * p);
    for (let t = .05; t < dur - .05; t += gap) { env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1, t + .006); env.gain.exponentialRampToValueAtTime(.001, t + tail); env.gain.setValueAtTime(0, t + tail + .001); } }
  const am = C.createGain(); am.gain.value = 1 - s * .5; am.connect(env);
  const lfo = C.createOscillator(), depth = C.createGain(); lfo.type = 'square'; lfo.frequency.value = 38; depth.gain.value = s * .5; lfo.connect(depth).connect(am.gain); lfo.start();
  [[1, .55], [2.76, .2 * p + .05], [.5, .3 * (1 - p)]].forEach(([k, g]) => { const o = C.createOscillator(), a = C.createGain(); o.type = s > .5 ? 'sawtooth' : 'triangle'; o.frequency.value = f * k; a.gain.value = g; o.connect(a).connect(am); o.start(); });
  const nb = C.createBuffer(1, sr * dur, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const ns = C.createBufferSource(), bp = C.createBiquadFilter(), ng = C.createGain(); ns.buffer = nb; bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = .8; ng.gain.value = s * .7; ns.connect(bp).connect(ng).connect(am); ns.start();
  return C.startRendering();
}
// Извлекает те же три признака из записи голоса. null = слишком тихо
function analyze(x, sr) {
  const step = Math.round(sr / 500), n = Math.floor(x.length / step), e = new Float32Array(n);
  for (let i = 0; i < n; i++) { let a = 0; for (let j = 0; j < step; j++) a += x[i * step + j] ** 2; e[i] = Math.sqrt(a / step); }
  const smooth = (a, w) => { const o = new Float32Array(a.length); let q = 0; for (let i = 0; i < a.length; i++) { q += a[i]; if (i >= w) q -= a[i - w]; o[Math.max(0, i - (w >> 1))] = q / Math.min(i + 1, w); } return o; };
  const slow = smooth(e, 30), max = Math.max(...slow); if (max < .012) return null;
  let a = 0, b = n - 1; while (a < n && slow[a] < max * .12) a++; while (b > a && slow[b] < max * .12) b--;
  const secs = Math.max(.3, (b - a) / 500);
  // удары: подъёмы громкости после спада
  let hits = 0, low = true, peak = 0, valley = slow[a];
  for (let i = a; i <= b; i++) { const v = slow[i];
    if (low) { valley = Math.min(valley, v); if (v > max * .25 && v > valley * 1.7 || i === a) { hits++; low = false; peak = v; } }
    else { peak = Math.max(peak, v); if (v < peak * .55) { low = true; valley = v; } } }
  const r = hits <= 1 ? (secs > .7 ? 0 : 1) : clamp(hits / secs, .5, 12);
  // шершавость: насколько волна НЕ повторяет сама себя (чистый тон ≈ 0, скрежет ≈ 0,5)
  const u = roughness(x, sr), s = r < .5 ? Math.pow(clamp((u - .01) / .45), .6) : Math.pow(clamp((u - .15) / .35), .8);
  // высота: частота переходов через ноль на громких участках
  let z = 0, len = 0; for (let i = a; i <= b; i++) if (slow[i] > max * .3) for (let j = 1; j < step; j++) { const k = i * step + j; if ((x[k] >= 0) !== (x[k - 1] >= 0)) z++; len++; }
  const p = clamp(Math.log(Math.max(z / len * sr / 2, 1) / 90) / Math.log(28));
  return { r: Math.round(r * 2) / 2, p, s };
}
function roughness(x, sr) {
  const N = Math.round(sr * .04), far = Math.round(sr / 50), near = Math.round(sr / 900), frames = []; let max = 0;
  for (let i = 0; i + N < x.length; i += N) { let e = 0; for (let j = 0; j < N; j++) e += x[i + j] ** 2; e = Math.sqrt(e / N); max = Math.max(max, e); frames.push([i, e]); }
  const out = [];
  for (const [i, e] of frames) { if (e < max * .35) continue; let best = 0;
    for (let l = near; l < far; l = Math.max(l + 1, Math.round(l * 1.02))) { let a = 0, b = 0, c = 0; for (let j = 0; j < N - l; j += 2) { const p = x[i + j], q = x[i + j + l]; a += p * q; b += p * p; c += q * q; } best = Math.max(best, a / Math.sqrt(b * c + 1e-12)); }
    out.push(1 - best); }
  return out.sort((a, b) => a - b)[out.length >> 1] ?? 0;
}
