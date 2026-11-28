'use strict';
/* Yakamoz — scenes and story. © 2026 Miava */
const FLOOR = 440;
const TODCOL = {
  dusk: { land: '#2a2236', grass: '#3b3049', far: '#4a3b5e', far2: '#5e4a6e', wood: '#3a2a2a' },
  night: { land: '#0b1020', grass: '#121a30', far: '#141c38', far2: '#1b2547', wood: '#1a1622' },
  storm: { land: '#06080f', grass: '#0b0f1a', far: '#0d1220', far2: '#121829', wood: '#100e14' },
  dawn: { land: '#3b3346', grass: '#4f5b4a', far: '#6b6283', far2: '#8b7c9a', wood: '#5a3e30' }
};
const TC = () => TODCOL[S.tod] || TODCOL.night;
function groundStrip(c, from, to, col, top = FLOOR) {
  c.fillStyle = col; c.beginPath(); c.moveTo(from, H + 10); c.lineTo(from, top);
  for (let x = from; x <= to; x += 24) c.lineTo(x, top - 3 - Math.abs(Math.sin(x * 0.13)) * 5);
  c.lineTo(to, top); c.lineTo(to, H + 10); c.fill();
}
function tufts(c, from, to, col) { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); for (let x = from; x < to; x += 17) { const h = 6 + Math.abs(Math.sin(x * 1.7)) * 10, sw = Math.sin(G.time * 1.5 + x * 0.05) * 2; c.moveTo(x, FLOOR - 2); c.lineTo(x + sw, FLOOR - h); c.moveTo(x + 4, FLOOR - 2); c.lineTo(x + 6 + sw, FLOOR - h * 0.7); } c.stroke(); }
function pine(c, x, base, h, col) { c.fillStyle = col; for (let i = 0; i < 4; i++) { const y = base - h * 0.25 - i * h * 0.2, w = h * 0.32 * (1 - i * 0.2); c.beginPath(); c.moveTo(x - w, y + h * 0.12); c.lineTo(x, y - h * 0.22); c.lineTo(x + w, y + h * 0.12); c.fill(); } c.fillRect(x - 3, base - h * 0.25, 6, h * 0.25); }
function rockShape(c, x, y, w, h, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w / 2, y - h * 0.8, x - w * 0.15, y - h); c.quadraticCurveTo(x + w * 0.3, y - h * 1.05, x + w / 2, y - h * 0.4); c.lineTo(x + w / 2, y); c.fill(); }
function lighthouseBig(c, x, base) {
  const top = 70, wb = 70, wt = 46, n = S.tod === 'dawn';
  for (let i = 0; i < 6; i++) {
    const y1 = base - (base - top) * i / 6, y2 = base - (base - top) * (i + 1) / 6, w1 = wb - (wb - wt) * i / 6, w2 = wb - (wb - wt) * (i + 1) / 6;
    c.fillStyle = i % 2 ? (n ? '#c0473f' : '#3a1a20') : (n ? '#efe9de' : '#2b2f3e');
    c.beginPath(); c.moveTo(x - w1, y1); c.lineTo(x + w1, y1); c.lineTo(x + w2, y2); c.lineTo(x - w2, y2); c.fill();
  }
  c.fillStyle = n ? '#2d2f38' : '#0e1018'; c.fillRect(x - wt - 12, top - 6, (wt + 12) * 2, 8);
  c.strokeStyle = c.fillStyle; c.lineWidth = 2; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(x + i * 13, top - 6); c.lineTo(x + i * 13, top - 22); c.stroke(); } c.fillRect(x - wt - 12, top - 24, (wt + 12) * 2, 3);
  const lit = F('lit') && !F('dark');
  c.fillStyle = lit ? `rgba(255,236,170,${0.85 * G.flicker})` : (n ? '#9fb7cf' : '#1a2236'); c.fillRect(x - 28, top - 58, 56, 52);
  c.strokeStyle = n ? '#2d2f38' : '#0e1018'; c.lineWidth = 3; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x + i * 18, top - 58); c.lineTo(x + i * 18, top - 6); c.stroke(); }
  c.fillStyle = n ? '#2d2f38' : '#0e1018'; c.beginPath(); c.moveTo(x - 34, top - 58); c.lineTo(x, top - 84); c.lineTo(x + 34, top - 58); c.fill();
  if (lit) { beam(c, x, top - 32, 1400, 1); c.globalAlpha = 0.9 * G.flicker; c.drawImage(SPR.warm, x - 70, top - 102, 140, 140); c.globalAlpha = 1; }
  c.fillStyle = n ? '#5b3a26' : '#140e0c'; c.beginPath(); c.moveTo(x - 18, base); c.lineTo(x - 18, base - 52); c.quadraticCurveTo(x, base - 66, x + 18, base - 52); c.lineTo(x + 18, base); c.fill();
  if (F('doorOpen')) { c.fillStyle = F('genOn') ? 'rgba(255,210,140,.75)' : '#05060a'; c.beginPath(); c.moveTo(x - 14, base); c.lineTo(x - 14, base - 50); c.quadraticCurveTo(x, base - 62, x + 14, base - 50); c.lineTo(x + 14, base); c.fill(); }
}
function cottageExt(c, x) {
  const n = S.tod === 'dawn', base = FLOOR + 2;
  c.fillStyle = n ? '#6d6470' : '#191d2c'; c.fillRect(x - 130, base - 150, 260, 150);
  c.fillStyle = n ? '#3f2f2f' : '#0d0f18'; c.beginPath(); c.moveTo(x - 150, base - 146); c.lineTo(x, base - 230); c.lineTo(x + 150, base - 146); c.fill();
  c.fillRect(x + 70, base - 236, 26, 60);
  c.fillStyle = n ? '#4a3021' : '#120d0c'; c.fillRect(x - 22, base - 92, 44, 92);
  c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(x + 14, base - 46, 3, 0, 7); c.fill();
  c.fillStyle = n ? '#8fb0cc' : '#0b1124'; c.fillRect(x - 100, base - 110, 46, 40); c.fillRect(x + 56, base - 110, 46, 40);
  c.strokeStyle = n ? '#3f2f2f' : '#06080f'; c.lineWidth = 3; [x - 77, x + 79].forEach(wx => { c.beginPath(); c.moveTo(wx, base - 110); c.lineTo(wx, base - 70); c.moveTo(wx - 23, base - 90); c.lineTo(wx + 23, base - 90); c.stroke(); });
}
function npcRiza(c, x, f) { person(c, x, FLOOR, { face: f, coat: '#3d4a3a', cap: '#2b2b33', beard: '#c9c2b4', skin: '#d8b08c', leg: '#26262e' }); }
function npcKemal(c, x, f) { person(c, x, FLOOR, { face: f, coat: '#5a4030', cap: '#3a3a44', beard: '#eeeae0', skin: '#dcb592', leg: '#2a2422', cane: true }); }

