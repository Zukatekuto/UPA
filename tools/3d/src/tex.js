/* Procedural textures painted on <canvas>. Everything is seeded, so every build gives the same files. */
import * as THREE from 'three';

let seed = 1;
export const reseed = s => { seed = s >>> 0 || 1; };
export const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const rr = (a, b) => a + (b - a) * rnd();
export const pick = a => a[Math.floor(rnd() * a.length)];

/* colour helpers (sRGB hex strings) */
const hx = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const tone = (h, k) => toHex(hx(h).map(v => v * k));
export const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
export const rgba = (h, a) => { const [r, g, b] = hx(h); return `rgba(${r},${g},${b},${a})`; };

export function canvasTex(w, h, draw, { mime = 'image/jpeg', srgb = true, repeat = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.userData.mimeType = mime; t.anisotropy = 8;
  return t;
}

function noise(g, W, H, n, a, light = '#ffffff', dark = '#000000', size = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rgba(rnd() < .5 ? light : dark, rr(0, a));
    g.fillRect(rnd() * W, rnd() * H, rr(1, size), rr(1, size));
  }
}
/* draw f at x and its horizontal/vertical wrap copies so textures tile without seams */
const wrap = (W, H, f) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) f(ox, oy); };

/* Wood planks. One texture = 1.2 m square, 8 rows of 15 cm planks. */
export const woodFloor = (base = '#b88a5c', s = 11) => canvasTex(1024, 1024, (g, W, H) => {
  reseed(s); g.fillStyle = base; g.fillRect(0, 0, W, H);
  const rows = 8, rh = H / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh, cuts = [rr(0, W)]; if (rnd() < .7) cuts.push((cuts[0] + rr(W * .45, W * .6)) % W); cuts.sort((a, b) => a - b);
    for (let i = 0; i < cuts.length; i++) {
      const x0 = cuts[i], x1 = i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + W, col = tone(mix(base, rnd() < .5 ? '#8a5a35' : '#d8b48a', rr(0, .35)), rr(.9, 1.08));
      for (const o of [-W, 0]) plank(g, x0 + o, y, x1 - x0, rh, col);
    }
  }
}, {});
function plank(g, x, y, w, h, col) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = col; g.fillRect(x, y, w, h);
  const grd = g.createLinearGradient(0, y, 0, y + h); grd.addColorStop(0, 'rgba(255,255,255,.05)'); grd.addColorStop(1, 'rgba(0,0,0,.06)'); g.fillStyle = grd; g.fillRect(x, y, w, h);
  for (let k = 0; k < 22; k++) {
    g.strokeStyle = rgba(rnd() < .7 ? '#3b2412' : '#f3dcc0', rr(.04, .14)); g.lineWidth = rr(.6, 2.2);
    const yy = y + rr(2, h - 2), amp = rr(1, 5), f = rr(.004, .012), ph = rr(0, 6);
    g.beginPath(); for (let xx = x; xx <= x + w; xx += 8) g.lineTo(xx, yy + Math.sin(xx * f + ph) * amp); g.stroke();
  }
  if (rnd() < .35) { const kx = x + rr(.15, .85) * w, ky = y + rr(.3, .7) * h; g.fillStyle = 'rgba(60,35,15,.35)'; g.beginPath(); g.ellipse(kx, ky, rr(5, 10), rr(3, 6), 0, 0, 7); g.fill(); }
  g.restore();
  g.fillStyle = 'rgba(40,22,10,.55)'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, h);
  g.fillStyle = 'rgba(255,240,220,.12)'; g.fillRect(x, y + 2, w, 1);
}

