// Cucù Bau: nessuna libreria, nessun dato inviato in rete.
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), festa = $('#festa');
const pick = a => a[Math.floor(Math.random() * a.length)];
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const img = n => `<img src="img/${n}.svg" alt="" draggable="false">`;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- contenuti: per aggiungere un animale basta una riga, un svg e un mp3 ---------- */
const ANIMALI = [
  ['mucca', 'La mucca', '#7cc36a'], ['cane', 'Il cane', '#ffd35c'], ['gatto', 'Il gatto', '#5fb7e5'],
  ['pecora', 'La pecora', '#3f9d6b'], ['maiale', 'Il maiale', '#8b6fd0'], ['gallo', 'Il gallo', '#ffc27a'],
  ['gallina', 'La gallina', '#f0704f'], ['rana', 'La rana', '#f7a8c4'], ['uccellino', 'L\'uccellino', '#a5dff5'],
  ['ape', 'L\'ape', '#b6dd72'], ['corvo', 'Il corvo', '#ffe9a8'], ['tartaruga', 'La tartaruga', '#f5b04c'],
].map(([id, nome, c]) => ({ id, nome, c, muto: id === 'tartaruga' }));
const VERSI = ANIMALI.filter(a => !a.muto);
const MEZZI = [
  ['polizia', 'La polizia', '#bfe3f7', 's'], ['ambulanza', 'L\'ambulanza', '#7cc36a', 's'], ['pompieri', 'I pompieri', '#ffd35c', 's'],
  ['elicottero', 'L\'elicottero', '#8fd3f0', 'a'], ['treno', 'Il treno', '#ffc27a', ''], ['trattore', 'Il trattore', '#f7a8c4', ''],
  ['aereo', 'L\'aereo', '#ffe9a8', 'a'], ['auto', 'La macchina', '#b6dd72', ''],
].map(([id, nome, c, t]) => ({ id, nome, c, t }));
const COSE = [['mela', 'La mela'], ['banana', 'La banana'], ['fragola', 'La fragola'], ['carota', 'La carota'], ['uva', 'L\'uva'],
  ['arancia', 'L\'arancia'], ['pesce', 'Il pesce'], ['farfalla', 'La farfalla'], ['orso', 'L\'orsetto'], ['stella', 'La stella'],
  ['coccinella', 'La coccinella'], ['granchio', 'Il granchio'], ['palloncino', 'Il palloncino']].map(([id, nome]) => ({ id, nome, muto: true }));
const COLORI = [['rosso', '#e8362f'], ['giallo', '#ffd21f'], ['blu', '#2462d8'], ['verde', '#2fa84a'], ['arancione', '#ff8a1c'], ['viola', '#8a44c8'], ['rosa', '#ff8fbd']];