/* ---------------- DOCK ---------------- */
SCENES.dock = {
  w: 1500, start: 330, outdoor: true,
  draw(c, camX) {
    const k = TC(); drawSky(c, S.tod, camX, 330);
    hillsFar(c, camX, 330, k.far2, 3, 0.2, 40);
    farLighthouse(c, 980 - camX * 0.35, 318, 1.2);
    drawSea(c, camX, 330, S.tod);
    c.save(); c.translate(-camX, 0);
    rockShape(c, 1240, FLOOR + 10, 600, 120, k.far); groundStrip(c, 1060, 1500, k.land); tufts(c, 1100, 1500, k.grass);
    pine(c, 1330, FLOOR, 170, k.land); pine(c, 1420, FLOOR, 130, k.land);
    c.fillStyle = k.wood; for (let x = 40; x < 1150; x += 110) c.fillRect(x, FLOOR, 12, 120);
    c.fillRect(0, FLOOR, 1150, 14); c.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < 1150; x += 28) c.fillRect(x, FLOOR, 2, 14);
    c.fillStyle = k.wood; c.fillRect(412, FLOOR - 34, 18, 34); c.fillRect(408, FLOOR - 38, 26, 6);
    c.fillStyle = S.tod === 'dawn' ? '#7a5a3a' : '#16121a'; c.fillRect(580, FLOOR - 44, 64, 44); c.fillRect(600, FLOOR - 82, 54, 38); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(580, FLOOR - 24, 64, 2); c.fillRect(600, FLOOR - 64, 54, 2);
    if (!F('plank')) { c.fillStyle = S.tod === 'dawn' ? '#9a7a52' : '#2a2226'; c.save(); c.translate(560, FLOOR - 20); c.rotate(-0.3); c.fillRect(0, 0, 50, 7); c.restore(); }
    c.fillStyle = '#0c0e16'; c.fillRect(816, FLOOR - 160, 6, 160); c.fillRect(808, FLOOR - 168, 22, 10);
    if (S.tod !== 'dawn') { c.fillStyle = '#ffd690'; c.fillRect(812, FLOOR - 158, 14, 10); }
    c.restore();
  },
  npcs(c) {
    if (G.npc.boatX != null) boat(c, G.npc.boatX, FLOOR + 14, G.npc.boatName || '', S.tod);
    if (G.npc.riza) npcRiza(c, 255, 1);
    if (G.npc.kemal) npcKemal(c, 270, 1);
  },
  dark() { return { dusk: 0.15, night: 0.5, storm: 0.6, dawn: 0 }[S.tod] || 0; },
  lights() { return S.tod === 'dawn' ? [] : [{ x: 819, y: FLOOR - 150, r: 230, i: 0.95 }]; },
  hotspots: [
    { id: 'post', x: 421, h: 70, label: 'hs_post', show: () => F('introDone'), act: () => memory('post', 'mem_post') },
    { id: 'crates', x: 612, h: 100, label: 'hs_crates', show: () => F('introDone'), act: async () => { if (!F('plank')) { await say('ela', 'crates_take'); setF('plank'); give('plank'); } else await say('ela', 'crates_empty'); } },
    { id: 'lamp', x: 819, h: 175, label: 'hs_lamppost', show: () => F('introDone'), act: () => say('ela', 'lamppost') },
    { id: 'exP', x: 1470, h: 160, label: 'ex_path', exit: 'path', ex: 70, show: () => F('introDone') }
  ],
  onSwitch() { if (!F('introDone')) { G.npc.riza = true; G.npc.boatX = 160; G.npc.boatName = ''; } },
  async enter() {
    if (F('introDone')) return;
    G.npc.riza = true; G.npc.boatX = 160; G.face = -1;
    await card(t('ch1'), 2200);
    await say('nar', 'intro1'); await say('nar', 'intro2');
    await talk([['riza', 'r1'], ['ela', 'e1'], ['riza', 'r2'], ['riza', 'r3'], ['riza', 'r4']]);
    give('lamp');
    await say('ela', 'e2');
    G.npc.riza = false; const t0 = performance.now();
    while (performance.now() - t0 < 3500) { G.npc.boatX = 160 - Math.pow((performance.now() - t0) / 3500, 1.6) * 520; await sleep(16); }
    G.npc.boatX = null; setF('introDone'); obj('obj_cottage'); save();
  }
};