/* Square ceramic / porcelain tiles. n tiles across one texture. */
export const tiles = (base = '#e9e4da', n = 2, grout = '#bdb6aa', veins = true, s = 21) => canvasTex(1024, 1024, (g, W, H) => {
  reseed(s); const t = W / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = tone(base, rr(.975, 1.025)); g.fillRect(i * t, j * t, t, t);
    g.save(); g.beginPath(); g.rect(i * t, j * t, t, t); g.clip();
    noise(g, W, H, 1400, .05, '#ffffff', '#6b6256', 3);
    if (veins) for (let k = 0; k < 5; k++) {
      g.strokeStyle = rgba('#8c8478', rr(.05, .14)); g.lineWidth = rr(.5, 2);
      g.beginPath(); let px = i * t + rr(0, t), py = j * t; g.moveTo(px, py);
      for (let q = 0; q < 12; q++) { px += rr(-30, 30); py += t / 10; g.lineTo(px, py); } g.stroke();
    }
    g.restore();
  }
  g.strokeStyle = grout; g.lineWidth = 5;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, H); g.stroke(); g.beginPath(); g.moveTo(0, i * t); g.lineTo(W, i * t); g.stroke(); }
});

/* Subway-style wall tiles, 2:1, offset rows. */
export const wallTiles = (base = '#f4f4f1', s = 31) => canvasTex(1024, 1024, (g, W, H) => {
  reseed(s); const cols = 4, rows = 8, tw = W / cols, th = H / rows;
  g.fillStyle = '#cfcac2'; g.fillRect(0, 0, W, H);
  for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) {
    const x = c * tw + (r % 2 ? tw / 2 : 0), y = r * th, col = tone(base, rr(.97, 1.02));
    const grd = g.createLinearGradient(x, y, x + tw * .3, y + th); grd.addColorStop(0, tone(col, 1.03)); grd.addColorStop(1, tone(col, .97));
    g.fillStyle = grd; g.fillRect(x + 3, y + 3, tw - 6, th - 6);
  }
});

/* Small mosaic for shower floors. */
export const mosaic = (base = '#9fb7c2', s = 41) => canvasTex(512, 512, (g, W, H) => {
  reseed(s); const n = 16, t = W / n; g.fillStyle = '#d7d4cc'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = tone(mix(base, '#e9eef0', rr(0, .4)), rr(.92, 1.06)); g.fillRect(i * t + 2, j * t + 2, t - 4, t - 4); }
});

/* Painted plaster: nearly flat with a soft roller texture. 2 m per tile. */
export const paint = (base = '#f1ede6', s = 51) => canvasTex(512, 512, (g, W, H) => {
  reseed(s); g.fillStyle = base; g.fillRect(0, 0, W, H);
  noise(g, W, H, 9000, .035, '#ffffff', '#5a5040', 2);
  for (let k = 0; k < 40; k++) wrap(W, H, (ox, oy) => { const x = rr(0, W), y = rr(0, H); g.fillStyle = rgba(rnd() < .5 ? '#ffffff' : '#7a6d5a', .015); g.beginPath(); g.ellipse(x + ox, y + oy, rr(20, 60), rr(20, 60), 0, 0, 7); g.fill(); });
});

/* Woven fabric. 25 cm per tile. */
export const fabric = (base = '#7d8a93', s = 61, coarse = 4) => canvasTex(256, 256, (g, W, H) => {
  reseed(s); g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += coarse) { g.fillStyle = rgba('#000000', rr(.05, .12)); g.fillRect(0, y, W, 1); }
  for (let x = 0; x < W; x += coarse) { g.fillStyle = rgba('#ffffff', rr(.03, .08)); g.fillRect(x, 0, 1, H); }
  noise(g, W, H, 2500, .08, '#ffffff', '#000000', 1.5);
});

/* Long-grain wood for furniture. 1 m per tile. */
export const woodGrain = (base = '#a27148', s = 71) => canvasTex(512, 512, (g, W, H) => {
  reseed(s); g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 70; k++) {
    g.strokeStyle = rgba(rnd() < .75 ? '#2e1a0c' : '#f5dfc2', rr(.04, .13)); g.lineWidth = rr(.6, 3);
    const yy = rr(0, H), amp = rr(2, 9), f = (2 * Math.PI / W) * Math.ceil(rr(1, 3)), ph = rr(0, 6);
    for (const o of [-H, 0, H]) { g.beginPath(); for (let x = 0; x <= W; x += 6) g.lineTo(x, yy + o + Math.sin(x * f + ph) * amp); g.stroke(); }
  }
  noise(g, W, H, 3000, .04, '#ffffff', '#000000', 2);
});

