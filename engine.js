'use strict';
/* Yakamoz — engine: rendering, audio, input, dialogue, puzzles, menus. © 2026 Miava */
const TXT = window.YK_TEXT, QS = new URLSearchParams(location.search);
const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem('yakamoz:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('yakamoz:' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('yakamoz:' + k); } catch (e) {} }
};
const settings = Object.assign({ sound: true, music: true, speed: 'normal' }, store.get('settings', {}));
const saveSettings = () => store.set('settings', settings);
let lang = (() => {
  const q = QS.get('lang'); if (q && TXT[q]) return q;
  const s = store.get('lang'); if (s && TXT[s]) return s;
  return String(navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en';
})();
function t(k, p) { let s = (TXT[lang] && TXT[lang][k]) || TXT.en[k] || k; if (p) s = s.replace(/\{(\w+)\}/g, (m, x) => (p[x] == null ? m : p[x])); return s; }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

/* ---------------- state ---------------- */
const SCENES = {};
const ITEMS = { lamp: '🏮', plank: '🪵', rope: '🪢', key: '🗝️', journal: '📓' };
const MEMS = ['post', 'sea', 'photo', 'rock', 'scarf'];
let S = null;
const G = { px: 300, tx: null, face: 1, walk: 0, moving: false, dir: 0, busy: false, cat: { x: 200, face: 1, walk: 0 }, time: 0, hover: null, near: null, flash: 0, attract: false, camX: 0, onArrive: null, frozen: false, npc: {} };
function newState() { return { v: 1, scene: 'dock', x: 330, items: [], flags: {}, mem: {}, obj: '', tod: 'dusk', ch: 1, ends: store.get('ends', {}) }; }
const F = k => !!(S && S.flags[k]);
const setF = (k, v = true) => { S.flags[k] = v; };
const has = id => S && S.items.includes(id);
function give(id) { if (!has(id)) { S.items.push(id); sfx('pick'); toast(ITEMS[id] + '  ' + t('it_' + id)); renderInv(); } }
function take(id) { S.items = S.items.filter(x => x !== id); renderInv(); }
function obj(k) { S.obj = k; renderHud(); }
function save() { if (S && !G.attract) store.set('save', Object.assign({}, S, { x: Math.round(G.px) })); }
const memCount = () => MEMS.filter(m => S.mem[m]).length;

/* ---------------- canvas ---------------- */
const cv = $('#view'), cx = cv.getContext('2d');
const dark = document.createElement('canvas'), dx = dark.getContext('2d');
const H = 540; let W = 960, VH = 540, OY = 0, scale = 1, dpr = 1;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  if (w < 2 || h < 2) return;
  scale = Math.min(h / H, w / 560); W = w / scale; VH = h / scale; OY = VH - H;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  dark.width = Math.max(1, cv.width >> 1); dark.height = Math.max(1, cv.height >> 1);
}
window.addEventListener('resize', resize); resize();
function glowSprite(col, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, col); gr.addColorStop(0.35, col.replace(/[\d.]+\)$/, '0.35)')); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
}
const SPR = { cyan: glowSprite('rgba(140,255,240,1)', 32), warm: glowSprite('rgba(255,200,120,1)', 64), star: glowSprite('rgba(255,255,255,1)', 16) };
const R0 = rng(11);
const STARS = Array.from({ length: 140 }, () => ({ x: R0() * 2400, y: R0() * 300 - 40, r: 0.5 + R0() * 1.4, p: R0() * 6 }));
const SPARK = Array.from({ length: 220 }, () => ({ x: R0() * 3000, d: R0(), p: R0() * 6, s: 0.6 + R0() * 1.2 }));
const CLOUDS = Array.from({ length: 9 }, () => ({ x: R0() * 2400, y: 30 + R0() * 150, w: 160 + R0() * 260, s: 0.05 + R0() * 0.1 }));
const RAIN = Array.from({ length: 220 }, () => ({ x: R0() * 1600, y: R0() * 700, v: 700 + R0() * 400, l: 12 + R0() * 16 }));