/* ---------- audio ---------- */
const pref = { vol: .7, voce: true };
try { Object.assign(pref, JSON.parse(localStorage.getItem('cucubau') || '{}')); } catch {}
const salva = () => { try { localStorage.setItem('cucubau', JSON.stringify(pref)); } catch {} };
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
const ctx = new (window.AudioContext || window.webkitAudioContext)();
const master = ctx.createGain(); master.gain.value = pref.vol; master.connect(ctx.destination);
const buf = {};
const carica = n => buf[n] ??= fetch(`audio/${n}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); })
  .then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(e => { delete buf[n]; throw e; });
let parlato = false;
const sblocca = () => {
  if (ctx.state !== 'running') ctx.resume();
  if (!parlato && 'speechSynthesis' in window) { parlato = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
};
for (const e of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(e, sblocca, { passive: true, capture: true });

let ora = null, turno = 0, attesa = 0;
function zitto() {
  turno++; clearTimeout(attesa);
  if (ora) { const { s, g } = ora; g.gain.setTargetAtTime(0, ctx.currentTime, .03); s.stop(ctx.currentTime + .15); ora = null; }
  if ('speechSynthesis' in window && speechSynthesis.speaking) speechSynthesis.cancel();
}
/** Suona un file, uno alla volta; restituisce la durata in secondi. */
async function suona(n) {
  zitto(); const t = turno;
  try {
    const b = await carica(n); if (t !== turno) return 0;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.connect(g).connect(master); s.start(); ora = { s, g }; return b.duration;
  } catch { return 0; }
}
function dico(testo) {
  if (!pref.voce || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(testo); u.lang = 'it-IT'; u.rate = .85; u.pitch = 1.15; u.volume = pref.vol;
  const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('it')); if (v) u.voice = v;
  speechSynthesis.speak(u);
}
const parla = t => { zitto(); dico(t); };
/** Prima il verso, poi il nome. */
async function presenta(o) {
  if (o.muto) { nota(660, .15); parla(o.nome); return .9; }
  const p = suona(o.id), t = turno, d = await p;
  if (t === turno) attesa = setTimeout(() => dico(o.nome), d * 1000 + 80);
  return d;
}
function nota(f, dur = .5, quando = 0, tipo = 'sine', v = .3) {
  const t = ctx.currentTime + quando, g = ctx.createGain(); g.connect(master);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  for (const [k, a] of [[1, 1], [4, .18]]) {
    const o = ctx.createOscillator(), m = ctx.createGain(); o.type = tipo; o.frequency.value = f * k; m.gain.value = a;
    o.connect(m).connect(g); o.start(t); o.stop(t + dur + .02);
  }
}
function plop() {
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.connect(g).connect(master);
  o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(980, t + .09);
  g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .14); o.start(t); o.stop(t + .16);
}
function evviva() {
  [523, 659, 784, 1047].forEach((f, i) => nota(f, .5, i * .11));
  if (calmo) return;
  const W = innerWidth, H = innerHeight;
  for (let i = 0; i < 26; i++) {
    const e = document.createElement('i'), w = 12 + Math.random() * 18;
    e.style.cssText = `--w:${w}px;--c:${pick(COLORI)[1]};--r:${pick(['50%', '4px'])};left:${W / 2}px;top:${H * .45}px`;
    festa.append(e);
    const a = Math.random() * 6.28, d = (.25 + Math.random() * .4) * Math.max(W, H) * .7;
    e.animate([{ transform: 'none' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(300deg)`, offset: .5, easing: 'ease-in' },
      { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + H * .6}px) rotate(600deg)` }],
      { duration: 1700, easing: 'cubic-bezier(.1,.8,.4,1)' }).onfinish = () => e.remove();
  }
}
const BRAVO = ['Evviva!', 'Che bello!', 'Fantastico!', 'Urrà!'];

/* ---------- utilità ---------- */
const anima = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
/** Tocco immediato, anche con più dita; ignora i doppi colpetti. Funziona anche da tastiera. */
function tocco(el, fn) {
  let last = -1e9;
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (e.timeStamp - last < 280) return; last = e.timeStamp; fn(e); });
  el.addEventListener('click', e => { if (e.detail === 0 && e.timeStamp - last > 280) { last = e.timeStamp; fn(e); } });
}
let pulizie = [];
const dopo = (ms, fn) => { const t = setTimeout(fn, ms); pulizie.push(() => clearTimeout(t)); };
const el = (tag, cls, html = '', css = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; e.style.cssText = css; return e; };
const btn = (cls, html, css, nome) => { const b = el('button', cls, html, css); b.type = 'button'; b.setAttribute('aria-label', nome); return b; };
/** Mescola senza ripetere l'ultimo appena visto. */
const sacchetto = a => { let q = [], u; return () => { if (!q.length) { q = mix(a); if (q.length > 1 && q[0] === u) q.push(q.shift()); } return u = q.shift(); }; };

/* ---------- giochi ---------- */
const GIOCHI = {
  animali: { nome: 'Animali', icona: 'mucca', c: '#5fb7e5', g: '#d9f0c4', cls: 'lato', apri(r) {
    const g = el('div', 'griglia'); r.append(g);
    for (const a of ANIMALI) { carica(a.id === 'tartaruga' ? 'mucca' : a.id).catch(() => {});
      const b = btn('carta', img(a.id), `--c:${a.c}`, a.nome); tocco(b, () => { anima(b.firstChild, 'salta'); presenta(a); }); g.append(b); }
    const m = matchMedia('(min-width:560px)'); const f = () => g.classList.toggle('tre', !m.matches); f(); m.addEventListener('change', f); pulizie.push(() => m.removeEventListener('change', f));
  } },
  mezzi: { nome: 'Sirene', icona: 'ambulanza', c: '#ffd35c', g: '#5a5566', cls: 'mezzi', apri(r) {
    const s = el('div', 'strada'), g = el('div', 'garage'); r.append(s, g); let moto;
    const metti = m => { s.replaceChildren(); const e = el('div', `mezzo ${m.t === 's' ? 'sirena' : ''} ${m.t === 'a' ? 'aria' : ''}`, img(m.id)); 
      if (m.id === 'aereo') e.style.scale = '-1 1'; s.append(e); return e; };
    const fermo = metti(MEZZI[0]); fermo.classList.remove('sirena'); fermo.style.left = '50%'; fermo.style.translate = '-50% 0';
    const vai = async m => {
      const e = metti(m), W = s.clientWidth, w = e.offsetWidth, su = m.t === 'a' ? -s.clientHeight * .12 : 0;
      moto?.cancel(); moto = e.animate([{ translate: `${W}px 0` }, { translate: `${(W - w) / 2}px ${su}px` }, { translate: `${-w * 1.1}px 0` }], { duration: 4300, fill: 'forwards' });
      presenta(m);
    };
    for (const m of MEZZI) { carica(m.id).catch(() => {}); const b = btn('', img(m.id), `--c:${m.c}`, m.nome); tocco(b, () => { anima(b.firstChild, 'salta'); vai(m); }); g.append(b); }
  } },
  colori: { nome: 'Colori', icona: 'palette', c: '#8b6fd0', g: '#cdeaf8', apri(r) {
    const t = btn('bersaglio', '', '', 'Ripeti il colore'), p = el('div', 'palloncini'); r.append(t, p);
    const prossimo = sacchetto(COLORI); let giusto, fatto, n = 0;
    const chiedi = () => parla(`Dov'è il ${giusto[0]}?`); tocco(t, () => { anima(t, 'salta'); chiedi(); });
    const giro = () => {
      fatto = false; giusto = prossimo(); const q = n++ < 3 ? 2 : 3;
      const vicini = { rosso: ['rosa', 'arancione'], rosa: ['rosso', 'viola'], arancione: ['rosso', 'giallo'], viola: ['blu', 'rosa'], blu: ['viola'], giallo: ['arancione'], verde: [] }[giusto[0]];
      const tre = mix([giusto, ...mix(COLORI.filter(c => c !== giusto && !vicini.includes(c[0]))).slice(0, q - 1)]);
      t.innerHTML = `<svg viewBox="0 0 100 100"><path fill="${giusto[1]}" stroke="#fff4dc" stroke-width="5" d="M50 6c12 0 13 12 24 14s20 8 18 20-8 13-4 24-2 22-14 23-15 8-26 7-14-9-25-10S5 72 9 61 3 45 9 34s14-6 21-15S40 6 50 6z"/></svg>`;
      p.replaceChildren(...tre.map((c, i) => {
        const b = btn('', `<svg viewBox="0 0 100 170"><path d="M50 118c-9 16 9 28 0 50" fill="none" stroke="#3a2436" stroke-width="3" stroke-linecap="round"/><path d="M42 122h16l-8-12z" fill="${c[1]}"/><ellipse cx="50" cy="60" rx="45" ry="55" fill="${c[1]}"/><ellipse cx="33" cy="36" rx="8" ry="14" fill="#fff" opacity=".45" transform="rotate(24 33 36)"/></svg>`, `--d:${-i}s`, c[0]);
        tocco(b, () => {
          if (fatto) return;
          if (c !== giusto) { anima(b.firstChild, 'scuoti'); parla(`Questo è ${c[0]}`); dopo(1700, () => { if (!fatto) chiedi(); }); return; }
          fatto = true; plop(); b.firstChild.animate([{ transform: 'none' }, { transform: 'scale(1.35)', opacity: 0 }], { duration: 260, fill: 'forwards' });
          evviva(); parla(`${giusto[0]}! ${pick(BRAVO)}`); dopo(2300, giro);
        }); return b; }));
      chiedi();
    }; giro();
  } },
  puzzle: { nome: 'Puzzle', icona: 'puzzle', c: '#f7a8c4', g: '#ffe3a6', apri(r) {
    const cose = sacchetto([...VERSI, ...MEZZI, ...COSE]), quadri = sacchetto([...VERSI, ...MEZZI]);
    const LIV = [['ombre', 2], ['ombre', 2], ['tessere', 2], ['ombre', 3], ['tessere', 4], ['ombre', 3]]; let n = 0, corrente;
    const giro = nuovo => {
      if (nuovo) { const [tipo, q] = LIV[n < LIV.length ? n : 2 + (n - 2) % 4]; n++; corrente = { tipo, q, o: tipo === 'ombre' ? Array.from({ length: q }, cose) : [quadri()], messi: new Set() }; corrente.ordine = mix([...Array(q).keys()]); }
      const { tipo, q, o, messi, ordine } = corrente;
      r.querySelectorAll('.posto,.pezzo,.quadro').forEach(e => e.remove());
      const W = r.clientWidth, H = r.clientHeight, oriz = W > H, x0 = oriz ? 80 : 0, y0 = oriz ? 0 : 76, A = W - x0, B = H - y0;
      const zona = (i, tot, lato, s) => oriz ? [x0 + A * (lato ? .75 : .25) - s / 2, y0 + B * (i + .5) / tot - s / 2] : [x0 + A * (i + .5) / tot - s / 2, y0 + B * (lato ? .75 : .25) - s / 2];
      const posti = [], pezzi = [];
      if (tipo === 'ombre') {
        const s = Math.min((oriz ? B : A) / q - 14, (oriz ? A : B) / 2 - 20, 240);
        o.forEach((c, i) => {
          const [x, y] = zona(i, q, 0, s), e = el('div', 'posto', img(c.id), `left:${x}px;top:${y}px;width:${s}px;height:${s}px`); r.append(e); posti.push({ x, y, e });
          const [px, py] = zona(ordine[i], q, 1, s); pezzi.push({ e: el('div', 'pezzo', img(c.id)), x: px, y: py, w: s, h: s });
        });
      } else {
        const Q = Math.min((oriz ? B : A) - 40, (oriz ? A : B) / 2 - 36, 340), col = q === 4 ? 2 : 1, w = Q / col, h = Q / 2, [qx, qy] = zona(0, 1, 0, Q);
        r.append(el('div', 'quadro', img(o[0].id), `left:${qx}px;top:${qy}px;width:${Q}px;height:${Q}px`));
        for (let i = 0; i < q; i++) {
          const cx = i % col, cy = Math.floor(i / col); posti.push({ x: qx + cx * w, y: qy + cy * h });
          const j = ordine[i], gx = 14; let px, py;
          if (col === 2) { const [ax, ay] = zona(0, 1, 1, 2 * w + gx); px = ax + (j % 2) * (w + gx); py = ay + gx / 2 + Math.floor(j / 2) * (h + gx); }
          else { const lar = 2 * h + gx, cX = oriz ? x0 + A * .75 : x0 + A / 2, cY = oriz ? y0 + B / 2 : y0 + B * .75; px = cX - w / 2; py = cY - lar / 2 + j * (h + gx); }
          pezzi.push({ e: el('div', 'pezzo tessera', '', `background-image:url(img/${o[0].id}.svg);background-size:${Q}px ${Q}px;background-position:${-cx * w}px ${-cy * h}px`), x: px, y: py, w, h });
        }
      }
      const va = (p, x, y) => { p.e.style.left = x + 'px'; p.e.style.top = y + 'px'; };
      pezzi.forEach((p, i) => {
        const e = p.e; e.style.width = p.w + 'px'; e.style.height = p.h + 'px'; r.append(e);
        if (messi.has(i)) { va(p, posti[i].x, posti[i].y); e.classList.add('fermo'); return; } va(p, p.x, p.y);
        let id = null, dx, dy, x, y;
        const giusto = () => Math.hypot(x - posti[i].x, y - posti[i].y) < Math.max(p.w, p.h) * .5;
        const incastra = () => {
          id = null; messi.add(i); e.classList.remove('su'); e.classList.add('torna', 'fermo'); va(p, posti[i].x, posti[i].y); posti[i].e?.classList.add('pieno'); plop();
          const fine = messi.size === q; if (tipo === 'ombre' && !fine) presenta(o[i]);
          if (fine) { const c = tipo === 'ombre' ? o[i] : o[0]; dopo(250, () => { evviva(); dopo(600, async () => { const d = await presenta(c); dopo(d * 1000 + 1700, () => giro(true)); }); }); }
        };
        e.addEventListener('pointerdown', ev => { if (id !== null || messi.has(i)) return; ev.preventDefault(); id = ev.pointerId; try { e.setPointerCapture(id); } catch {}
          x = e.offsetLeft; y = e.offsetTop; dx = ev.clientX - x; dy = ev.clientY - y; e.classList.remove('torna'); e.classList.add('su'); nota(520, .12); });
        e.addEventListener('pointermove', ev => { if (ev.pointerId !== id) return; x = ev.clientX - dx; y = ev.clientY - dy; va(p, x, y); if (Math.hypot(x - posti[i].x, y - posti[i].y) < Math.min(p.w, p.h) * .2) incastra(); });
        const molla = ev => { if (ev.pointerId !== id) return; id = null; if (giusto()) return incastra(); e.classList.remove('su'); e.classList.add('torna'); va(p, p.x, p.y); };
        e.addEventListener('pointerup', molla); e.addEventListener('pointercancel', molla);
      });
    };
    giro(true); const f = () => giro(false); addEventListener('resize', f); pulizie.push(() => removeEventListener('resize', f));
  } },
  bolle: { nome: 'Bolle', icona: 'pesce', c: '#3f9d6b', g: 'linear-gradient(#a8e0f5,#4aa3d8)', apri(r) {
    const cosa = sacchetto([...VERSI, ...COSE]), B = []; let vivo = true, prima = performance.now(), nasce = 0;
    const nuova = inizio => {
      const W = r.clientWidth, H = r.clientHeight, s = Math.min(W, H) * (.26 + Math.random() * .12), o = cosa();
      const e = el('div', 'bolla', img(o.id), `width:${s}px;height:${s}px`), b = { e, s, x: Math.random() * (W - s), y: inizio ? Math.random() * H * .7 + 60 : H + 10, v: H * (.07 + Math.random() * .05), f: Math.random() * 6 };
      tocco(e, () => { if (b.via) return; b.via = true; plop(); presenta(o); const i = $('img', e); e.style.background = 'none'; e.style.boxShadow = 'none';
        i.animate([{ transform: 'none' }, { transform: 'scale(1.7)', offset: .3 }, { transform: 'scale(1.7)', offset: .75 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 1100, fill: 'forwards' }).onfinish = () => { e.remove(); B.splice(B.indexOf(b), 1); }; });
      r.append(e); B.push(b);
    };
    for (let i = 0; i < 4; i++) nuova(true);
    const passo = t => { if (!vivo) return; const d = Math.min(.05, (t - prima) / 1000); prima = t; nasce -= d;
      if (nasce < 0 && B.length < 7) { nuova(); nasce = 1.3; }
      for (const b of [...B]) { if (!b.via) b.y -= b.v * d; b.e.style.transform = `translate(${b.x + Math.sin(t / 900 + b.f) * 12}px,${b.y}px)`; if (b.y < -b.s && !b.via) { b.e.remove(); B.splice(B.indexOf(b), 1); } }
      requestAnimationFrame(passo); };
    requestAnimationFrame(passo); pulizie.push(() => vivo = false);
  } },
  indovina: { nome: 'Chi è?', icona: 'gatto', c: '#f5b04c', g: '#d8c9f2', apri(r) {
    const a = btn('ascolta', '<svg viewBox="0 0 24 24" fill="#7a2f45"><path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#7a2f45" stroke-width="2" stroke-linecap="round"/></svg>', '', 'Riascolta il verso');
    const s = el('div', 'scelte'); r.append(a, s); const pr = sacchetto(VERSI); let g, fatto;
    const verso = async () => { anima(a, 'salta'); await suona(g.id); }; tocco(a, () => !fatto && verso());
    const giro = () => { fatto = false; g = pr();
      const simili = { gallo: ['gallina', 'uccellino'], gallina: ['gallo', 'uccellino', 'corvo'], uccellino: ['gallo', 'gallina', 'corvo'], corvo: ['uccellino', 'gallina', 'rana'], rana: ['corvo'] }[g.id] || [];
      s.replaceChildren(...mix([g, pick(VERSI.filter(v => v !== g && !simili.includes(v.id)))]).map(o => { const b = btn('carta', img(o.id), `--c:${o.c}`, o.nome);
        tocco(b, async () => { if (fatto) return;
          if (o !== g) { anima(b.firstChild, 'scuoti'); parla(`${o.nome}? Ascolta!`); dopo(1700, () => !fatto && verso()); return; }
          fatto = true; anima(b.firstChild, 'salta'); evviva(); parla(`${g.nome}! ${pick(BRAVO)}`); dopo(2700, giro); }); return b; }));
      dopo(500, () => !fatto && verso()); };
    giro();
  } },
  cucu: { nome: 'Cucù', icona: 'rana', c: '#a5dff5', g: 'var(--cielo)', apri(r) {
    const p = el('div', 'prato'); r.append(p); const chi = sacchetto(VERSI);
    const cespo = '<svg viewBox="0 0 120 70"><path fill="#2f7d4a" d="M8 70C-6 48 12 32 26 36 28 12 56 6 66 22c14-14 38-4 34 16 18 0 24 20 14 32z"/><g fill="#ffd35c"><circle cx="34" cy="52" r="4"/><circle cx="66" cy="42" r="4"/><circle cx="92" cy="56" r="4"/></g></svg>';
    const giro = () => {
      const l = innerWidth > innerHeight, pos = l ? [[20, 8], [50, 26], [80, 8]] : [[30, 47], [70, 27], [32, 5]]; let q = 0;
      p.replaceChildren(...pos.map(([x, y], i) => { const o = chi(), b = btn('tana', img(o.id) + cespo, `left:${x}%;bottom:${y}%;--w:${l ? 'min(30vw,58vh)' : 'min(50vw,27vh)'};--d:${-i * 1.1}s`, 'Cespuglio');
        tocco(b, async () => { if (b.classList.contains('fuori')) { anima(b.lastChild, 'scuoti'); presenta(o); return; }
          b.classList.add('fuori'); q++; plop(); const ult = q === 3, d = await presenta(o);
          if (ult) { dopo(d * 1000 + 1100, () => { evviva(); dopo(1500, giro); }); } });
        return b; }));
    };
    giro(); parla('Cucù! Chi c\'è?');
  } },
  musica: { nome: 'Musica', icona: 'orso', c: '#b6dd72', g: '#ffd9c7', cls: 'musica', apri(r) {
    const o = el('div', 'orso', img('orso')), t = el('div', 'tasti'); r.append(o, t);
    const F = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5], C = ['#e8362f', '#ff8a1c', '#ffd21f', '#2fa84a', '#27b3c9', '#2462d8', '#8a44c8', '#ff8fbd'], dita = new Map();
    F.forEach((f, i) => t.append(el('i', '', '', `--c:${C[i]};--h:${100 - i * 6}%`)));
    const su = e => { const k = [...t.children], b = t.getBoundingClientRect(), i = Math.floor((e.clientX - b.left) / b.width * 8);
      if (i < 0 || i > 7 || dita.get(e.pointerId) === i) return; dita.set(e.pointerId, i);
      nota(F[i], 1.1); k[i].classList.add('giu'); setTimeout(() => k[i].classList.remove('giu'), 160); anima(o.firstChild, 'salta'); };
    t.addEventListener('pointerdown', e => { e.preventDefault(); su(e); }); t.addEventListener('pointermove', e => dita.has(e.pointerId) && su(e));
    const via = e => dita.delete(e.pointerId); addEventListener('pointerup', via); addEventListener('pointercancel', via);
    pulizie.push(() => { removeEventListener('pointerup', via); removeEventListener('pointercancel', via); });
  } },
};