/* ---------------- PATH ---------------- */
SCENES.path = {
  w: 2300, start: 70, outdoor: true,
  draw(c, camX) {
    const k = TC(); drawSky(c, S.tod, camX, 335);
    hillsFar(c, camX, 335, k.far2, 7, 0.15, 30);
    farLighthouse(c, 1500 - camX * 0.45, 300, 1.5);
    drawSea(c, camX, 335, S.tod);
    hillsFar(c, camX, 410, k.far, 21, 0.6, 70);
    c.save(); c.translate(-camX, 0);
    groundStrip(c, 0, 2300, k.land);
    rockShape(c, 140, FLOOR + 6, 220, 70, k.land);
    for (const [x, h] of [[640, 190], [700, 140], [1500, 220], [1580, 160], [1660, 200], [2050, 150]]) pine(c, x, FLOOR, h, k.land);
    tufts(c, 0, 2300, k.grass);
    c.fillStyle = k.wood; c.fillRect(516, FLOOR - 90, 7, 90); c.fillRect(480, FLOOR - 88, 80, 16); c.fillRect(486, FLOOR - 66, 70, 14);
    if (!F('catFollow')) { rockShape(c, 860, FLOOR + 2, 70, 26, k.far); c.save(); c.translate(860, FLOOR - 22); cat(c, 0, 0, -1, 0, false); c.restore(); }
    cottageExt(c, 1180);
    c.fillStyle = k.wood; for (let x = 1360; x < 1460; x += 24) c.fillRect(x, FLOOR - 40, 5, 40); c.fillRect(1356, FLOOR - 34, 108, 4);
    c.restore();
  },
  dark() { return { dusk: 0.2, night: 0.5, storm: 0.6, dawn: 0 }[S.tod] || 0; },
  lights() { return []; },
  hotspots: [
    { id: 'sea', x: 150, h: 120, label: 'hs_sea', act: () => memory('sea', 'mem_sea') },
    { id: 'sign', x: 520, h: 110, label: 'hs_sign', act: () => say('ela', 'sign') },
    { id: 'cat', x: 860, h: 70, label: 'hs_cat', show: () => !F('catFollow'), act: async () => { await say('ela', 'cat1'); await say('ela', 'cat2'); setF('catFollow'); G.cat.x = 860; sfx('pick'); } },
    { id: 'house', x: 1180, h: 110, label: 'hs_house', act: async () => { sfx('door'); G.busy = false; await go('cottage', 110); } },
    { id: 'exD', x: 30, h: 160, label: 'ex_dock', exit: 'dock', ex: 1440, ef: -1 },
    { id: 'exC', x: 2270, h: 160, label: 'ex_cliff', exit: 'cliff', ex: 70 }
  ],
  onSwitch() { if (S.tod === 'dusk') S.tod = 'night'; },
  async enter() { if (!F('pathSeen')) { setF('pathSeen'); await say('ela', 'path_enter'); } }
};