const SKY = {
  dusk: ['#24275a', '#7b4a7a', '#e98b62', '#f6c27a'],
  night: ['#03061a', '#0b1438', '#18275a', '#2a3d74'],
  storm: ['#020309', '#070b18', '#10172a', '#1c2639'],
  dawn: ['#28386d', '#7d6e9e', '#eb9b7d', '#f8d79c']
};
function drawSky(c, tod, camX, horizon) {
  const k = SKY[tod] || SKY.night;
  const g = c.createLinearGradient(0, -OY, 0, horizon);
  g.addColorStop(0, k[0]); g.addColorStop(0.45, k[1]); g.addColorStop(0.82, k[2]); g.addColorStop(1, k[3]);
  c.fillStyle = g; c.fillRect(0, -OY, W, horizon + OY + 2);
  if (tod === 'night' || tod === 'dusk') {
    const a = tod === 'night' ? 1 : 0.35;
    for (const s of STARS) { const x = ((s.x - camX * 0.05) % 2400 + 2400) % 2400; if (x > W) continue; c.globalAlpha = a * (0.5 + 0.5 * Math.sin(G.time * 1.5 + s.p)); c.drawImage(SPR.star, x - s.r * 3, s.y - s.r * 3 - OY * 0.5, s.r * 6, s.r * 6); }
    c.globalAlpha = 1;
  }
  if (tod === 'night') { c.fillStyle = '#f2efe0'; c.beginPath(); c.arc(W * 0.78 - camX * 0.03, 90 - OY * 0.4, 26, 0, 7); c.fill(); c.globalAlpha = 0.18; c.drawImage(SPR.warm, W * 0.78 - camX * 0.03 - 90, 0 - OY * 0.4, 180, 180); c.globalAlpha = 1; c.fillStyle = k[1]; c.beginPath(); c.arc(W * 0.78 - camX * 0.03 + 10, 84 - OY * 0.4, 23, 0, 7); c.fill(); }
  if (tod === 'dawn' || tod === 'dusk') { c.globalAlpha = 0.55; c.drawImage(SPR.warm, W * 0.3 - camX * 0.04 - 220, horizon - 160, 440, 320); c.globalAlpha = 1; }
  const cc = tod === 'storm' ? 'rgba(30,36,52,.9)' : tod === 'dawn' ? 'rgba(255,200,180,.35)' : tod === 'dusk' ? 'rgba(255,170,150,.28)' : 'rgba(60,80,130,.25)';
  c.fillStyle = cc;
  for (const cl of CLOUDS) {
    const x = (((cl.x - camX * 0.08 + G.time * cl.s * (tod === 'storm' ? 120 : 20)) % 2600) + 2600) % 2600 - 300;
    if (x > W + 300) continue;
    c.beginPath(); c.ellipse(x, cl.y - OY * 0.3, cl.w * 0.5, cl.w * 0.12, 0, 0, 7); c.ellipse(x + cl.w * 0.2, cl.y - 12 - OY * 0.3, cl.w * 0.3, cl.w * 0.1, 0, 0, 7); c.fill();
  }
  if (tod === 'storm') { c.fillStyle = 'rgba(10,14,24,.55)'; c.fillRect(0, -OY, W, 120 + OY); }
}
function drawSea(c, camX, top, tod, glow = true) {
  const deep = tod === 'dawn' ? ['#4d5d8f', '#24305a'] : tod === 'dusk' ? ['#5a4f86', '#1d2048'] : tod === 'storm' ? ['#0c1424', '#04070e'] : ['#0e1a3f', '#040816'];
  const g = c.createLinearGradient(0, top, 0, H); g.addColorStop(0, deep[0]); g.addColorStop(1, deep[1]);
  c.fillStyle = g; c.fillRect(0, top, W, H - top + 2);
  const amp = tod === 'storm' ? 2.2 : 1;
  for (let l = 0; l < 5; l++) {
    const y0 = top + 6 + l * l * 9, par = 0.25 + l * 0.18;
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W + 20; x += 20) { const wx = x + camX * par; c.lineTo(x, y0 + Math.sin(wx * 0.02 + G.time * (0.8 + l * 0.2)) * (2 + l * 1.5) * amp + Math.sin(wx * 0.007 - G.time * 0.6) * 3 * amp); }
    c.lineTo(W, H); c.closePath();
    c.fillStyle = `rgba(${tod === 'dawn' ? '120,140,190' : tod === 'dusk' ? '140,110,170' : '40,70,130'},${0.08 + l * 0.04})`; c.fill();
  }
  if (tod === 'dawn' || tod === 'dusk') { c.fillStyle = '#ffd6a0'; for (let i = 0; i < 14; i++) { const y = top + 3 + i * 4, w = 40 + i * 9 + Math.sin(G.time * 2 + i) * 8; c.globalAlpha = 0.22 * (1 - i / 14); c.fillRect(W * 0.3 - camX * 0.04 - w / 2, y, w, 1.5); } c.globalAlpha = 1; }
  if (glow && (tod === 'night' || tod === 'storm')) {
    for (const p of SPARK) {
      const par = 0.3 + p.d * 0.6, x = ((p.x - camX * par) % 3000 + 3000) % 3000 - 100; if (x < -20 || x > W + 20) continue;
      const y = top + 8 + p.d * p.d * (H - top - 10) + Math.sin(x * 0.02 + G.time) * 3;
      const a = Math.max(0, Math.sin(G.time * p.s + p.p)) * (0.5 + p.d * 0.5);
      if (a < 0.05) continue; c.globalAlpha = a; const sz = 6 + p.d * 12; c.drawImage(SPR.cyan, x - sz / 2, y - sz / 2, sz, sz);
    }
    c.globalAlpha = 1;
  }
}
function hillsFar(c, camX, base, col, seed, par, amp) {
  const r = rng(seed); const pts = Array.from({ length: 40 }, () => r());
  c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W + 40; x += 40) { const wx = x + camX * par; const i = Math.floor(wx / 120), f = wx / 120 - i; const a = pts[((i % 40) + 40) % 40], b = pts[(((i + 1) % 40) + 40) % 40]; c.lineTo(x, base - (a + (b - a) * (0.5 - Math.cos(f * Math.PI) / 2)) * amp); }
  c.lineTo(W, H); c.fill();
}
function farLighthouse(c, sx, sy, s) {
  c.fillStyle = '#0a0d18'; c.beginPath(); c.moveTo(sx - 6 * s, sy); c.lineTo(sx + 6 * s, sy); c.lineTo(sx + 4 * s, sy - 40 * s); c.lineTo(sx - 4 * s, sy - 40 * s); c.fill();
  c.fillRect(sx - 5 * s, sy - 46 * s, 10 * s, 6 * s);
  if (F('lit') && !F('dark')) { beam(c, sx, sy - 43 * s, 900 * s, 0.7); c.globalAlpha = 0.9; c.drawImage(SPR.warm, sx - 14 * s, sy - 57 * s, 28 * s, 28 * s); c.globalAlpha = 1; }
}
function beam(c, x, y, len, inten) {
  const a = G.time * 0.9, cs = Math.cos(a), dir = cs > 0 ? 1 : -1, k = Math.pow(Math.abs(cs), 0.6) * inten * G.flicker;
  const g = c.createLinearGradient(x, y, x + dir * len, y); g.addColorStop(0, `rgba(255,236,180,${0.55 * k})`); g.addColorStop(1, 'rgba(255,236,180,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x + dir * len, y - len * 0.09); c.lineTo(x + dir * len, y + len * 0.09); c.lineTo(x, y + 3); c.fill();
}
function rain(c, slant = 0.25) {
  c.strokeStyle = 'rgba(180,200,230,.35)'; c.lineWidth = 1.2; c.beginPath();
  for (const d of RAIN) { const y = ((d.y + G.time * d.v) % (VH + 60)) - OY - 30, x = ((d.x + G.time * d.v * slant) % (W + 100)) - 50; c.moveTo(x, y); c.lineTo(x - d.l * slant, y - d.l); }
  c.stroke();
}

/* ---------------- characters ---------------- */
function person(c, x, y, o) {
  const s = o.s || 1, f = o.face || 1, sw = o.moving ? Math.sin(o.walk || 0) : 0, bob = o.moving ? Math.abs(Math.cos(o.walk || 0)) * 2 : 0;
  c.save(); c.translate(x, y - bob); c.scale(f * s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = o.leg || '#1a1c2a'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(-4, -36); c.lineTo(-4 + sw * 9, -3); c.moveTo(4, -36); c.lineTo(4 - sw * 9, -3); c.stroke();
  c.fillStyle = '#111'; c.beginPath(); c.ellipse(-4 + sw * 9 + 3, -2, 6, 3, 0, 0, 7); c.ellipse(4 - sw * 9 + 3, -2, 6, 3, 0, 0, 7); c.fill();
  c.fillStyle = o.coat; c.beginPath(); c.moveTo(-14, -34); c.lineTo(14, -34); c.lineTo(10, -76); c.quadraticCurveTo(0, -83, -10, -76); c.closePath(); c.fill();
  c.strokeStyle = o.coat; c.lineWidth = 7; c.beginPath(); c.moveTo(-8, -72); c.lineTo(-11 - sw * 5, -46); c.stroke();
  c.beginPath(); c.moveTo(8, -72); c.lineTo(o.lantern ? 17 : 11 + sw * 5, o.lantern ? -54 : -46); c.stroke();
  c.fillStyle = o.skin || '#e6c1a0'; c.beginPath(); c.arc(1, -90, 10, 0, 7); c.fill();
  if (o.hair) { c.fillStyle = o.hair; c.beginPath(); c.arc(0, -92, 11, Math.PI * 0.95, Math.PI * 2.1); c.fill(); c.beginPath(); c.arc(-9, -94, 6, 0, 7); c.fill(); }
  if (o.cap) { c.fillStyle = o.cap; c.beginPath(); c.ellipse(1, -98, 12, 5, 0, Math.PI, 0); c.fill(); c.fillRect(-11, -99, 24, 4); c.fillRect(6, -97, 10, 3); }
  if (o.beard) { c.fillStyle = o.beard; c.beginPath(); c.ellipse(4, -84, 8, 7, 0, 0, Math.PI); c.fill(); }
  c.fillStyle = '#222'; c.beginPath(); c.arc(6, -92, 1.4, 0, 7); c.fill();
  if (o.scarf) {
    c.fillStyle = o.scarf; c.fillRect(-9, -81, 19, 6);
    const wv = Math.sin(G.time * 4 + x * 0.01) * 4 + (o.moving ? 6 : 0);
    c.beginPath(); c.moveTo(-8, -79); c.quadraticCurveTo(-20, -74 + wv * 0.3, -26 - wv, -66 + wv * 0.5); c.lineTo(-22 - wv, -62 + wv * 0.5); c.quadraticCurveTo(-16, -70, -6, -75); c.fill();
  }
  if (o.cane) { c.strokeStyle = '#5b3d22'; c.lineWidth = 3; c.beginPath(); c.moveTo(12, -46); c.lineTo(18, -2); c.stroke(); }
  if (o.lantern) {
    c.strokeStyle = '#3a2a18'; c.lineWidth = 2; c.beginPath(); c.moveTo(18, -55); c.lineTo(18, -50); c.stroke();
    c.fillStyle = '#ffcf7a'; c.fillRect(13, -50, 10, 13); c.strokeStyle = '#3a2a18'; c.strokeRect(13, -50, 10, 13); c.fillStyle = '#3a2a18'; c.fillRect(12, -52, 12, 3); c.fillRect(12, -37, 12, 2);
  }
  c.restore();
}
function cat(c, x, y, f, ph, moving) {
  c.save(); c.translate(x, y); c.scale(f, 1);
  const sw = moving ? Math.sin(ph) : 0;
  c.strokeStyle = '#e8e6e0'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-8, -6); c.lineTo(-8 + sw * 3, 0); c.moveTo(7, -6); c.lineTo(7 - sw * 3, 0); c.stroke();
  c.fillStyle = '#efede7'; c.beginPath(); c.ellipse(0, -9, 12, 6, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(12, -15, 6, 0, 7); c.fill();
  c.beginPath(); c.moveTo(8, -19); c.lineTo(10, -26); c.lineTo(13, -20); c.moveTo(13, -20); c.lineTo(16, -26); c.lineTo(17, -18); c.fill();
  c.strokeStyle = '#efede7'; c.lineWidth = 3; c.beginPath(); c.moveTo(-11, -10); c.quadraticCurveTo(-22, -14 + Math.sin(G.time * 3) * 3, -18, -26); c.stroke();
  c.fillStyle = '#7fd9c9'; c.beginPath(); c.arc(14, -16, 1.2, 0, 7); c.fill();
  c.fillStyle = '#c0392b'; c.fillRect(8, -12, 6, 2);
  c.restore();
}
function boat(c, x, y, name, tod) {
  const b = Math.sin(G.time * 1.3 + x) * 3;
  c.save(); c.translate(x, y + b); c.rotate(Math.sin(G.time * 1.1) * 0.02);
  c.fillStyle = tod === 'dawn' ? '#7a4a33' : '#2a1c16'; c.beginPath(); c.moveTo(-110, -30); c.lineTo(115, -34); c.quadraticCurveTo(100, 6, 70, 8); c.lineTo(-80, 8); c.quadraticCurveTo(-104, -4, -110, -30); c.fill();
  c.fillStyle = tod === 'dawn' ? '#e7e0cf' : '#3a3a44'; c.fillRect(-110, -36, 225, 6);
  c.fillStyle = tod === 'dawn' ? '#d9cdb1' : '#2c2c36'; c.fillRect(-30, -78, 60, 42); c.fillStyle = tod === 'dawn' ? '#6f8fb5' : '#1b2238'; c.fillRect(-20, -70, 16, 14); c.fillRect(4, -70, 16, 14);
  c.strokeStyle = tod === 'dawn' ? '#5a4030' : '#1a1410'; c.lineWidth = 4; c.beginPath(); c.moveTo(60, -36); c.lineTo(60, -140); c.stroke();
  if (name) { c.fillStyle = tod === 'dawn' ? '#f1e6cf' : '#8d8a80'; c.font = 'bold 14px Georgia, serif'; c.fillText(name, -86, -10); }
  c.restore();
}

/* ---------------- audio ---------------- */
const A = { ctx: null };
function audio() {
  if (!A.ctx) {
    try { A.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    const a = A.ctx; A.master = a.createGain(); A.master.gain.value = 0.9; A.master.connect(a.destination);
    A.sfxBus = a.createGain(); A.sfxBus.gain.value = settings.sound ? 1 : 0; A.sfxBus.connect(A.master);
    A.amb = a.createGain(); A.amb.gain.value = settings.sound ? 1 : 0; A.amb.connect(A.master);
    A.mus = a.createGain(); A.mus.gain.value = settings.music ? 0.5 : 0; A.mus.connect(A.master);
    const dl = a.createDelay(1), fb = a.createGain(), lp = a.createBiquadFilter(); dl.delayTime.value = 0.37; fb.gain.value = 0.42; lp.type = 'lowpass'; lp.frequency.value = 2200;
    A.musIn = a.createGain(); A.musIn.connect(A.mus); A.musIn.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(A.mus);
    A.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = A.noise.getChannelData(0); let br = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; br = (br + 0.02 * w) / 1.02; d[i] = i % 2 ? w * 0.6 : br * 3.5; }
    const loop = (type, f, q) => { const s = a.createBufferSource(); s.buffer = A.noise; s.loop = true; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; const g = a.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(A.amb); s.start(); return g; };
    A.sea = loop('lowpass', 520); A.wind = loop('bandpass', 380, 0.6); A.rain = loop('highpass', 1800);
    const o = a.createOscillator(), lo = a.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 52; lo.type = 'lowpass'; lo.frequency.value = 160; A.hum = a.createGain(); A.hum.gain.value = 0; o.connect(lo); lo.connect(A.hum); A.hum.connect(A.amb); o.start();
    A.next = 0;
  }
  if (A.ctx.state === 'suspended') A.ctx.resume();
  return A.ctx;
}
function applyAudioSettings() { if (!A.ctx) return; A.sfxBus.gain.value = settings.sound ? 1 : 0; A.amb.gain.value = settings.sound ? 1 : 0; A.mus.gain.value = settings.music ? 0.5 : 0; }
function tone(f, d, type, vol, when, dest, f2) {
  const a = A.ctx; if (!a) return; const t0 = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g); g.connect(dest || A.sfxBus); o.start(t0); o.stop(t0 + d + 0.05);
}
function noiseHit(d, vol, type, f, when, f2) {
  const a = A.ctx; if (!a) return; const t0 = a.currentTime + (when || 0), s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  s.buffer = A.noise; fl.type = type; fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + d);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); s.connect(fl); fl.connect(g); g.connect(A.sfxBus); s.start(t0, Math.random()); s.stop(t0 + d + 0.05);
}
function sfx(n) {
  if (!audio()) return;
  if (n === 'pick') [880, 1320, 1760].forEach((f, i) => tone(f, 0.5, 'sine', 0.08, i * 0.07));
  else if (n === 'ok') [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.8, 'triangle', 0.07, i * 0.1));
  else if (n === 'fail') { tone(140, 0.4, 'sawtooth', 0.05, 0, null, 70); noiseHit(0.3, 0.1, 'lowpass', 300); }
  else if (n === 'click') tone(600, 0.06, 'triangle', 0.05);
  else if (n === 'step') noiseHit(0.06, 0.05, 'lowpass', 500);
  else if (n === 'door') { tone(180, 0.9, 'sawtooth', 0.025, 0, null, 110); noiseHit(0.5, 0.06, 'bandpass', 900, 0, 300); }
  else if (n === 'lever') { noiseHit(0.2, 0.25, 'lowpass', 400); tone(90, 0.25, 'square', 0.05, 0, null, 50); }
  else if (n === 'thunder') { noiseHit(3.2, 0.9, 'lowpass', 260, 0, 50); noiseHit(1.2, 0.5, 'lowpass', 900, 0.05, 80); }
  else if (n === 'page') noiseHit(0.18, 0.12, 'highpass', 2500);
  else if (n === 'engine') { for (let i = 0; i < 6; i++) noiseHit(0.12, 0.3, 'lowpass', 300, i * 0.13); tone(60, 1.2, 'sawtooth', 0.06, 0.2, null, 52); }
  else if (n === 'light') { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 1.6, 'sine', 0.06, i * 0.12, A.musIn)); }
}
const MODES = { calm: [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392, 440], storm: [110, 130.8, 146.8, 164.8, 196, 220, 261.6], dawn: [146.8, 164.8, 185, 220, 246.9, 293.7, 329.6, 370, 440] };
function audioTick(dt) {
  if (!A.ctx) return; const a = A.ctx, sc = SCENES[S ? S.scene : 'path'] || {}, tod = S ? S.tod : 'night', out = !!sc.outdoor, storm = tod === 'storm';
  const set = (g, v) => g.gain.setTargetAtTime(v, a.currentTime, 0.6);
  set(A.sea, (out ? 0.32 : 0.07) * (0.7 + 0.3 * Math.sin(G.time * 0.55)) * (storm ? 1.6 : 1));
  set(A.wind, storm ? (out ? 0.35 : 0.16) : out ? 0.06 : 0.02);
  set(A.rain, storm ? (out ? 0.22 : 0.09) : 0);
  set(A.hum, S && S.scene === 'tower' && F('genOn') ? 0.05 : S && S.scene === 'lamp' && F('genOn') ? 0.02 : 0);
  if (!settings.music) return;
  if (A.next < a.currentTime) A.next = a.currentTime + 0.1;
  while (A.next < a.currentTime + 0.3) {
    const mode = tod === 'dawn' ? 'dawn' : storm ? 'storm' : 'calm', sc2 = MODES[mode], w = A.next - a.currentTime;
    if (Math.random() < (storm ? 0.55 : 0.42)) { const f = sc2[Math.floor(Math.random() * sc2.length)] * (Math.random() < 0.3 ? 2 : 1); tone(f, 3.2, 'triangle', 0.045, w, A.musIn); tone(f * 2, 1.4, 'sine', 0.012, w, A.musIn); }
    if (Math.random() < 0.08) { const f = sc2[0] / 2; tone(f, 5, 'sine', 0.05, w, A.musIn); tone(f * 1.5, 5, 'sine', 0.025, w, A.musIn); }
    A.next += storm ? 0.42 : 0.62;
  }
}