/* ---------- navigazione ---------- */
function pulisci() { pulizie.forEach(f => f()); pulizie = []; zitto(); festa.replaceChildren(); app.replaceChildren(); }
function casa() {
  pulisci(); const h = el('div', 'home', `<div class="sole">${img('sole')}</div><div class="casa"><div class="tetto"><h1>Cucù Bau</h1></div><div class="muro"></div></div>`);
  Object.entries(GIOCHI).forEach(([k, g], i) => {
    const b = btn('finestra', `<div class="dentro">${img(g.icona)}</div><span>${g.nome}</span>`, `--c:${g.c};--d:${-i * 1.7}s`, g.nome);
    // il click (non il pointerdown) evita di toccare subito qualcosa nel gioco che si apre
    b.addEventListener('click', () => { plop(); location.hash = k; }); $('.muro', h).append(b);
  });
  const s = btn('ingranaggio', '<svg viewBox="0 0 24 24" fill="none" stroke="#3a2436" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>', '', 'Per i grandi: tieni premuto');
  let raf, t0; const fine = () => { cancelAnimationFrame(raf); s.style.setProperty('--p', '0%'); };
  s.addEventListener('pointerdown', () => { t0 = performance.now(); const f = t => { const p = (t - t0) / 1500; s.style.setProperty('--p', Math.min(100, p * 100) + '%'); if (p >= 1) { fine(); grandi(); } else raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); });
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) s.addEventListener(e, fine);
  s.addEventListener('click', e => { if (e.detail === 0) grandi(); });
  h.append(s); app.append(h);
}
function mostra() {
  const g = GIOCHI[location.hash.slice(1)]; if (!g) return casa();
  pulisci(); const r = el('section', `gioco ${g.cls || ''}`, '', `--g:${g.g}`); r.setAttribute('aria-label', g.nome); app.append(r); g.apri(r);
  const v = btn('via', '<svg viewBox="0 0 24 24"><path fill="#f0704f" d="M5 11h14v10H5z"/><path fill="#7a2f45" d="M12 2 1.5 12h21z"/><path fill="#fff4dc" d="M10 14h4v7h-4z"/></svg>', '', 'Torna alla casa');
  v.addEventListener('click', () => { location.hash = ''; }); r.append(v);
}
addEventListener('hashchange', mostra);

/* ---------- pannello per i grandi ---------- */
const dlg = $('#grandi'), vol = $('#vol'), voce = $('#voce'), ins = $('#installa');
const grandi = () => { vol.value = pref.vol; voce.checked = pref.voce; dlg.showModal(); };
vol.addEventListener('input', () => { pref.vol = +vol.value; master.gain.value = pref.vol; salva(); });
vol.addEventListener('change', () => nota(660, .4));
voce.addEventListener('change', () => { pref.voce = voce.checked; salva(); });
$('#chiudi').addEventListener('click', () => dlg.close());
let invito; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; ins.hidden = false; });
ins.addEventListener('click', async () => { await invito?.prompt(); ins.hidden = true; });

/* ---------- mani piccole: niente zoom, menu o selezioni ---------- */
for (const e of ['contextmenu', 'gesturestart', 'dragstart', 'selectstart']) addEventListener(e, x => x.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest?.('dialog')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { zitto(); ctx.suspend(); } else ctx.resume(); });

mostra();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