/* ---------------- COTTAGE ---------------- */
function drawClock(c, x, y, h, m) {
  c.fillStyle = '#3b2615'; c.fillRect(x - 30, y - 40, 60, 120); c.fillStyle = '#e9dcbc'; c.beginPath(); c.arc(x, y, 24, 0, 7); c.fill();
  c.strokeStyle = '#2a1d10'; c.lineCap = 'round'; const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2;
  c.lineWidth = 3.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ha) * 13, y - Math.cos(ha) * 13); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ma) * 20, y - Math.cos(ma) * 20); c.stroke();
  c.fillStyle = '#b08d3c'; const sw = F('clock') ? Math.sin(G.time * 3) * 0.3 : 0; c.save(); c.translate(x, y + 30); c.rotate(sw); c.fillRect(-1, 0, 2, 34); c.beginPath(); c.arc(0, 38, 7, 0, 7); c.fill(); c.restore();
}
SCENES.cottage = {
  w: 1100, start: 110, outdoor: false,
  draw(c, camX) {
    c.save(); c.translate(-camX, 0);
    const g = c.createLinearGradient(0, -OY, 0, FLOOR); g.addColorStop(0, '#1d1714'); g.addColorStop(1, '#3a2b22'); c.fillStyle = g; c.fillRect(-W, -OY, 1100 + 2 * W, FLOOR + OY);
    c.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 0; x < 1100; x += 46) c.fillRect(x, -OY, 3, FLOOR + OY);
    c.fillStyle = '#2a1e17'; c.fillRect(-W, FLOOR - 70, 1100 + 2 * W, 8);
    c.fillStyle = '#4a3324'; c.fillRect(-W, FLOOR, 1100 + 2 * W, H - FLOOR + 10); c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = FLOOR + 14; y < H; y += 18) c.fillRect(-W, y, 1100 + 2 * W, 2);
    // window with night sea
    c.save(); c.beginPath(); c.rect(450, 150, 150, 120); c.clip();
    const sk = c.createLinearGradient(0, 150, 0, 230); const kk = SKY[S.tod]; sk.addColorStop(0, kk[1]); sk.addColorStop(1, kk[3]); c.fillStyle = sk; c.fillRect(450, 150, 150, 80);
    c.fillStyle = S.tod === 'storm' ? '#060a14' : '#0b1430'; c.fillRect(450, 228, 150, 42);
    for (let i = 0; i < 8; i++) { c.globalAlpha = Math.max(0, Math.sin(G.time * 1.3 + i * 2.1)); c.drawImage(SPR.cyan, 455 + i * 18, 236 + (i % 3) * 9, 10, 10); } c.globalAlpha = 1;
    c.fillStyle = '#05070c'; c.fillRect(560, 196, 6, 32); if (F('lit') && !F('dark')) { c.globalAlpha = G.flicker; c.drawImage(SPR.warm, 545, 180, 36, 36); c.globalAlpha = 1; }
    c.restore(); c.strokeStyle = '#2b1d14'; c.lineWidth = 8; c.strokeRect(450, 150, 150, 120); c.lineWidth = 4; c.beginPath(); c.moveTo(525, 150); c.lineTo(525, 270); c.moveTo(450, 210); c.lineTo(600, 210); c.stroke();
    // door
    c.fillStyle = '#24170f'; c.fillRect(20, FLOOR - 190, 80, 190); c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(88, FLOOR - 95, 4, 0, 7); c.fill();
    // stove
    c.fillStyle = '#121214'; c.fillRect(130, FLOOR - 110, 90, 110); c.fillRect(160, -OY, 22, FLOOR - 110 + OY); c.fillStyle = '#1e1e22'; c.fillRect(145, FLOOR - 80, 60, 40);
    // table
    c.fillStyle = '#5a3c26'; c.fillRect(290, FLOOR - 78, 150, 10); c.fillRect(300, FLOOR - 68, 10, 68); c.fillRect(420, FLOOR - 68, 10, 68);
    if (!F('letter')) { c.fillStyle = '#efe3c8'; c.save(); c.translate(345, FLOOR - 82); c.rotate(-0.08); c.fillRect(0, 0, 34, 6); c.restore(); } else { c.fillStyle = '#efe3c8'; c.fillRect(380, FLOOR - 82, 30, 4); }
    c.fillStyle = '#7a6a50'; c.fillRect(312, FLOOR - 100, 14, 22); c.fillStyle = '#b4cbe0'; c.fillRect(314, FLOOR - 112, 10, 12);
    drawClock(c, 680, 230, F('clock') ? 7 : 3, F('clock') ? 40 : 15);
    // dresser + photo
    c.fillStyle = '#4b3121'; c.fillRect(780, FLOOR - 110, 120, 110); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(788, FLOOR - 74, 104, 2); c.fillRect(788, FLOOR - 38, 104, 2);
    c.fillStyle = '#b08d3c'; c.fillRect(818, FLOOR - 150, 40, 40); c.fillStyle = '#8a9db3'; c.fillRect(822, FLOOR - 146, 32, 32); c.fillStyle = '#2b2f3e'; c.fillRect(828, FLOOR - 132, 6, 16); c.fillRect(842, FLOOR - 128, 5, 12);
    // rope hook
    c.fillStyle = '#2b1d14'; c.fillRect(948, 250, 14, 6);
    if (!F('rope')) { c.strokeStyle = '#a88a5a'; c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(955, 290 + i * 4, 18 - i * 2, 34, 0, 0, 7); c.stroke(); } }
    // bed
    c.fillStyle = '#3b2617'; c.fillRect(990, FLOOR - 70, 110, 70); c.fillRect(990, FLOOR - 120, 10, 120); c.fillStyle = '#6c7b95'; c.fillRect(1000, FLOOR - 86, 100, 22); c.fillStyle = '#d9cdb1'; c.fillRect(1004, FLOOR - 98, 34, 14);
    c.restore();
  },
  dark() { return 0.6; },
  lights() { return [{ x: 525, y: 220, r: 170, i: 0.45, warm: false }]; },
  hotspots: [
    { id: 'exO', x: 60, h: 190, label: 'ex_out', exit: 'path', ex: 1180 },
    { id: 'stove', x: 175, h: 110, label: 'hs_stove', act: () => say('ela', 'stove') },
    { id: 'letter', x: 365, h: 90, label: 'hs_letter', act: async () => { await say('nar', 'letter1'); await say('nar', 'letter2'); await say('nar', 'letter3'); if (!F('clock')) { await say('ela', 'letter_e'); obj('obj_key'); } setF('letter'); } },
    { id: 'clock', x: 680, y: FLOOR, h: 280, label: 'hs_clock', act: async () => {
      if (F('clock')) { await say('ela', 'clock_done'); return; }
      await say('ela', 'clock_pre'); const ok = await pzClock();
      if (ok) { sfx('ok'); setF('clock'); await say('ela', 'clock_ok'); give('key'); await sleep(300); give('journal'); await say('ela', 'clock_got'); obj('obj_tower'); }
    } },
    { id: 'photo', x: 838, h: 150, label: 'hs_photo', act: () => memory('photo', 'photo') },
    { id: 'rope', x: 955, y: FLOOR, h: 200, label: 'hs_rope', show: () => !F('rope'), act: async () => { await say('ela', 'rope'); setF('rope'); give('rope'); } },
    { id: 'bed', x: 1045, h: 100, label: 'hs_bed', act: () => say('ela', 'bed') }
  ],
  async enter() { if (!F('cotSeen')) { setF('cotSeen'); await card(t('ch2'), 2000); await say('ela', 'cot_enter'); } }
};