/* ---------------- UI helpers ---------------- */
const ui = $('#ui'), dlg = $('#dlg');
let toastT = 0;
function toast(m, ms) { const e = $('#toast'); e.textContent = m; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, ms || 1800); }
function renderHud() { if (!S) return; $('#obj').innerHTML = S.obj ? `<b>✦</b>${esc(t(S.obj))}` : ''; $('#bJournal').hidden = !has('journal'); }
function renderInv() {
  const inv = $('#inv'); if (!S) { inv.innerHTML = ''; return; }
  inv.innerHTML = S.items.map(i => `<button class="it" data-it="${i}" title="${esc(t('it_' + i))}" aria-label="${esc(t('it_' + i))}">${ITEMS[i]}</button>`).join('');
  inv.querySelectorAll('[data-it]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); audio(); const i = b.dataset.it; if (i === 'journal') journal(); else toast(ITEMS[i] + '  ' + t('it_' + i)); }));
}
function showGame(on) { $('#hud').hidden = !on; $('#inv').hidden = !on; if (on) { renderHud(); renderInv(); } }
function panel(html, wide) { ui.innerHTML = `<div class="panel${wide ? ' wide' : ''}">${html}</div>`; ui.classList.add('dim'); ui.hidden = false; const f = ui.querySelector('[data-focus]'); if (f && !matchMedia('(pointer:coarse)').matches) f.focus(); }
function closePanel() { ui.innerHTML = ''; ui.hidden = true; ui.classList.remove('dim'); }
function on(sel, fn) { const el = ui.querySelector(sel); if (el) el.addEventListener('click', e => { audio(); sfx('click'); fn(e); }); }
async function card(text, ms) { const c = $('#card'); c.textContent = text; c.classList.add('on'); await sleep(ms || 2400); c.classList.remove('on'); await sleep(1000); }
async function fade(on) { $('#fade').classList.toggle('on', on); await sleep(1250); }

/* ---------------- dialogue ---------------- */
let dlgState = null;
function say(who, key, p) {
  return new Promise(res => {
    const text = t(key, p), nar = who === 'nar';
    dlg.hidden = false; dlg.classList.toggle('nar', nar);
    dlg.querySelector('.who').textContent = nar ? '' : t('n_' + who);
    dlg.querySelector('.who').hidden = nar;
    $('#choices').innerHTML = ''; dlg.querySelector('.more').hidden = true;
    const el = dlg.querySelector('.txt'); el.textContent = '';
    const cps = settings.speed === 'slow' ? 28 : settings.speed === 'fast' ? 140 : 60;
    const st = { text, shown: 0, done: false, res, t0: performance.now(), cps };
    dlgState = st;
    const tick = () => {
      if (dlgState !== st || st.done) return;
      st.shown = Math.min(text.length, Math.floor((performance.now() - st.t0) / 1000 * cps));
      el.textContent = text.slice(0, st.shown);
      if (st.shown >= text.length) { st.done = true; dlg.querySelector('.more').hidden = false; } else requestAnimationFrame(tick);
    };
    if (G.frozen) { st.shown = text.length; el.textContent = text; st.done = true; } else tick();
  });
}
function advance() {
  const st = dlgState; if (!st || st.choice) return;
  if (!st.done) { st.done = true; st.shown = st.text.length; dlg.querySelector('.txt').textContent = st.text; dlg.querySelector('.more').hidden = false; return; }
  dlgState = null; dlg.hidden = true; sfx('click'); st.res();
}
async function talk(lines) { for (const [w, k] of lines) await say(w, k); }
function choose(keys) {
  return new Promise(res => {
    dlg.hidden = false; dlg.classList.remove('nar'); dlg.querySelector('.who').hidden = true; dlg.querySelector('.txt').textContent = ''; dlg.querySelector('.more').hidden = true;
    dlgState = { choice: true };
    const ch = $('#choices'); ch.innerHTML = keys.map((k, i) => `<button data-i="${i}">${esc(t(k))}</button>`).join('');
    ch.querySelectorAll('button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); sfx('click'); dlgState = null; dlg.hidden = true; ch.innerHTML = ''; res(+b.dataset.i); }));
    if (!matchMedia('(pointer:coarse)').matches) ch.querySelector('button').focus();
  });
}
dlg.addEventListener('click', e => { e.stopPropagation(); audio(); advance(); });
async function memory(id, key) { await say('ela', key); if (!S.mem[id]) { S.mem[id] = 1; sfx('light'); toast('✦ ' + t('memories') + ' ' + memCount() + '/5', 2200); save(); } }

/* ---------------- puzzles ---------------- */
function pzShell(title, body, wide) { panel(`<h2>${esc(title)}</h2><div class="pz">${body}<div class="msg" id="pzMsg"></div></div><button class="btn" id="pzClose">${esc(t('close'))}</button>`, wide); }
function pzClock() {
  return new Promise(res => {
    let h = 3, m = 15;
    const draw = () => {
      const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2;
      const ticks = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return `<line x1="${100 + Math.sin(a) * 74}" y1="${100 - Math.cos(a) * 74}" x2="${100 + Math.sin(a) * 84}" y2="${100 - Math.cos(a) * 84}" stroke="#3b2a17" stroke-width="${i % 3 ? 2 : 4}"/>`; }).join('');
      $('#clk').innerHTML = `<circle cx="100" cy="100" r="94" fill="#5b3d22"/><circle cx="100" cy="100" r="88" fill="#f1e5c8"/>${ticks}<line x1="100" y1="100" x2="${100 + Math.sin(ha) * 46}" y2="${100 - Math.cos(ha) * 46}" stroke="#2a1d10" stroke-width="7" stroke-linecap="round"/><line x1="100" y1="100" x2="${100 + Math.sin(ma) * 70}" y2="${100 - Math.cos(ma) * 70}" stroke="#2a1d10" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="100" r="6" fill="#2a1d10"/>`;
      $('#clkT').textContent = `${h}:${String(m).padStart(2, '0')}`;
    };
    pzShell(t('pz_clock'), `<svg id="clk" viewBox="0 0 200 200" width="220" height="220"></svg><div id="clkT" style="font-family:Georgia,serif;font-size:22px"></div>
      <div class="row" style="width:100%;max-width:340px"><div class="wheel" style="flex:1"><b>${esc(t('pz_hour'))}</b><div class="row"><button class="arrow" id="hM">−</button><button class="arrow" id="hP">+</button></div></div><div class="wheel" style="flex:1"><b>${esc(t('pz_min'))}</b><div class="row"><button class="arrow" id="mM">−</button><button class="arrow" id="mP">+</button></div></div></div>
      <button class="btn main" id="pzTry" data-focus>${esc(t('pz_try'))}</button>`);
    draw();
    const step = (dh, dm) => { m += dm; if (m >= 60) { m -= 60; dh++; } if (m < 0) { m += 60; dh--; } h = ((h + dh - 1) % 12 + 12) % 12 + 1; sfx('click'); draw(); };
    on('#hM', () => step(-1, 0)); on('#hP', () => step(1, 0)); on('#mM', () => step(0, -5)); on('#mP', () => step(0, 5));
    on('#pzTry', () => { if (h === 7 && m === 40) { closePanel(); res(true); } else { sfx('fail'); $('#pzMsg').textContent = t('pz_wrong'); } });
    on('#pzClose', () => { closePanel(); res(false); });
  });
}
function pzGen() {
  return new Promise(res => {
    const order = ['air', 'spark', 'fuel'], icon = { fuel: '⛽', air: '💨', spark: '⚡' }; let seq = [];
    pzShell(t('pz_gen'), `<div class="lamps"><b></b><b></b><b></b></div><div class="levers">${order.map(k => `<button class="lever" data-k="${k}"><i>${icon[k]}</i>${esc(t(k))}</button>`).join('')}</div>`);
    const upd = () => { ui.querySelectorAll('.lamps b').forEach((b, i) => b.classList.toggle('on', i < seq.length)); ui.querySelectorAll('.lever').forEach(l => { l.dataset.on = seq.includes(l.dataset.k) ? '1' : '0'; }); };
    ui.querySelectorAll('.lever').forEach(l => l.addEventListener('click', async () => {
      audio(); if (seq.includes(l.dataset.k) || seq.length >= 3) return; seq.push(l.dataset.k); sfx('lever'); upd();
      if (seq.length === 3) {
        if (seq.join() === 'fuel,air,spark') { sfx('engine'); await sleep(900); closePanel(); res(true); }
        else { await sleep(500); sfx('fail'); $('#pzMsg').textContent = t('gen_fail'); seq = []; upd(); }
      }
    }));
    on('#pzClose', () => { closePanel(); res(false); });
  });
}
function pzLock(code) {
  return new Promise(res => {
    const d = [1, 9, 8, 6];
    pzShell(t('pz_lock'), `<div class="wheels">${d.map((_, i) => `<div class="wheel"><button data-u="${i}">▲</button><span id="w${i}"></span><button data-d="${i}">▼</button></div>`).join('')}</div><button class="btn main" id="pzTry" data-focus>${esc(t('pz_open'))}</button>`);
    const draw = () => d.forEach((v, i) => { $('#w' + i).textContent = v; });
    ui.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.u; d[i] = (d[i] + 1) % 10; sfx('click'); draw(); }));
    ui.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.d; d[i] = (d[i] + 9) % 10; sfx('click'); draw(); }));
    draw();
    on('#pzTry', () => { if (d.join('') === code) { closePanel(); res(true); } else { sfx('fail'); $('#pzMsg').textContent = t('pz_wrong'); } });
    on('#pzClose', () => { closePanel(); res(false); });
  });
}
function pzMirror() {
  return new Promise(res => {
    const CW = 6, CH = 4, C = 60, M = [{ x: 2, y: 1, o: '/' }, { x: 2, y: 3, o: '/' }, { x: 4, y: 3, o: '\\' }], lens = { x: 4, y: 0 }, src = { x: 0, y: 1 };
    pzShell(t('pz_mirror'), `<div class="small" style="margin:0">${esc(t('pz_mirrorHelp'))}</div><canvas id="mc" width="${CW * C}" height="${CH * C}" style="border-radius:12px;background:#0a0f20;width:${CW * C}px;max-width:100%"></canvas>`);
    const c = $('#mc'), g = c.getContext('2d'); let solved = false, t0 = performance.now();
    const trace = () => {
      let x = src.x, y = src.y, dx = 1, dy = 0; const pts = [[x * C + 6, y * C + C / 2]]; let hit = false;
      for (let i = 0; i < 30; i++) {
        x += dx; y += dy; if (x < 0 || y < 0 || x >= CW || y >= CH) { pts.push([clamp(x, -0.1, CW) * C + (dx < 0 ? C : 0) - (dx > 0 ? 0 : 0), y * C + C / 2]); pts[pts.length - 1] = [(x + 0.5) * C - dx * C / 2, (y + 0.5) * C - dy * C / 2]; break; }
        const m = M.find(q => q.x === x && q.y === y);
        if (x === lens.x && y === lens.y) { pts.push([(x + 0.5) * C, (y + 0.5) * C]); hit = true; break; }
        if (m) { pts.push([(x + 0.5) * C, (y + 0.5) * C]); if (m.o === '/') { [dx, dy] = [-dy, -dx]; } else { [dx, dy] = [dy, dx]; } }
      }
      return { pts, hit };
    };
    const draw = () => {
      if (!document.body.contains(c)) return;
      const tm = (performance.now() - t0) / 1000; g.clearRect(0, 0, c.width, c.height);
      g.strokeStyle = 'rgba(241,194,125,.08)'; for (let i = 0; i <= CW; i++) { g.beginPath(); g.moveTo(i * C, 0); g.lineTo(i * C, CH * C); g.stroke(); } for (let j = 0; j <= CH; j++) { g.beginPath(); g.moveTo(0, j * C); g.lineTo(CW * C, j * C); g.stroke(); }
      const { pts, hit } = trace();
      g.save(); g.shadowColor = '#ffd27a'; g.shadowBlur = 16; g.strokeStyle = `rgba(255,220,140,${0.75 + Math.sin(tm * 6) * 0.15})`; g.lineWidth = 5; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
      g.fillStyle = '#ffcf7a'; g.beginPath(); g.arc(src.x * C + 14, src.y * C + C / 2, 10, 0, 7); g.fill();
      const lx = (lens.x + 0.5) * C, ly = (lens.y + 0.5) * C; g.save(); if (hit) { g.shadowColor = '#fff3c4'; g.shadowBlur = 30; } g.fillStyle = hit ? '#fff6d5' : '#6b7a99'; g.beginPath(); g.ellipse(lx, ly, 16, 22, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = '#c8d6f0'; g.lineWidth = 2; g.beginPath(); g.ellipse(lx, ly, 16, 22, 0, 0, 7); g.stroke();
      for (const m of M) { const mx = (m.x + 0.5) * C, my = (m.y + 0.5) * C; g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(m.x * C + 4, m.y * C + 4, C - 8, C - 8); g.save(); g.translate(mx, my); g.rotate(m.o === '/' ? -Math.PI / 4 : Math.PI / 4); g.fillStyle = '#d7e6ff'; g.fillRect(-24, -3, 48, 6); g.fillStyle = '#5b3d22'; g.fillRect(-24, 3, 48, 3); g.restore(); }
      if (hit && !solved) { solved = true; sfx('ok'); setTimeout(() => { closePanel(); res(true); }, 1100); }
      requestAnimationFrame(draw);
    };
    c.addEventListener('pointerdown', e => {
      if (solved) return; const r = c.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * CW), y = Math.floor((e.clientY - r.top) / r.height * CH);
      const m = M.find(q => q.x === x && q.y === y); if (m) { m.o = m.o === '/' ? '\\' : '/'; sfx('click'); }
    });
    draw();
    on('#pzClose', () => { closePanel(); res(false); });
  });
}
const MORSE = { A: '.-', D: '-..', E: '.', I: '..', L: '.-..', M: '--', N: '-.', R: '.-.', T: '-', Y: '-.--', Z: '--..', K: '-.-' };
function morseTable() { return `<div class="morse">${Object.entries(MORSE).map(([k, v]) => `<div><b>${k}</b> ${v.replace(/\./g, '•').replace(/-/g, '–')}</div>`).join('')}</div>`; }
function pzMorse() {
  return new Promise(res => {
    const word = 'LEYLA', opts = ['MARTI', 'LEYLA', 'DENIZ', 'YILDIZ'];
    pzShell(t('pz_morse'), `<canvas id="msc" width="360" height="150" style="border-radius:12px;width:360px;max-width:100%"></canvas><div id="mtx" style="font-family:ui-monospace,Menlo,monospace;font-size:20px;min-height:28px;letter-spacing:.08em"></div>
      <b>${esc(t('pz_morseQ'))}</b><div class="opts">${opts.map(o => `<button class="btn" style="margin:0" data-o="${o}">${o}</button>`).join('')}</div>
      <button class="btn" id="mRe" style="margin:0">↻ ${esc(t('pz_replay'))}</button><details style="width:100%;text-align:left"><summary>${esc(t('pz_table'))}</summary>${morseTable()}</details>`, true);
    const seq = []; for (const ch of word) { for (const s of MORSE[ch]) seq.push([s === '.' ? 1 : 3, s], [1, null]); seq[seq.length - 1] = [3, ' ']; }
    let t0 = performance.now(); const c = $('#msc'), g = c.getContext('2d');
    const draw = () => {
      if (!document.body.contains(c)) return;
      const u = 0.26, tm = (performance.now() - t0) / 1000 / u; let acc = 0, lit = false, txt = '';
      for (const [d, s] of seq) { if (tm < acc) break; if (s === '.' || s === '-') { if (tm < acc + d) lit = true; txt += s === '.' ? '•' : '–'; } else if (s === ' ' && tm >= acc) txt += '  '; acc += d; }
      if (tm > acc + 6) t0 = performance.now();
      const gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, '#05070d'); gr.addColorStop(0.55, '#0f1626'); gr.addColorStop(1, '#03050a'); g.fillStyle = gr; g.fillRect(0, 0, 360, 150);
      g.fillStyle = 'rgba(80,110,160,.25)'; for (let i = 0; i < 6; i++) { g.fillRect(0, 88 + i * 10 + Math.sin(performance.now() / 500 + i) * 2, 360, 1); }
      g.fillStyle = '#0b0d14'; g.beginPath(); g.moveTo(150, 92); g.lineTo(215, 92); g.lineTo(205, 102); g.lineTo(158, 102); g.fill(); g.fillRect(176, 72, 14, 20);
      if (lit) { g.globalAlpha = 1; g.drawImage(SPR.warm, 151, 40, 64, 64); g.fillStyle = '#fff6d5'; g.beginPath(); g.arc(183, 72, 4, 0, 7); g.fill(); }
      $('#mtx').textContent = txt;
      requestAnimationFrame(draw);
    };
    draw();
    on('#mRe', () => { t0 = performance.now(); });
    ui.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => { audio(); if (b.dataset.o === word) { sfx('ok'); closePanel(); res(true); } else { sfx('fail'); $('#pzMsg').textContent = t('morse_fail'); } }));
    on('#pzClose', () => { closePanel(); res(false); });
  });
}
let jPage = 0;
function journal() {
  if (!has('journal')) return; const wasBusy = G.busy; G.busy = true; sfx('page');
  const pages = ['j1', 'j2', 'j3', 'j4', 'j5', 'j6'];
  const draw = () => {
    panel(`<h2>${esc(t('journal'))}</h2><div class="page"><div class="no">${jPage + 1} / ${pages.length}</div>${esc(t(pages[jPage]))}${pages[jPage] === 'j5' ? morseTable() : ''}</div>
      <div class="row"><button class="btn" id="jp">‹</button><button class="btn" id="jn">›</button></div><button class="btn main" id="jc" data-focus>${esc(t('close'))}</button>`, true);
    on('#jp', () => { jPage = (jPage + pages.length - 1) % pages.length; sfx('page'); draw(); });
    on('#jn', () => { jPage = (jPage + 1) % pages.length; sfx('page'); draw(); });
    on('#jc', () => { closePanel(); G.busy = wasBusy; });
  };
  draw();
}