/* Granite / quartz counter top. */
export const granite = (base = '#3c3a38', s = 81) => canvasTex(512, 512, (g, W, H) => {
  reseed(s); g.fillStyle = base; g.fillRect(0, 0, W, H);
  const cols = ['#77726c', '#1d1c1b', '#a9a39a', '#5a4b3e'];
  for (let i = 0; i < 9000; i++) { g.fillStyle = rgba(pick(cols), rr(.2, .7)); const s2 = rr(.8, 3.2); g.fillRect(rnd() * W, rnd() * H, s2, s2); }
});

/* Woven rug with a border and diamond motif (stretched once across the rug). */
export const rugTex = (a = '#c9b79c', b = '#5f7d86', c = '#b4583c', s = 91) => canvasTex(512, 768, (g, W, H) => {
  reseed(s); g.fillStyle = a; g.fillRect(0, 0, W, H);
  g.strokeStyle = b; g.lineWidth = 22; g.strokeRect(26, 26, W - 52, H - 52);
  g.strokeStyle = c; g.lineWidth = 6; g.strokeRect(54, 54, W - 108, H - 108);
  g.fillStyle = rgba(b, .85);
  for (let y = 110; y < H - 100; y += 70) for (let x = 100; x < W - 90; x += 78) { g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x + 22, y); g.lineTo(x, y + 24); g.lineTo(x - 22, y); g.closePath(); g.fill(); }
  g.fillStyle = rgba(c, .9); for (let y = 145; y < H - 100; y += 70) for (let x = 139; x < W - 120; x += 78) g.fillRect(x - 5, y - 5, 10, 10);
  for (let y = 0; y < H; y += 3) { g.fillStyle = rgba('#000000', rr(.02, .07)); g.fillRect(0, y, W, 1); }
  noise(g, W, H, 9000, .1, '#ffffff', '#000000', 2);
}, { repeat: false });

/* Abstract wall prints (stretched once). */
export const artTex = (pal, s = 101) => canvasTex(512, 640, (g, W, H) => {
  reseed(s); g.fillStyle = pal[0]; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) { g.fillStyle = rgba(pal[1 + (i % (pal.length - 1))], rr(.55, .95)); g.beginPath(); g.arc(rr(60, W - 60), rr(60, H - 60), rr(40, 170), rr(0, 3), rr(3.5, 7)); g.lineTo(rr(0, W), rr(0, H)); g.fill(); }
  g.strokeStyle = rgba('#1f2328', .75); g.lineWidth = 5; g.beginPath(); g.moveTo(rr(0, W), 0); g.bezierCurveTo(rr(0, W), H * .3, rr(0, W), H * .7, rr(0, W), H); g.stroke();
  noise(g, W, H, 6000, .06, '#ffffff', '#000000', 2);
}, { repeat: false });

/* Coastal photo-style print: sea, sky, sand (a nod to Bagasbas). */
export const beachTex = () => canvasTex(640, 448, (g, W, H) => {
  reseed(7);
  let gr = g.createLinearGradient(0, 0, 0, H * .5); gr.addColorStop(0, '#7fb4dd'); gr.addColorStop(1, '#e8f1f2'); g.fillStyle = gr; g.fillRect(0, 0, W, H * .5);
  gr = g.createLinearGradient(0, H * .5, 0, H * .72); gr.addColorStop(0, '#2f7f96'); gr.addColorStop(1, '#69b3b8'); g.fillStyle = gr; g.fillRect(0, H * .5, W, H * .22);
  for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = rr(2, 5); g.beginPath(); const y = H * .62 + i * 9; for (let x = 0; x < W; x += 10) g.lineTo(x, y + Math.sin(x * .03 + i) * 3); g.stroke(); }
  gr = g.createLinearGradient(0, H * .7, 0, H); gr.addColorStop(0, '#e6d3b0'); gr.addColorStop(1, '#cdb38a'); g.fillStyle = gr; g.fillRect(0, H * .72, W, H * .28);
  g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(rr(0, W), rr(20, H * .3), rr(30, 80), rr(8, 18), 0, 0, 7); g.fill(); }
  g.fillStyle = '#2d3b2a'; g.fillRect(W * .8, H * .25, 6, H * .5); g.beginPath(); g.ellipse(W * .8 + 3, H * .25, 50, 14, .3, 0, 7); g.fill();
  noise(g, W, H, 5000, .05, '#ffffff', '#000000', 2);
}, { repeat: false });