/* ---------------- CLIFF ---------------- */
const bridgeFixed = () => F('bridgeP') && F('bridgeR');
SCENES.cliff = {
  w: 1900, start: 70, outdoor: true,
  draw(c, camX) {
    const k = TC(); drawSky(c, S.tod, camX, 360);
    hillsFar(c, camX, 360, k.far2, 31, 0.15, 25);
    drawSea(c, camX, 360, S.tod);
    c.save(); c.translate(-camX, 0);
    groundStrip(c, 0, 700, k.land); groundStrip(c, 900, 1900, k.land);
    c.fillStyle = k.land; c.beginPath(); c.moveTo(700, FLOOR); c.lineTo(690, H + 10); c.lineTo(640, H + 10); c.fill(); c.beginPath(); c.moveTo(900, FLOOR); c.lineTo(915, H + 10); c.lineTo(960, H + 10); c.fill();
    tufts(c, 0, 690, k.grass); tufts(c, 910, 1900, k.grass);
    rockShape(c, 420, FLOOR + 4, 130, 80, k.far);
    for (const [x, h] of [[230, 160], [1150, 190], [1240, 140], [1820, 170]]) pine(c, x, FLOOR, h, k.land);
    // bridge
    c.fillStyle = k.wood; c.fillRect(690, FLOOR - 60, 8, 64); c.fillRect(902, FLOOR - 60, 8, 64);
    const fixed = bridgeFixed();
    for (let i = 0; i < 9; i++) { const x = 700 + i * 22; const sag = Math.sin(i / 8 * Math.PI) * 14; if (!fixed && i >= 3 && i <= 5 && !(F('bridgeP') && i === 4)) continue; c.fillRect(x, FLOOR + sag - 2, 18, 6); }
    c.strokeStyle = S.tod === 'dawn' ? '#a88a5a' : '#2c2622'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(694, FLOOR - 56); if (fixed || F('bridgeR')) c.quadraticCurveTo(800, FLOOR - 20, 906, FLOOR - 56); else { c.quadraticCurveTo(730, FLOOR - 30, 750, FLOOR + 40); c.moveTo(906, FLOOR - 56); c.quadraticCurveTo(870, FLOOR - 30, 860, FLOOR + 30); } c.stroke();
    lighthouseBig(c, 1500, FLOOR + 2);
    c.restore();
  },
  dark() { return { dusk: 0.2, night: 0.48, storm: 0.6, dawn: 0 }[S.tod] || 0; },
  lights() { const L = []; if (F('lit') && !F('dark')) L.push({ x: 1500, y: 40, r: 300, i: 0.9 * G.flicker }); if (F('doorOpen') && F('genOn')) L.push({ x: 1500, y: FLOOR - 30, r: 110, i: 0.7 }); return L; },
  limits() { return bridgeFixed() ? [30, 1870] : [30, 680]; },
  blockMsg: async () => { await say('ela', 'bridge_need'); },
  hotspots: [
    { id: 'exP', x: 30, h: 160, label: 'ex_path', exit: 'path', ex: 2230, ef: -1 },
    { id: 'rock', x: 420, h: 90, label: 'hs_rock', act: () => memory('rock', 'mem_rock') },
    { id: 'bridge', x: 672, h: 90, label: 'hs_bridge', show: () => !bridgeFixed(), act: async () => {
      let used = false;
      if (has('plank') && !F('bridgeP')) { await say('ela', 'bridge_plank'); take('plank'); setF('bridgeP'); used = true; }
      if (has('rope') && !F('bridgeR')) { await say('ela', 'bridge_rope'); take('rope'); setF('bridgeR'); used = true; }
      if (bridgeFixed()) { sfx('ok'); await say('ela', 'bridge_done'); }
      else if (used) await say('ela', 'bridge_half'); else await say('ela', 'bridge_need');
    } },
    { id: 'door', x: 1500, h: 90, label: 'hs_door', act: async () => {
      if (F('doorOpen')) { G.busy = false; await go('tower', 110); return; }
      if (has('key')) { sfx('door'); await say('ela', 'door_key'); take('key'); setF('doorOpen'); G.busy = false; await go('tower', 110); }
      else await say('ela', 'door_nokey');
    } }
  ],
  async enter() { if (!F('cliffSeen')) { setF('cliffSeen'); if (!bridgeFixed()) await say('ela', 'cliff_enter'); } }
};

