const $ = s => document.querySelector(s), st = { device: 'washer', moment: 3, r: 8, p: .35, s: .9 };
let AC, playing, voiced = false;
const ctx = () => (AC ||= new (window.AudioContext || webkitAudioContext)());
const still = matchMedia('(prefers-reduced-motion: reduce)');
const say = { r: v => v < .5 ? 'ровный гул' : `${String(v).replace('.', ',')} уд/с`, p: v => v < .3 ? 'низкий' : v < .65 ? 'средний' : 'высокий', s: v => v < .3 ? 'гладкий' : v < .65 ? 'хрипит' : 'скребёт' };

/* Рот-люк: зубцы от ритма, размах от шершавости, язык от высоты */
function mouth(svg, q, ph = 0, amp = 1) {
  const cx = 200, cy = 200, R = 158, k = Math.round(14 + q.r * 4), A = (5 + q.s * 13) * amp, tri = t => 4 * Math.abs((((t % 1) + 1) % 1) - .5) - 1;
  const ring = r => { let d = ''; for (let i = 0; i < 720; i++) { const t = i / 360 * Math.PI, l = Math.max(0, (-Math.cos(t) + .25) / 1.25), rr = r + A * l * tri(i / 720 * k + ph); d += (i ? 'L' : 'M') + (cx + rr * Math.cos(t)).toFixed(1) + ' ' + (cy + rr * Math.sin(t)).toFixed(1); } return d + 'Z'; };
  if (!svg.dataset.ok) { svg.dataset.ok = 1; const id = 'c' + Math.random().toString(36).slice(2); let g = '';
    for (let a = 1; a < 8; a++) for (let j = 0; j < a * 7; j++) { const t = 2 * Math.PI * (j + .5 * (a % 2)) / (a * 7); g += `<circle cx="${(cx + 19.5 * a * Math.cos(t)).toFixed(1)}" cy="${(cy + 19.5 * a * Math.sin(t)).toFixed(1)}" r="2.7" fill="#3A4A47"/>`; }
    g += `<g class="tg"><ellipse cx="208" cy="339" rx="98" ry="82" fill="#E0381B"/><path d="M208 279V326" stroke="#A82410" stroke-width="5.5" stroke-linecap="round"/></g>`;
    for (let j = -2; j < 3; j++) { const dx = j * 47, top = cy - Math.sqrt(147 ** 2 - dx * dx); g += `<rect x="${cx + dx - 21.6}" y="${top - 50}" width="43.2" height="${100 - 3 * Math.abs(j)}" rx="9" fill="#F4F6F2"/>`; }
    svg.innerHTML = `<clipPath id="${id}"><circle cx="200" cy="200" r="150"/></clipPath><circle cx="200" cy="200" r="158" fill="#16211F"/><g clip-path="url(#${id})">${g}</g><path class="ring" fill="#1746D1" fill-rule="evenodd"/>`; }
  svg.querySelector('.ring').setAttribute('d', ring(R * 1.08) + ring(R * .92));
  svg.querySelector('.tg').setAttribute('transform', `translate(0 ${(20 - q.p * 45).toFixed(1)})`);
}
const heroQ = { r: 8, p: .35, s: .9 };
function draw() { mouth($('#heroMouth svg'), heroQ); mouth($('#play svg'), st); }

async function play(q, svg) {
  const c = ctx(); await c.resume(); if (playing) { playing.stop(); }
  const src = c.createBufferSource(); src.buffer = await synth(q); src.connect(c.destination); src.start(); playing = src;
  const t0 = performance.now(); let on = true; src.onended = () => { on = false; if (playing === src) playing = null; draw(); };
  if (!still.matches) (function f(t) { if (!on) return; mouth(svg, q, (t - t0) / 70, .7 + .6 * Math.abs(Math.sin((t - t0) / 1000 * Math.PI * Math.max(q.r, 3)))); requestAnimationFrame(f); })(t0);
}