/* Monstera-style leaf with transparent background. */
export const leafTex = () => canvasTex(256, 256, (g, W, H) => {
  reseed(3); g.translate(W / 2, H - 8);
  g.fillStyle = '#2f6b34'; g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(-120, -40, -110, -200, 0, -245); g.bezierCurveTo(110, -200, 120, -40, 0, 0); g.fill();
  const gr = g.createLinearGradient(-100, 0, 100, -200); gr.addColorStop(0, 'rgba(120,190,90,.35)'); gr.addColorStop(1, 'rgba(0,40,10,.25)'); g.fillStyle = gr; g.fill();
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const y = -50 - i * 45; g.beginPath(); g.moveTo(s * 18, y); g.lineTo(s * 130, y - 30); g.lineTo(s * 130, y - 18); g.lineTo(s * 18, y + 10); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = '#9cc77e'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(4, -120, 0, -240); g.stroke();
}, { mime: 'image/png', repeat: false });

/* Soft contact shadow (rounded rectangle, blurred). */
export const blobTex = () => canvasTex(128, 128, (g, W, H) => {
  g.filter = 'blur(13px)'; g.fillStyle = 'rgba(0,0,0,0.62)';
  g.beginPath(); g.roundRect(28, 28, W - 56, H - 56, 16); g.fill();
}, { mime: 'image/png', repeat: false, srgb: false });

/* Wall-to-floor ambient occlusion strip (dark at the wall). */
export const aoTex = () => canvasTex(4, 64, (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(.35, 'rgba(0,0,0,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}, { mime: 'image/png', repeat: false, srgb: false });

export const clockTex = () => canvasTex(256, 256, (g, W, H) => {
  g.fillStyle = '#fbfaf7'; g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, 7); g.fill();
  g.fillStyle = '#1f2328';
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r1 = i % 5 ? 112 : 100; g.save(); g.translate(W / 2, H / 2); g.rotate(a); g.fillRect(-(i % 5 ? 1 : 3), -122, i % 5 ? 2 : 6, 122 - r1 + 8); g.restore(); }
  g.save(); g.translate(W / 2, H / 2); g.lineCap = 'round';
  g.strokeStyle = '#1f2328'; g.lineWidth = 8; g.rotate(-1.1); g.beginPath(); g.moveTo(0, 10); g.lineTo(0, -62); g.stroke();
  g.lineWidth = 5; g.rotate(2.4); g.beginPath(); g.moveTo(0, 14); g.lineTo(0, -95); g.stroke();
  g.strokeStyle = '#c0392b'; g.lineWidth = 2; g.rotate(1.3); g.beginPath(); g.moveTo(0, 20); g.lineTo(0, -100); g.stroke();
  g.restore();
}, { repeat: false });

/* Laptop / TV screen content. */
export const screenTex = (a = '#1c3d6e', b = '#5aa2d8') => canvasTex(256, 160, (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(0, H - 12, W, 12);
  g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 4; i++) g.fillRect(16 + i * 58, 24, 44, 34);
}, { repeat: false });