/* ---------------- TOWER ---------------- */
SCENES.tower = {
  w: 1000, start: 110, outdoor: false,
  draw(c, camX) {
    c.save(); c.translate(-camX, 0);
    const g = c.createLinearGradient(0, -OY, 0, FLOOR); g.addColorStop(0, '#15171f'); g.addColorStop(1, '#2a2d38'); c.fillStyle = g; c.fillRect(-W, -OY, 1000 + 2 * W, FLOOR + OY);
    c.fillStyle = 'rgba(0,0,0,.22)'; for (let y = -OY; y < FLOOR; y += 26) { const off = (Math.floor(y / 26) % 2) * 30; for (let x = -off; x < 1000; x += 60) c.fillRect(x, y, 58, 2), c.fillRect(x, y, 2, 26); }
    c.fillStyle = '#1f2028'; c.fillRect(-W, FLOOR, 1000 + 2 * W, H - FLOOR + 10);
    c.fillStyle = '#0d0e14'; c.beginPath(); c.moveTo(30, FLOOR); c.lineTo(30, FLOOR - 150); c.quadraticCurveTo(70, FLOOR - 190, 110, FLOOR - 150); c.lineTo(110, FLOOR); c.fill();
    // generator
    c.fillStyle = '#3d4250'; c.fillRect(220, FLOOR - 90, 170, 90); c.fillStyle = '#2b2f3a'; c.fillRect(230, FLOOR - 130, 70, 40); c.fillStyle = '#4c5262'; c.fillRect(320, FLOOR - 150, 16, 60);
    const spin = F('genOn') ? G.time * 8 : 0; c.save(); c.translate(400, FLOOR - 55); c.rotate(spin); c.strokeStyle = '#8a8f9c'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 34, 0, 7); c.stroke(); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(34, 0); c.stroke(); } c.restore();
    c.fillStyle = F('genOn') ? '#7dff9a' : '#552222'; c.beginPath(); c.arc(250, FLOOR - 112, 6, 0, 7); c.fill();
    c.strokeStyle = '#3a3f4c'; c.lineWidth = 6; c.beginPath(); c.moveTo(328, FLOOR - 150); c.lineTo(328, -OY); c.stroke();
    // bulbs
    for (const bx of [200, 520, 840]) { c.fillStyle = '#111'; c.fillRect(bx - 2, 150, 4, 30); c.fillStyle = F('genOn') ? '#ffe2a0' : '#3a3a40'; c.beginPath(); c.arc(bx, 188, 9, 0, 7); c.fill(); }
    // scarf
    c.fillStyle = '#2b1d14'; c.fillRect(632, 250, 16, 6); c.fillStyle = '#b0302a'; c.beginPath(); c.moveTo(634, 256); c.quadraticCurveTo(628, 300, 638, 340); c.lineTo(650, 338); c.quadraticCurveTo(642, 300, 646, 256); c.fill();
    // stairs
    c.fillStyle = '#3a3d48'; for (let i = 0; i < 10; i++) { const y = FLOOR - i * 34, x = 800 + (i % 2 ? 60 : 0); c.fillRect(x, y - 10, 110, 10); }
    c.strokeStyle = '#555a68'; c.lineWidth = 3; c.beginPath(); c.moveTo(860, FLOOR); c.lineTo(860, 90); c.stroke();
    c.fillStyle = F('hatchOpen') ? 'rgba(255,220,150,.5)' : '#4a3a2a'; c.fillRect(800, 70, 140, 16);
    c.restore();
  },
  dark() { return F('genOn') ? 0.22 : 0.86; },
  lights() { return F('genOn') ? [200, 520, 840].map(x => ({ x, y: 190, r: 280, i: 0.9 })) : []; },
  hotspots: [
    { id: 'exO', x: 70, h: 160, label: 'ex_out', exit: 'cliff', ex: 1440, ef: -1 },
    { id: 'gen', x: 310, h: 150, label: 'hs_gen', act: async () => {
      if (F('genOn')) { await say('ela', 'gen_done'); return; }
      if (!F('genHint')) { setF('genHint'); await say('ela', 'gen_hint'); }
      const ok = await pzGen(); if (ok) { setF('genOn'); await say('ela', 'gen_ok'); obj('obj_hatch'); }
    } },
    { id: 'scarf', x: 640, y: FLOOR, h: 200, label: 'hs_scarf', act: () => memory('scarf', 'mem_scarf') },
    { id: 'hatch', x: 880, h: 160, label: 'hs_hatch', act: async () => {
      if (F('hatchOpen')) { G.busy = false; await go('lamp', 160); return; }
      if (!F('genOn')) { await say('ela', 'hatch_dark'); return; }
      const ok = await pzLock('0311'); if (ok) { sfx('door'); setF('hatchOpen'); await say('ela', 'hatch_ok'); G.busy = false; await go('lamp', 160); }
    } }
  ],
  async enter() { if (!F('towerSeen')) { setF('towerSeen'); await card(t('ch3'), 2000); await say('ela', 'tower_enter'); obj('obj_gen'); } }
};