/* ---------------- scene control ---------------- */
async function go(name, x, face) {
  G.busy = true; await fade(true);
  S.scene = name; const sc = SCENES[name]; G.px = x != null ? x : sc.start; G.tx = null; G.face = face || 1; G.cat.x = G.px - 60 * G.face;
  if (sc.onSwitch) sc.onSwitch();
  save(); await fade(false); G.busy = false;
  if (sc.enter) { G.busy = true; try { await sc.enter(); } finally { G.busy = false; save(); } }
}
function visibleHotspots() { const sc = SCENES[S.scene]; return (sc.hotspots || []).filter(h => !h.show || h.show()); }
async function interact(h) {
  if (G.busy || !h) return; G.busy = true; G.tx = null;
  try { if (h.exit) { if (h.cond && !(await h.cond())) return; G.busy = false; await go(h.exit, h.ex, h.ef); return; } await h.act(); }
  finally { G.busy = false; save(); renderHud(); }
}
function limits() { const sc = SCENES[S.scene]; const l = sc.limits ? sc.limits() : [30, sc.w - 30]; return l; }
function walkTo(x, cb) { const [a, b] = limits(); G.tx = clamp(x, a, b); G.onArrive = cb || null; if (Math.abs(G.tx - G.px) < 4) { G.tx = null; if (cb) cb(); } }
function worldX(clientX) { return clientX / scale + G.camX; }
function worldY(clientY) { return clientY / scale - OY; }
function hitHotspot(wx, wy) {
  let best = null, bd = 1e9;
  for (const h of visibleHotspots()) { const hw = (h.w || 80) / 2 + 14, hy = h.y != null ? h.y : 440, hh = h.h || 120; if (wx > h.x - hw && wx < h.x + hw && wy > hy - hh - 16 && wy < hy + 30) { const d = Math.abs(wx - h.x); if (d < bd) { bd = d; best = h; } } }
  return best;
}