function sync() {
  $('#rhythm').value = st.r; $('#pitch').value = st.p * 100; $('#rough').value = st.s * 100;
  [['#rhythm', '#o1', say.r(st.r)], ['#pitch', '#o2', say.p(st.p)], ['#rough', '#o3', say.s(st.s)]].forEach(([i, o, t]) => { $(o).textContent = t; $(i).setAttribute('aria-valuetext', t); });
  mouth($('#play svg'), st);
}
function radios(box, name, list, cur, cb) {
  $(box).innerHTML = list.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v == cur ? ' checked' : ''}><span>${t}</span></label>`).join('');
  $(box).onchange = e => cb(e.target.value);
}
const stale = () => { $('#result').hidden = true; };
function moments() { radios('#moments', 'moment', DEVICES[st.device].moments.map((t, i) => [i, t]), st.moment, v => { st.moment = +v; stale(); }); }
radios('#devices', 'device', Object.entries(DEVICES).map(([k, d]) => [k, d.name]), st.device, v => { st.device = v; st.moment = v === 'washer' ? 3 : v === 'dish' ? 1 : 0; moments(); stale(); });
moments();
$('#presets').innerHTML = PRESETS.map((p, i) => `<button type="button" data-i="${i}">${p[0]}</button>`).join('');
$('#presets').onclick = e => { const b = e.target.closest('button'); if (!b) return; const [, r, p, s] = PRESETS[b.dataset.i]; Object.assign(st, { r, p: p / 100, s: s / 100 }); voiced = false; sync(); stale(); play({ ...st }, $('#play svg')); };
[['#rhythm', 'r', 1], ['#pitch', 'p', 100], ['#rough', 's', 100]].forEach(([id, k, d]) => $(id).oninput = e => { st[k] = e.target.value / d; sync(); stale(); });
$('#play').onclick = () => play({ ...st }, $('#play svg'));
$('#heroMouth').onclick = () => play(heroQ, $('#heroMouth svg'));

$('#rec').onclick = async () => {
  const b = $('#rec'), msg = $('#recMsg'); let stream; b.disabled = true;
  try {
    if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('нет');
    if (playing) playing.stop();
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const m = new MediaRecorder(stream), parts = []; m.ondataavailable = e => parts.push(e.data);
    const done = new Promise(r => m.onstop = r); m.start();
    for (let i = 4; i > 0; i--) { b.textContent = `Дребезжи! ${i}`; await new Promise(r => setTimeout(r, 1000)); }
    m.stop(); await done;
    const buf = await ctx().decodeAudioData(await new Blob(parts, { type: m.mimeType }).arrayBuffer()), q = analyze(buf.getChannelData(0), buf.sampleRate);
    if (!q) msg.textContent = 'Ничего не услышал. Подойди ближе к микрофону или собери звук ниже.';
    else { Object.assign(st, q); voiced = true; sync(); stale(); msg.textContent = `Услышал: ${say.r(q.r)}, ${say.p(q.p)}, ${say.s(q.s)}. Послушай и подправь, если не похоже.`; }
  } catch (e) { msg.textContent = 'Микрофон недоступен. Собери звук ниже: этого достаточно для подбора.'; }
  finally { stream?.getTracks().forEach(t => t.stop()); b.disabled = false; b.textContent = 'Изобразить голосом'; }
};

const U = { high: 'Срочно', mid: 'Скоро нужен осмотр', low: 'Можно проверить самому' };
let cardText = '';
$('#form').onsubmit = e => {
  e.preventDefault(); const box = $('#result'), d = DEVICES[st.device]; box.hidden = false;
  if ($('#danger').checked) { box.innerHTML = `<div class="stop"><h2>Здесь звук не важен</h2><p>Не пользуйся техникой. Если можешь сделать это безопасно, отключи питание на щитке. Не касайся мокрой техники и проводов. Вызови специалиста, а при огне или дыме звони 112.</p></div>`; }
  else {
    const list = match(st.device, st.moment, st);
    if (!list.length) box.innerHTML = `<h2>Такого звука я не знаю</h2><p>Проверь, когда он появляется, или подправь пульт. Карточка для мастера всё равно готова.</p>`;
    else box.innerHTML = `<h2>Похоже на это</h2><div class="causes">${list.map(c => `<article class="cause"><div class="fit">${c.score > .9 ? 'Очень похоже' : c.score > .8 ? 'Похоже' : 'Может быть'}<span class="urg ${c.u}">${U[c.u]}</span></div><div><h3>${c.n}</h3><p>${c.why}</p><p><b>${c.do}</b></p></div></article>`).join('')}</div>`;
    cardText = `Техника: ${d.name}\nКогда: ${d.moments[st.moment]}\nЗвук: ${say.r(st.r)}, ${say.p(st.p)}, ${say.s(st.s)}${voiced ? ' (изображён голосом)' : ''}` + (list.length ? `\nПрошу проверить: ${list.map(c => c.ask).join('; ')}` : '') + `\nНазовите, пожалуйста, отдельно цену выезда, работы и деталей.`;
    box.innerHTML += `<div class="two"><div class="card"><h3>Карточка для мастера</h3>${cardText}</div><div class="acts"><h3>Отдай мастеру</h3><button class="btn" id="copy">Скопировать текст</button><button class="btn" id="wav">Скачать звук</button><p id="actMsg" role="status"></p></div></div>`;
    $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(cardText); $('#actMsg').textContent = 'Скопировано. Отправь мастеру в любой чат.'; } catch { $('#actMsg').textContent = 'Не получилось скопировать. Выдели текст карточки вручную.'; } };
    $('#wav').onclick = async () => { const b = await synth({ ...st }), a = document.createElement('a'); a.href = URL.createObjectURL(wav(b)); a.download = 'drebezg.wav'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); $('#actMsg').textContent = 'Звук сохранён в файл drebezg.wav.'; };
  }
  box.focus({ preventScroll: true }); box.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
};
$('#danger').onchange = stale;
function wav(b) { const x = b.getChannelData(0), v = new DataView(new ArrayBuffer(44 + x.length * 2)), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, clamp(x[i], -1, 1) * 32767, true); return new Blob([v], { type: 'audio/wav' }); }
draw(); sync();