/* ---------------- LAMP ROOM ---------------- */
SCENES.lamp = {
  w: 1100, start: 160, outdoor: false, windows: true,
  draw(c, camX) {
    drawSky(c, S.tod, camX * 0.3, 280); drawSea(c, camX * 0.5, 280, S.tod);
    c.save(); c.translate(-camX, 0);
    if (S.flags.storm && !F('morse')) { const on = (Math.floor(G.time * 2.2) % 5) < 2; if (on) { c.globalAlpha = 0.9; c.drawImage(SPR.warm, 830, 270, 40, 40); c.globalAlpha = 1; } c.fillStyle = '#05070c'; c.beginPath(); c.moveTo(825, 300); c.lineTo(875, 300); c.lineTo(868, 306); c.lineTo(830, 306); c.fill(); }
    c.fillStyle = '#0d0f17'; for (let x = -W; x < 1100 + W; x += 180) c.fillRect(x, -OY, 14, FLOOR + OY);
    c.fillRect(-W, -OY, 1100 + 2 * W, 40 + OY); c.fillRect(-W, FLOOR - 60, 1100 + 2 * W, 60);
    c.strokeStyle = '#1b1e28'; c.lineWidth = 3; c.beginPath(); c.moveTo(-W, FLOOR - 90); c.lineTo(1100 + W, FLOOR - 90); c.stroke();
    c.fillStyle = '#15171f'; c.fillRect(-W, FLOOR, 1100 + 2 * W, H - FLOOR + 10); c.fillStyle = 'rgba(255,255,255,.04)'; for (let x = -W; x < 1100 + W; x += 16) c.fillRect(x, FLOOR, 2, H - FLOOR);
    // lamp apparatus
    c.fillStyle = '#2a2d38'; c.fillRect(500, FLOOR - 120, 100, 120); c.fillStyle = '#3a3e4c'; c.fillRect(485, FLOOR - 130, 130, 12);
    const lit = F('lit') && !F('dark'), rot = lit ? G.time * 0.9 : 0;
    c.save(); c.translate(550, FLOOR - 230);
    if (lit) { c.globalAlpha = 0.8 * G.flicker; c.drawImage(SPR.warm, -150, -150, 300, 300); c.globalAlpha = 1; }
    c.fillStyle = '#1b1e28'; c.beginPath(); c.roundRect(-62, -100, 124, 200, 40); c.fill();
    for (let i = 0; i < 9; i++) {
      const y = -88 + i * 20, w = 52 - Math.abs(i - 4) * 5, mid = 1 - Math.abs(i - 4) / 5;
      const gr = c.createLinearGradient(-w, 0, w, 0);
      if (lit) { gr.addColorStop(0, `rgba(255,190,90,${0.35 * G.flicker})`); gr.addColorStop(0.5, `rgba(255,248,215,${(0.6 + mid * 0.4) * G.flicker})`); gr.addColorStop(1, `rgba(255,190,90,${0.35 * G.flicker})`); }
      else { gr.addColorStop(0, 'rgba(120,150,190,.15)'); gr.addColorStop(0.5, `rgba(190,215,240,${0.25 + mid * 0.2})`); gr.addColorStop(1, 'rgba(120,150,190,.15)'); }
      c.fillStyle = gr; c.beginPath(); c.roundRect(-w, y, w * 2, 15, 7); c.fill();
    }
    c.strokeStyle = '#2b2f3c'; c.lineWidth = 4; for (let i = -1; i <= 1; i++) { const xx = Math.sin(rot + i * 1.05) * 50; if (Math.cos(rot + i * 1.05) > 0) { c.beginPath(); c.moveTo(xx, -96); c.lineTo(xx, 96); c.stroke(); } }
    c.fillStyle = lit ? `rgba(255,255,235,${G.flicker})` : '#6b7a99'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill();
    c.fillStyle = '#2a2d38'; c.fillRect(-70, 96, 140, 10); c.fillRect(-70, -110, 140, 10);
    c.restore();
    c.fillStyle = '#3a3d48'; c.fillRect(70, FLOOR - 6, 90, 8); c.fillStyle = '#05060a'; c.fillRect(80, FLOOR - 2, 70, 6);
    c.restore();
    if (F('lit') && !F('dark')) { c.save(); c.translate(-camX, 0); beam(c, 550, FLOOR - 230, 1600, 0.6); c.restore(); }
  },
  dark() { return F('lit') && !F('dark') ? 0.16 : 0.48; },
  lights() { return F('lit') && !F('dark') ? [{ x: 550, y: FLOOR - 230, r: 420, i: 0.95 * G.flicker }] : []; },
  hotspots: [
    { id: 'down', x: 110, h: 60, label: 'ex_down', exit: 'tower', ex: 860, ef: -1, show: () => !S.flags.storm },
    { id: 'lens', x: 550, h: 330, label: 'hs_lens', act: async () => {
      if (F('lit')) { await say('ela', 'lens_done'); return; }
      const ok = await pzMirror(); if (!ok) return;
      setF('lit'); sfx('light'); await say('ela', 'mirror_ok'); obj('');
      await sleep(900); S.tod = 'storm'; G.flash = 1; sfx('thunder'); setF('storm'); save();
      await card(t('ch4'), 2200); await say('nar', 'st1'); await say('ela', 'st2'); obj('obj_morse');
    } },
    { id: 'window', x: 860, h: 230, label: 'hs_window', act: async () => {
      if (!S.flags.storm) { await say('ela', 'window_calm'); return; }
      const ok = await pzMorse(); if (!ok) return;
      setF('morse'); await say('ela', 'morse_ok'); setF('flicker'); G.flash = 1; sfx('thunder'); await say('nar', 'st3'); await say('ela', 'st4'); obj('');
      const ch = await choose(['choiceA', 'choiceB']);
      if (ch === 0) await endingA(); else await endingB();
    } }
  ],
  async enter() { if (!F('lampSeen')) { setF('lampSeen'); await say('ela', 'lamp_enter'); obj('obj_mirror'); } }
};