/* ---------------- input ---------------- */
const keys = new Set();
window.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.code === 'F11' && window.ykDesktop) { e.preventDefault(); window.ykDesktop.toggleFullscreen(); return; }
  audio();
  if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && !ui.innerHTML) e.preventDefault();
  if (dlgState && !dlgState.choice && ['Enter', 'Space', 'KeyE', 'NumpadEnter'].includes(e.code)) { e.preventDefault(); advance(); return; }
  keys.add(e.code);
  if (!S || G.attract || ui.innerHTML) { if (e.code === 'Escape' && ui.innerHTML && S && !G.attract && !G.ended) { closePanel(); G.busy = false; } return; }
  if (e.code === 'Escape') pauseMenu();
  else if (e.code === 'KeyJ' && !G.busy) journal();
  else if (['KeyE', 'Enter', 'Space'].includes(e.code) && !G.busy && G.near) { e.preventDefault(); interact(G.near); }
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
cv.addEventListener('pointerdown', e => {
  audio();
  if (dlgState && !dlgState.choice) { advance(); return; }
  if (!S || G.attract || G.busy || ui.innerHTML) return;
  const wx = worldX(e.clientX), wy = worldY(e.clientY), h = hitHotspot(wx, wy);
  if (h) walkTo(h.x + (h.ox || 0), () => interact(h)); else walkTo(wx);
});
cv.addEventListener('pointermove', e => { if (!S || G.attract) return; G.hover = hitHotspot(worldX(e.clientX), worldY(e.clientY)); cv.style.cursor = G.hover ? 'pointer' : 'default'; });
$('#bJournal').addEventListener('click', e => { e.stopPropagation(); audio(); if (!G.busy) journal(); });
$('#bPause').addEventListener('click', e => { e.stopPropagation(); audio(); pauseMenu(); });
let padPrev = {};
function pollPad() {
  const gp = (navigator.getGamepads ? navigator.getGamepads() : [])[0]; if (!gp) return 0;
  const b = i => gp.buttons[i] && gp.buttons[i].pressed, edge = i => { const v = b(i), p = padPrev[i]; padPrev[i] = v; return v && !p; };
  let x = gp.axes[0] || 0; if (Math.abs(x) < 0.25) x = 0; if (b(14)) x = -1; if (b(15)) x = 1;
  if (edge(0)) { if (dlgState && !dlgState.choice) advance(); else if (!G.busy && G.near && !ui.innerHTML) interact(G.near); }
  if (edge(9) && S && !G.attract) { if (ui.innerHTML) { closePanel(); G.busy = false; } else pauseMenu(); }
  return x;
}