/* Sky + town panorama wrapped around the unit (seen through the windows). */
export const panoTex = (style = 'town', s = 5) => canvasTex(2048, 1024, (g, W, H) => {
  reseed(s); const hz = H * .57;
  let gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#4f8fd0'); gr.addColorStop(.6, '#9cc8ec'); gr.addColorStop(1, '#e3f0f8');
  g.fillStyle = gr; g.fillRect(0, 0, W, hz);
  g.filter = 'blur(6px)';
  for (let i = 0; i < 26; i++) { const x = rr(0, W), y = rr(hz * .25, hz * .8), w = rr(60, 200); wrap(W, 0, ox => { g.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + ox + rr(-w, w) * .6, y + rr(-10, 8), w * rr(.3, .6), w * rr(.12, .22), 0, 0, 7); g.fill(); } }); }
  g.filter = 'none';
  // far mountains (Mt. Labo range)
  for (const [c, amp, base] of [['#8fa8bd', 70, hz - 18], ['#6f8ea0', 45, hz - 4]]) {
    g.fillStyle = c; g.beginPath(); g.moveTo(0, hz + 40);
    const ph = rr(0, 6); for (let x = 0; x <= W; x += 16) g.lineTo(x, base - Math.abs(Math.sin(x / W * Math.PI * 3 + ph)) * amp - Math.sin(x / W * Math.PI * 14 + ph) * amp * .15);
    g.lineTo(W, hz + 40); g.fill();
  }
  // ground below horizon
  gr = g.createLinearGradient(0, hz, 0, H); gr.addColorStop(0, '#5f7f4c'); gr.addColorStop(1, '#3d5631'); g.fillStyle = gr; g.fillRect(0, hz, W, H - hz);
  // tree line
  for (let i = 0; i < 240; i++) { const x = rr(0, W), y = hz + rr(-6, 10), r = rr(10, 26); wrap(W, 0, ox => { g.fillStyle = mix('#2f5a2c', '#5f8f45', rnd()); g.beginPath(); g.arc(x + ox, y, r, 0, 7); g.fill(); }); }
  // rooftops (corrugated GI sheets in typical colours)
  if (style === 'town') for (let i = 0; i < 190; i++) {
    /* rooftops get bigger the closer they are (further below the horizon) */
    const d = Math.pow(rnd(), 1.6), x = rr(0, W), y = hz + 6 + d * H * .26, sc = .35 + d * 1.1, w = rr(50, 110) * sc, h = rr(20, 40) * sc, c = mix(pick(['#b0463a', '#3f6fa0', '#7a8288', '#5d8a64', '#c46c3c', '#9aa1a6', '#d9d4c8']), '#a9b8c4', (1 - d) * .35);
    wrap(W, 0, ox => {
      g.fillStyle = tone(c, .7); g.fillRect(x + ox, y + h * .45, w, h);
      g.fillStyle = c; g.beginPath(); g.moveTo(x + ox - 6, y + h * .5); g.lineTo(x + ox + w * .5, y); g.lineTo(x + ox + w + 6, y + h * .5); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; for (let k = 0; k < w; k += 6) { g.beginPath(); g.moveTo(x + ox + k, y + h * .5 - (k < w / 2 ? k : w - k) * h / w); g.lineTo(x + ox + k, y + h * .5); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + ox + w * .2, y + h * .65, w * .12, h * .18); g.fillRect(x + ox + w * .6, y + h * .65, w * .12, h * .18);
    });
  }
  // coconut palms
  for (let i = 0; i < 26; i++) {
    const x = rr(0, W), y = hz + rr(-4, 60), tall = rr(90, 190);
    wrap(W, 0, ox => {
      g.strokeStyle = '#6b5a45'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + ox, y); g.quadraticCurveTo(x + ox + rr(-20, 20), y - tall * .5, x + ox + rr(-12, 12), y - tall); g.stroke();
      const tx = x + ox, ty = y - tall; g.strokeStyle = '#2e5e2a'; g.lineWidth = 4;
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, l = rr(30, 50); g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * l * .6, ty - 12, tx + Math.cos(a) * l, ty + Math.abs(Math.sin(a)) * 12 + 14); g.stroke(); }
    });
  }
  // foreground greenery near the bottom
  for (let i = 0; i < 300; i++) { const x = rr(0, W), y = rr(H * .82, H), r = rr(14, 40); wrap(W, 0, ox => { g.fillStyle = mix('#2c4a26', '#55803f', rnd()); g.beginPath(); g.arc(x + ox, y, r, 0, 7); g.fill(); }); }
  noise(g, W, H, 20000, .05, '#ffffff', '#000000', 2);
});