/* ---------------- endings ---------------- */
async function dawnAtDock(lines, which) {
  await fade(true);
  S.tod = 'dawn'; setF('flicker', false); S.scene = 'dock'; G.px = 400; G.face = -1; G.tx = null; G.hidePlayer = false; G.autoWalk = null;
  G.npc = { kemal: true, boatX: 120, boatName: 'LEYLA' }; G.cat.x = 470; G.cat.face = -1; G.camX = 0;
  await fade(false); await card(t('ch5'), 2200);
  await talk(lines);
  if (memCount() === 5) await say('kemal', 'eS1');
  await sleep(600); endScreen(which);
}
async function endingA() {
  G.busy = true; await fade(true); obj('');
  await say('nar', 'eA1'); setF('flicker', false); await say('nar', 'eA2');
  await dawnAtDock([['kemal', 'eA3'], ['ela', 'eA4'], ['kemal', 'eA5']], 'A');
}
async function endingB() {
  G.busy = true; await say('nar', 'eB1'); await fade(true);
  setF('flicker', false); setF('dark'); S.scene = 'dock'; S.tod = 'storm'; G.px = 760; G.face = -1; G.npc = { boatX: -320, boatName: 'LEYLA' }; G.cat.x = 820; G.camX = 300;
  await fade(false); G.autoWalk = 150;
  await say('nar', 'eB2');
  const t0 = performance.now(); const anim = (async () => { while (performance.now() - t0 < 5000) { G.npc.boatX = -320 + Math.min(1, (performance.now() - t0) / 5000) * 400; await sleep(16); } })();
  await say('nar', 'eB3'); await anim;
  await dawnAtDock([['kemal', 'eB4'], ['ela', 'eB5'], ['kemal', 'eB6']], 'B');
}

/* ---------------- boot & hooks ---------------- */
const SHOTS = {
  dock: () => { S = Object.assign(newState(), { scene: 'dock', tod: 'dusk', items: [], flags: {} }); G.px = 340; G.face = -1; G.npc = { riza: true, boatX: 160 }; say('riza', 'r3'); },
  path: () => { S = Object.assign(newState(), { scene: 'path', tod: 'night', items: ['lamp', 'plank'], flags: { introDone: 1, catFollow: 1, pathSeen: 1 }, obj: 'obj_cottage' }); G.px = 300; G.face = -1; G.cat.x = 380; G.cat.face = -1; G.camX = 0; say('ela', 'mem_sea'); },
  cottage: () => { S = Object.assign(newState(), { scene: 'cottage', tod: 'night', items: ['lamp', 'plank', 'rope'], flags: { introDone: 1, catFollow: 1, rope: 1, cotSeen: 1 }, obj: 'obj_key' }); G.px = 600; G.face = 1; G.cat.x = 520; G.cat.face = 1; say('nar', 'letter3'); },
  cliff: () => { S = Object.assign(newState(), { scene: 'cliff', tod: 'night', items: ['lamp', 'journal'], flags: { introDone: 1, catFollow: 1, bridgeP: 1, bridgeR: 1, doorOpen: 1, genOn: 1, lit: 1, cliffSeen: 1 }, obj: '' }); G.px = 1040; G.face = 1; G.cat.x = 980; G.cat.face = 1; G.camX = 700; },
  lamp: () => { S = Object.assign(newState(), { scene: 'lamp', tod: 'storm', items: ['lamp', 'journal'], flags: { introDone: 1, catFollow: 1, genOn: 1, hatchOpen: 1, lit: 1, storm: 1, lampSeen: 1 }, obj: 'obj_morse' }); G.px = 760; G.face = 1; G.cat.x = 690; G.cat.face = 1; G.flash = 0.6; say('ela', 'st2'); },
  dawn: () => { S = Object.assign(newState(), { scene: 'dock', tod: 'dawn', items: ['lamp', 'journal'], flags: { introDone: 1, catFollow: 1, lit: 1 }, obj: '' }); G.px = 400; G.face = -1; G.npc = { kemal: true, boatX: 120, boatName: 'LEYLA' }; G.cat.x = 470; G.cat.face = -1; G.camX = 0; say('kemal', 'eA5'); },
  menu: () => { menuScreen(); G.time = 40; }
};
window.__yk = {
  interact, walkTo, hs(id) { return visibleHotspots().find(h => h.id === id) || (SCENES[S.scene].hotspots || []).find(h => h.id === id); }, memCount, advance, get dlg() { return dlgState; },
  get S() { return S; }, G, SCENES, go, startGame, menuScreen, journal, F, setF, give, has, t,
  shot(name) { closePanel(); dlg.hidden = true; dlgState = null; G.attract = false; G.ended = false; G.busy = true; G.frozen = false; G.hidePlayer = false; SHOTS[name](); if (name !== 'menu') showGame(true); return true; },
  freeze(v) { G.frozen = v; },
  load(state) { closePanel(); startGame(state); }
};
document.documentElement.lang = lang;
document.title = t('title') + ' — ' + t('subtitle');
menuScreen();
requestAnimationFrame(frame);
['pointerdown', 'keydown'].forEach(n => window.addEventListener(n, () => audio(), { once: true }));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