/* ---------------- main loop ---------------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!G.frozen) G.time += dt;
  if (!S) return;
  const sc = SCENES[S.scene]; if (!sc) return;
  // movement
  let dir = (keys.has('ArrowLeft') || keys.has('KeyA') ? -1 : 0) + (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0);
  const pdx = pollPad(); if (pdx) dir = Math.sign(pdx);
  G.moving = false;
  if (!G.busy && !G.attract && !ui.innerHTML && !G.frozen) {
    const [la, lb] = limits(), sp = 175;
    if (dir) { G.tx = null; G.face = dir; const nx = G.px + dir * sp * dt, ox = G.px; G.px = clamp(nx, la, lb); G.moving = Math.abs(G.px - ox) > 0.01; if (nx < 20 || nx > sc.w - 20) { const ex = visibleHotspots().find(h => h.exit && (nx < 20 ? h.x < 60 : h.x > sc.w - 60)); if (ex) interact(ex); } if (nx > lb + 1 && sc.blockMsg && !G.blockSaid) { G.blockSaid = true; interact({ act: sc.blockMsg }); } }
    else if (G.tx != null) { const d = G.tx - G.px; if (Math.abs(d) < 3) { G.tx = null; const cb = G.onArrive; G.onArrive = null; if (cb) cb(); } else { G.face = Math.sign(d); G.px += Math.sign(d) * Math.min(Math.abs(d), sp * dt); G.moving = true; } }
  } else if (G.autoWalk) { const d = G.autoWalk - G.px; if (Math.abs(d) > 2) { G.face = Math.sign(d); G.px += Math.sign(d) * Math.min(Math.abs(d), 150 * dt); G.moving = true; } }
  if (!dir && G.tx == null) G.blockSaid = false;
  if (G.moving) { const prev = G.walk; G.walk += dt * 9; if (Math.floor(prev / Math.PI) !== Math.floor(G.walk / Math.PI)) sfx('step'); }
  // cat follows
  if (F('catFollow') && sc.cat !== false) { const target = G.px - 55 * G.face, d = target - G.cat.x; G.cat.moving = Math.abs(d) > 6; if (G.cat.moving) { G.cat.x += Math.sign(d) * Math.min(Math.abs(d), (Math.abs(d) > 90 ? 220 : 120) * dt); G.cat.face = Math.sign(d); G.cat.walk += dt * 12; } }
  // near hotspot
  G.near = null; if (!G.busy && !G.attract) { let bd = 75; for (const h of visibleHotspots()) { const d = Math.abs(h.x + (h.ox || 0) - G.px); if (d < bd) { bd = d; G.near = h; } } }
  // camera
  const target = clamp(G.px - W / 2, 0, Math.max(0, sc.w - W)); if (sc.w < W) G.camX = (sc.w - W) / 2; else if (G.attract) G.camX = (Math.sin(G.time * 0.05) * 0.5 + 0.5) * (sc.w - W); else G.camX += (target - G.camX) * Math.min(1, dt * 4);
  G.flicker = F('flicker') ? (0.55 + 0.45 * Math.abs(Math.sin(G.time * 13) * Math.sin(G.time * 3.1))) : 1;
  if (S.tod === 'storm' && !G.frozen && (sc.outdoor || sc.windows) && Math.random() < dt * 0.12) { G.flash = 1; setTimeout(() => sfx('thunder'), 300 + Math.random() * 900); }
  G.flash = Math.max(0, G.flash - dt * 2.5);
  audioTick(dt);
  render(sc);
}
function render(sc) {
  if (window.innerWidth < 2 || window.innerHeight < 2) return;
  const k = scale * dpr;
  cx.setTransform(k, 0, 0, k, 0, OY * k);
  cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
  sc.draw(cx, G.camX);
  cx.save(); cx.translate(-G.camX, 0);
  if (sc.npcs) sc.npcs(cx);
  if (F('catFollow') && sc.cat !== false) cat(cx, G.cat.x, sc.floor || 440, G.cat.face, G.cat.walk, G.cat.moving);
  if (!G.attract && !G.hidePlayer) person(cx, G.px, sc.floor || 440, { face: G.face, walk: G.walk, moving: G.moving, coat: '#22304f', hair: '#3a2416', scarf: '#c0392b', lantern: has('lamp'), s: sc.ps || 1 });
  cx.restore();
  if (sc.front) sc.front(cx, G.camX);
  // darkness
  const a = sc.dark ? sc.dark() : 0;
  if (a > 0.01) {
    const kd = k / 2; dx.setTransform(1, 0, 0, 1, 0, 0); dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, dark.width, dark.height);
    dx.fillStyle = `rgba(3,5,14,${a})`; dx.fillRect(0, 0, dark.width, dark.height);
    dx.setTransform(kd, 0, 0, kd, -G.camX * kd, OY * kd); dx.globalCompositeOperation = 'destination-out';
    const lights = (sc.lights ? sc.lights() : []).slice();
    if (has('lamp') && !G.attract && !G.hidePlayer) lights.push({ x: G.px + 18 * G.face * (sc.ps || 1), y: (sc.floor || 440) - 44 * (sc.ps || 1), r: 200 + Math.sin(G.time * 7) * 6, i: 1 });
    for (const L of lights) { const g = dx.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r); g.addColorStop(0, `rgba(0,0,0,${L.i})`); g.addColorStop(0.55, `rgba(0,0,0,${L.i * 0.55})`); g.addColorStop(1, 'rgba(0,0,0,0)'); dx.fillStyle = g; dx.fillRect(L.x - L.r, L.y - L.r, L.r * 2, L.r * 2); }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(dark, 0, 0, cv.width, cv.height);
    cx.setTransform(k, 0, 0, k, -G.camX * k, OY * k); cx.globalCompositeOperation = 'lighter';
    for (const L of lights) if (L.warm !== false) { cx.globalAlpha = 0.16 * L.i; cx.drawImage(SPR.warm, L.x - L.r * 0.6, L.y - L.r * 0.6, L.r * 1.2, L.r * 1.2); }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  cx.setTransform(k, 0, 0, k, 0, OY * k);
  if (S.tod === 'storm' && (sc.outdoor || sc.windows)) rain(cx);
  if (G.flash > 0) { cx.fillStyle = `rgba(220,230,255,${G.flash * 0.55})`; cx.fillRect(0, -OY, W, VH); }
  // hotspot labels
  if (!G.busy && !G.attract && !ui.innerHTML && !G.frozen) {
    const hs = G.hover || G.near;
    for (const h of visibleHotspots()) {
      const x = h.x - G.camX, y = (h.y != null ? h.y : 440) - (h.h || 120) - 8; if (h.exit) continue;
      cx.globalAlpha = 0.5 + 0.5 * Math.sin(G.time * 3 + h.x); cx.drawImage(SPR.cyan, x - 7, y - 4, 14, 14); cx.globalAlpha = 1;
    }
    if (hs) {
      const lbl = (h => h.exit ? (h.x < 100 ? '‹ ' : '') + t(h.label) + (h.x > 100 ? ' ›' : '') : t(h.label))(hs);
      cx.font = '600 15px system-ui, sans-serif'; const tw = cx.measureText(lbl).width + 20, x = clamp(hs.x - G.camX, tw / 2 + 4, W - tw / 2 - 4), y = (hs.y != null ? hs.y : 440) - (hs.h || 120) - 26;
      cx.fillStyle = 'rgba(8,12,28,.82)'; cx.beginPath(); cx.roundRect(x - tw / 2, y - 14, tw, 26, 13); cx.fill(); cx.strokeStyle = 'rgba(241,194,125,.5)'; cx.stroke();
      cx.fillStyle = '#f3ead8'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(lbl, x, y); cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
    }
  }
}

/* ---------------- menus ---------------- */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (G.attract && ui.innerHTML) menuScreen(); });
function startAttract() { G.attract = true; G.ended = false; S = newState(); S.scene = 'path'; S.tod = 'night'; S.flags = {}; showGame(false); }
function menuScreen() {
  startAttract();
  const sv = store.get('save', null);
  panel(`<div class="logo">${esc(t('title'))}</div><div class="sub">${esc(t('subtitle'))}</div>
    ${sv ? `<button class="btn main" id="bCont" data-focus>${esc(t('cont'))}</button>` : ''}
    <button class="btn ${sv ? '' : 'main'}" id="bNew" ${sv ? '' : 'data-focus'}>${esc(t('newGame'))}</button>
    <div class="row"><button class="btn" id="bSet">${esc(t('settings'))}</button><button class="btn" id="bAbout">${esc(t('about'))}</button></div>
    <div class="small">${esc(t('footer'))} · <a href="privacy.html" target="_blank" rel="noopener">${esc(t('privacy'))}</a>${deferredInstall ? ` · <a href="#" id="bInst">${esc(t('install'))}</a>` : ''}<br>© 2026 Miava</div>`);
  on('#bCont', () => startGame(sv));
  on('#bNew', () => { if (sv) { panel(`<h2>${esc(t('newGame'))}</h2><p>${esc(t('newConfirm'))}</p><div class="row"><button class="btn" id="bNo">${esc(t('no'))}</button><button class="btn main" id="bYes" data-focus>${esc(t('yes'))}</button></div>`); on('#bNo', menuScreen); on('#bYes', () => startGame(null)); } else startGame(null); });
  on('#bSet', () => settingsScreen(menuScreen));
  on('#bAbout', () => { panel(`<h2>${esc(t('about'))}</h2><p style="line-height:1.6;font-family:Georgia,serif">${esc(t('aboutText'))}</p><p class="small">${esc(t('controls'))}</p><button class="btn main" id="bB" data-focus>${esc(t('close'))}</button>`); on('#bB', menuScreen); });
  on('#bInst', e => { e.preventDefault(); if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; menuScreen(); } });
}
function settingsScreen(back) {
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(settings[k]) === String(v)}">${esc(l)}</button>`).join('')}</div>`;
  panel(`<h2>${esc(t('settings'))}</h2>
    <div class="set"><span>${esc(t('sound'))}</span>${seg('sound', [[true, t('on')], [false, t('off')]])}</div>
    <div class="set"><span>${esc(t('music'))}</span>${seg('music', [[true, t('on')], [false, t('off')]])}</div>
    <div class="set"><span>${esc(t('textSpeed'))}</span>${seg('speed', [['slow', t('slow')], ['normal', t('normal')], ['fast', t('fast')]])}</div>
    <div class="set"><span>${esc(t('language'))}</span><div class="seg">${Object.keys(TXT).map(k => `<button data-l="${k}" aria-pressed="${k === lang}">${esc(TXT[k].langName)}</button>`).join('')}</div></div>
    <button class="btn main" id="bB" data-focus>${esc(t('close'))}</button>`);
  ui.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { audio(); const v = b.dataset.v === 'true' ? true : b.dataset.v === 'false' ? false : b.dataset.v; settings[b.dataset.k] = v; saveSettings(); applyAudioSettings(); sfx('click'); settingsScreen(back); }));
  ui.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => { lang = b.dataset.l; store.set('lang', lang); document.documentElement.lang = lang; document.title = t('title') + ' — ' + t('subtitle'); renderHud(); renderInv(); settingsScreen(back); }));
  on('#bB', back);
}
function pauseMenu() {
  if (!S || G.attract || G.ended) return; const wasBusy = G.busy; G.busy = true;
  panel(`<h2>${esc(t('paused'))}</h2><button class="btn main" id="bR" data-focus>${esc(t('resume'))}</button>${has('journal') ? `<button class="btn" id="bJ">${esc(t('journal'))}</button>` : ''}<button class="btn" id="bS">${esc(t('settings'))}</button><button class="btn" id="bM">${esc(t('menu'))}</button>
    <div class="small">✦ ${esc(t('memories'))}: ${memCount()}/5<br>${esc(t('controls'))}</div>`);
  on('#bR', () => { closePanel(); G.busy = wasBusy; });
  on('#bJ', () => { closePanel(); G.busy = wasBusy; journal(); });
  on('#bS', () => settingsScreen(() => { closePanel(); G.busy = wasBusy; pauseMenu(); }));
  on('#bM', () => { save(); closePanel(); dlg.hidden = true; dlgState = null; menuScreen(); });
}
async function startGame(sv) {
  closePanel(); audio(); G.attract = false; G.ended = false; G.hidePlayer = false; G.autoWalk = null; G.npc = {};
  S = sv ? Object.assign(newState(), sv) : newState(); S.ends = store.get('ends', {});
  if (!sv) store.del('save');
  G.px = S.x; G.tx = null; G.cat.x = G.px - 60; showGame(true);
  const sc = SCENES[S.scene]; if (sc.onSwitch) sc.onSwitch();
  if (sc.enter) { G.busy = true; try { await sc.enter(); } finally { G.busy = false; save(); } }
}
function endScreen(which) {
  G.ended = true; S.ends[which] = 1; store.set('ends', S.ends); store.del('save'); showGame(false);
  const both = S.ends.A && S.ends.B;
  panel(`<div class="sub" style="margin:0">${esc(t('theEnd'))}</div><h2 style="font-size:34px;margin:6px 0 12px">${esc(t(which === 'A' ? 'endA' : 'endB'))}</h2>
    <p class="small" style="font-size:16px">✦ ${esc(t('memCount', { n: memCount() }))}</p><p style="font-family:Georgia,serif;font-style:italic">${esc(t(both ? 'allEnd' : 'otherEnd'))}</p>
    <button class="btn main" id="bA" data-focus>${esc(t('again'))}</button><button class="btn" id="bM">${esc(t('menu'))}</button><div class="small">© 2026 Miava</div>`);
  on('#bA', () => startGame(null)); on('#bM', menuScreen);
}
