/* Building kit: materials, primitives, walls with doors/windows, and a furniture library.
   Units are metres, Y is up, the floor is y = 0. Furniture is modelled around its own origin
   (centre of its footprint, on the floor) with its front facing +Z, then placed with kit.at(). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './tex.js';
const { rr, rnd, pick, reseed } = T;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function materials() {
  const std = (name, p, { world = true, tile = 1 } = {}) => { const m = new THREE.MeshStandardMaterial({ name, ...p }); m.userData.world = world; m.userData.tile = tile; return m; };
  const basic = (name, p) => { const m = new THREE.MeshBasicMaterial({ name, ...p }); m.userData.world = false; return m; };
  const fab = (name, c, s, tile = .3, extra = {}) => std(name, { map: T.fabric(c, s), roughness: .92, ...extra }, { tile });
  const M = {
    wall: std('wall-paint', { map: T.paint('#f2eee7'), roughness: .93 }, { tile: 2 }),
    ceiling: std('ceiling', { map: T.paint('#fbfaf7', 52), roughness: .96 }, { tile: 2 }),
    skirt: std('skirting', { color: '#f5f3ee', roughness: .45 }),
    trim: std('trim', { color: '#f7f6f2', roughness: .4 }),
    floorWood: std('floor-wood', { map: T.woodFloor('#b98b5e'), roughness: .48 }, { tile: 1.2 }),
    floorWoodDark: std('floor-wood-dark', { map: T.woodFloor('#8d6443', 12), roughness: .45 }, { tile: 1.2 }),
    floorTile: std('floor-tile', { map: T.tiles('#e7e1d6', 2), roughness: .28 }, { tile: 1.2 }),
    bathFloor: std('bath-floor', { map: T.tiles('#c9ccc8', 4, '#9a9e9b', false, 22), roughness: .4 }, { tile: 1.2 }),
    showerFloor: std('shower-floor', { map: T.mosaic(), roughness: .35 }, { tile: .5 }),
    bathWall: (() => { const m = std('bath-wall', { map: T.wallTiles(), roughness: .16 }, { tile: 1.2 }); m.userData.noSkirt = true; return m; })(),
    splash: std('backsplash', { map: T.wallTiles('#dfe9e6', 32), roughness: .16 }, { tile: .9 }),
    alu: std('aluminium', { color: '#5b524a', metalness: .55, roughness: .38 }),
    glass: std('glass', { color: '#d6e8ee', transparent: true, opacity: .16, roughness: .04, metalness: 0 }, { world: false }),
    frosted: std('frosted-glass', { color: '#eef3f4', transparent: true, opacity: .55, roughness: .4 }, { world: false }),
    grill: std('window-grill', { color: '#26272a', metalness: .45, roughness: .5 }),
    sill: std('sill', { map: T.granite('#d8d2c6', 82), roughness: .3 }, { tile: .8 }),
    door: std('door-wood', { map: T.woodGrain('#87582f', 74), roughness: .5 }),
    doorWhite: std('door-white', { color: '#f3f1ec', roughness: .42 }),
    oak: std('oak', { map: T.woodGrain('#bb8a5b', 72), roughness: .55 }),
    walnut: std('walnut', { map: T.woodGrain('#6e452a', 73), roughness: .48 }),
    whiteLam: std('white-laminate', { color: '#f2f0eb', roughness: .32 }),
    greyLam: std('grey-laminate', { color: '#9aa3a6', roughness: .4 }),
    sage: std('sage-laminate', { color: '#9fb3a2', roughness: .4 }),
    blackMetal: std('black-metal', { color: '#222326', metalness: .65, roughness: .42 }),
    blackPlastic: std('black-plastic', { color: '#1b1c1e', roughness: .4 }),
    chrome: std('chrome', { color: '#eceef0', metalness: 1, roughness: .1 }),
    steel: std('steel', { color: '#c8cbcd', metalness: 1, roughness: .28 }),
    brass: std('brass', { color: '#c8a15a', metalness: 1, roughness: .3 }),
    ceramic: std('ceramic', { color: '#fbfbf8', roughness: .07 }),
    plastic: std('white-plastic', { color: '#f3f4f2', roughness: .25 }),
    mirror: std('mirror', { color: '#f4f7f8', metalness: 1, roughness: .02 }, { world: false }),
    screen: std('screen-off', { color: '#08090b', roughness: .06, metalness: .3 }, { world: false }),
    screenOn: (() => { const t = T.screenTex(); return std('screen-on', { map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .9, roughness: .2 }, { world: false }); })(),
    counter: std('counter-granite', { map: T.granite('#3b3937'), roughness: .22 }, { tile: .8 }),
    sheet: fab('bed-sheet', '#f3f1ec', 62, .25),
    blanket: fab('blanket', '#5d7f99', 63),
    blanket2: fab('blanket-2', '#b9a07c', 64),
    sofa: fab('sofa', '#8a9198', 65),
    sofa2: fab('sofa-2', '#c3b49c', 66),
    mustard: fab('cushion-mustard', '#d2a13a', 67, .2),
    terracotta: fab('cushion-terracotta', '#c0643e', 68, .2),
    teal: fab('cushion-teal', '#2f7c78', 69, .2),
    navy: fab('cushion-navy', '#2e4766', 70, .2),
    curtain: fab('curtain-linen', '#ece4d4', 75, .35, { side: THREE.DoubleSide, roughness: .95 }),
    curtain2: fab('curtain-sage', '#a9bba8', 76, .35, { side: THREE.DoubleSide, roughness: .95 }),
    towel: fab('towel', '#e7eef1', 77, .15),
    mat: fab('door-mat', '#6f5b45', 78, .12),
    rug: std('rug', { map: T.rugTex(), roughness: .98 }, { world: false }),
    rug2: std('rug-2', { map: T.rugTex('#d9d2c4', '#3e5a6b', '#c98a3a', 92), roughness: .98 }, { world: false }),
    art1: std('print-1', { map: T.artTex(['#efe7da', '#c0643e', '#2f7c78', '#d2a13a', '#2e4766'], 101), roughness: .7 }, { world: false }),
    art2: std('print-2', { map: T.artTex(['#e9eef0', '#5d7f99', '#d9b88f', '#1f2328'], 102), roughness: .7 }, { world: false }),
    beach: std('print-beach', { map: T.beachTex(), roughness: .6 }, { world: false }),
    clock: std('clock-face', { map: T.clockTex(), roughness: .3 }, { world: false }),
    leaf: std('leaf-cut', { map: T.leafTex(), alphaTest: .5, side: THREE.DoubleSide, roughness: .55 }, { world: false }),
    green: std('plant-green', { color: '#3e7a3c', roughness: .55 }),
    green2: std('plant-green-2', { color: '#5b8f3e', roughness: .55 }),
    soil: std('soil', { color: '#3a2a1e', roughness: 1 }),
    terracottaPot: std('terracotta', { color: '#b8653f', roughness: .8 }),
    lampShade: std('lamp-shade', { color: '#f4e8d2', emissive: '#ffcf8f', emissiveIntensity: .55, roughness: .9, side: THREE.DoubleSide }, { world: false }),
    bulb: std('bulb', { color: '#ffffff', emissive: '#fff1d6', emissiveIntensity: 3 }, { world: false }),
    panel: std('light-diffuser', { color: '#ffffff', emissive: '#fff4e4', emissiveIntensity: 2.2 }, { world: false }),
    ledGreen: std('led', { color: '#2bd46a', emissive: '#2bd46a', emissiveIntensity: 2 }, { world: false }),
    rattan: std('rattan', { map: T.fabric('#b88a50', 79, 3), roughness: .8 }, { tile: .15 }),
    blue: std('blue-plastic', { color: '#2e6fb5', roughness: .35 }),
    red: std('red-plastic', { color: '#c94a3f', roughness: .35 }),
    rubber: std('rubber', { color: '#2a2b2e', roughness: .9 }),
    books: ['#2e4766', '#c0643e', '#2f7c78', '#d2a13a', '#7d3c52', '#e9e4da', '#3f3f46', '#5b8f3e', '#a7b8c4'].map((c, i) => std('book-' + i, { color: c, roughness: .6 })),
    blob: basic('contact-shadow', { map: T.blobTex(), transparent: true, depthWrite: false }),
    ao: basic('ambient-occlusion', { map: T.aoTex(), transparent: true, depthWrite: false }),
    outside: basic('outside-view', { map: T.panoTex('town'), side: THREE.DoubleSide }),
  };
  return M;
}

export class Kit {
  constructor(M, H = 2.7) { this.M = M; this.H = H; this.parts = new Map(); this.m = new THREE.Matrix4(); this.st = []; this.layer = 'main'; this.walk = []; this.blocks = []; this.lights = []; this.spots = []; }
  at(x, y, z, ry, fn) { this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z)); fn(); this.m.copy(this.st.pop()); }
  in(layer, fn) { const o = this.layer; this.layer = layer; fn(); this.layer = o; }
  geo(mat, g) {
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(this.m);
    const key = this.layer + '|' + mat.uuid; if (!this.parts.has(key)) this.parts.set(key, { mat, layer: this.layer, list: [] });
    this.parts.get(key).list.push(g);
  }
  /* axis-aligned box from two corners */
  box(mat, x0, y0, z0, x1, y1, z1) { const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); this.geo(mat, g); }
  /* rounded box by centre and size */
  rbox(mat, cx, cy, cz, w, h, d, r = .02, o = {}) {
    r = Math.max(.001, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
    const g = new RoundedBoxGeometry(w, h, d, o.seg || 2, r);
    if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry);
    g.translate(cx, cy, cz); this.geo(mat, g);
  }
  /* vertical cylinder standing on y0 (or along x / z, centred on y0) */
  cyl(mat, cx, y0, cz, rt, rb, h, o = {}) {
    const g = new THREE.CylinderGeometry(rt, rb, h, o.seg || 24, 1, !!o.open); g.translate(0, h / 2, 0);
    if (o.axis === 'x') g.rotateZ(-Math.PI / 2); if (o.axis === 'z') g.rotateX(Math.PI / 2);
    if (o.sx || o.sz) g.scale(o.sx || 1, 1, o.sz || 1);
    g.translate(cx, y0, cz); this.geo(mat, g);
  }
  /* cylinder between two points */
  rod(mat, a, b, r, seg = 10) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), len = d.length(); if (len < 1e-4) return;
    const g = new THREE.CylinderGeometry(r, r, len, seg); g.translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z); this.geo(mat, g);
  }
  sphere(mat, cx, cy, cz, r, sx = 1, sy = 1, sz = 1, o = {}) {
    const g = new THREE.SphereGeometry(r, o.seg || 20, o.seg ? o.seg * .7 | 0 : 14, 0, Math.PI * 2, 0, o.half ? Math.PI / 2 : Math.PI);
    g.scale(sx, sy, sz); if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); g.translate(cx, cy, cz); this.geo(mat, g);
  }
  torus(mat, cx, cy, cz, R, r, o = {}) {
    const g = new THREE.TorusGeometry(R, r, o.rs || 8, o.ts || 28, o.arc || Math.PI * 2);
    if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz); g.translate(cx, cy, cz); this.geo(mat, g);
  }
  lathe(mat, pts, cx, y0, cz, seg = 32) { const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg); g.translate(cx, y0, cz); this.geo(mat, g); }
  /* flat decal on the floor (contact shadows, AO) */
  decal(mat, cx, cz, w, d, y = .004, ry = 0) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); if (ry) g.rotateY(ry); g.translate(cx, y, cz); this.in('ao', () => this.geo(mat, g)); }
  blob(w, d, cx = 0, cz = 0, y = .004) { this.decal(this.M.blob, cx, cz, w * 1.22 + .12, d * 1.22 + .12, y); }
  /* local rectangle -> world AABB */
  rectW(x0, z0, x1, z1) {
    const p = [V(x0, 0, z0), V(x1, 0, z0), V(x0, 0, z1), V(x1, 0, z1)].map(v => v.applyMatrix4(this.m));
    const xs = p.map(v => v.x), zs = p.map(v => v.z); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)].map(v => +v.toFixed(3));
  }
  solid(x0, z0, x1, z1) { this.blocks.push(this.rectW(x0, z0, x1, z1)); }
  walkable(x0, z0, x1, z1) { this.walk.push(this.rectW(x0, z0, x1, z1)); }
  light(x, y, z, k = 1) { const p = V(x, y, z).applyMatrix4(this.m); this.lights.push([+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), k]); }
  spot(name, x, z, yawDeg) { this.spots.push({ name, x, z, yaw: yawDeg }); }

  /* ---------- architecture ---------- */
  /* a room: floor, ceiling, ceiling light, walkable area (inset from the walls) */
  room(x0, z0, x1, z1, { floor = this.M.floorWood, light = true, lamp = 'flush', inset = .27, ceilingMat = this.M.ceiling, walk = true, floorY = 0, ceiling = true } = {}) {
    this.box(floor, x0 - .06, -.03 + floorY, z0 - .06, x1 + .06, floorY, z1 + .06);
    if (ceiling) this.in('ceil', () => this.box(ceilingMat, x0 - .06, this.H, z0 - .06, x1 + .06, this.H + .04, z1 + .06));
    if (walk) this.walkable(x0 + inset, z0 + inset, x1 - inset, z1 - inset);
    if (light) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (lamp === 'flush') this.ceilingLight(cx, cz); this.light(cx, this.H - .25, cz, light === true ? 1 : light); }
  }
  ceilingLight(x, z) { const H = this.H, M = this.M; this.in('ceil', () => { this.cyl(M.plastic, x, H - .06, z, .19, .2, .06, { seg: 40 }); this.cyl(M.panel, x, H - .066, z, .17, .17, .008, { seg: 40 }); }); }
  /* wall along +x at z (hwall) or along +z at x (vwall). out = which side is outdoors (+1/-1, world axis). */
  /* opening positions (a, b) are given in world coordinates along the wall */
  hwall(x0, x1, z, o = {}) { this.at(x0, 0, z, 0, () => this._wall(x1 - x0, { ...o, ops: (o.ops || []).map(p => ({ ...p, a: p.a - x0, b: p.b - x0 })) })); }
  vwall(z0, z1, x, o = {}) { this.at(x, 0, z0, -Math.PI / 2, () => this._wall(z1 - z0, { ...o, out: o.out ? -o.out : 0, inside: o.inside ? -o.inside : 0, ops: (o.ops || []).map(p => ({ ...p, a: p.a - z0, b: p.b - z0, swing: p.swing ? -p.swing : 0 })) })); }
  _wall(L, { t = .12, ops = [], out = 0, inside = 0, mat = this.M.wall, matB, skirt = true, h = this.H }) {
    const M = this.M; ops = [...ops].sort((p, q) => p.a - q.a);
    const matFor = s => (s > 0 ? (matB || mat) : mat);
    /* two half-thickness slabs so each face can have its own finish */
    const slab = (x0, y0, x1, y1) => { this.box(matFor(-1), x0, y0, -t / 2, x1, y1, 0); this.box(matFor(1), x0, y0, 0, x1, y1, t / 2); };
    let x = 0;
    for (const p of ops) { if (p.a > x) slab(x, 0, p.a, h); const sill = p.type === 'win' ? (p.sill ?? .9) : 0, head = p.head ?? (p.type === 'win' ? 2.1 : 2.12); if (sill > 0) slab(p.a, 0, p.b, sill); if (head < h) slab(p.a, head, p.b, h); x = p.b; this._fill(p, t, sill, head, out, inside); }
    if (x < L) slab(x, 0, L, h);
    /* skirting boards and floor AO along the floor-level runs */
    const runs = []; let s = 0;
    for (const p of ops) if (p.type !== 'win') { if (p.a > s) runs.push([s, p.a]); s = p.b; }
    if (s < L) runs.push([s, L]);
    for (const side of [-1, 1]) {
      if (side === out) continue;
      for (const [a, b] of runs) {
        if (b - a < .02) continue;
        if (skirt && !matFor(side).userData.noSkirt) this.box(M.skirt, a, 0, side * t / 2, b, .085, side * (t / 2 + .012));
        const g = new THREE.PlaneGeometry(b - a, .32); g.rotateX(-Math.PI / 2); if (side < 0) g.rotateY(Math.PI); g.translate((a + b) / 2, .0035, side * (t / 2 + .16)); this.in('ao', () => this.geo(M.ao, g));
      }
    }
  }
  _fill(p, t, sill, head, out, inside) {
    const M = this.M, { a, b } = p, inSide = inside || (out ? -out : 1), mid = (a + b) / 2;
    if (p.type === 'win') {
      const d = .035, f = .045;
      this.box(M.alu, a, sill, -d, a + f, head, d); this.box(M.alu, b - f, sill, -d, b, head, d);
      this.box(M.alu, a, head - f, -d, b, head, d); this.box(M.alu, a, sill, -d, b, sill + f, d);
      if (p.fixed) this.box(M.glass, a + f, sill + f, -.004, b - f, head - f, .004);
      else {
        /* two sliding sashes */
        this.box(M.alu, mid - .03, sill, -.03, mid + .01, head, -.006); this.box(M.alu, mid - .01, sill, .006, mid + .03, head, .03);
        this.box(p.frost ? M.frosted : M.glass, a + f, sill + f, -.02, mid + .005, head - f, -.014);
        this.box(p.frost ? M.frosted : M.glass, mid - .005, sill + f, .014, b - f, head - f, .02);
      }
      /* stone sill on the inside */
      this.box(M.sill, a - .05, sill - .025, inSide * t / 2 - inSide * .01, b + .05, sill, inSide * (t / 2 + .05));
      /* steel window grill outside (very common in Daet houses) */
      if (out && p.grill !== false) {
        const z = out * (t / 2 + .035), n = Math.max(3, Math.round((b - a) / .12));
        for (let i = 1; i < n; i++) { const xx = a + (b - a) * i / n; this.box(M.grill, xx - .006, sill + .02, z - .006, xx + .006, head - .02, z + .006); }
        for (const yy of [sill + .03, (sill + head) / 2, head - .03]) this.box(M.grill, a + .02, yy - .007, z - .007, b - .02, yy + .007, z + .007);
        for (const s of [-1, 1]) this.box(M.grill, s < 0 ? a + .01 : b - .03, sill, z - .01, s < 0 ? a + .03 : b - .01, head, z + .01);
      }
      if (p.curtain !== false) this.curtains(a, b, sill, head, inSide * (t / 2 + .09), p.curtainMat || M.curtain, p.long);
      return;
    }
    /* doors, sliding doors and open passages: trim around the opening */
    const tr = M.trim, w = .065, e = .014;
    this.box(tr, a, 0, -t / 2, a + .012, head, t / 2); this.box(tr, b - .012, 0, -t / 2, b, head, t / 2); this.box(tr, a, head - .012, -t / 2, b, head, t / 2);
    for (const s of [-1, 1]) {
      if (s === out) continue;
      const z0 = s * t / 2, z1 = s * (t / 2 + e);
      this.box(tr, a - w, 0, z0, a, head + w, z1); this.box(tr, b, 0, z0, b + w, head + w, z1); this.box(tr, a - w, head, z0, b + w, head + w, z1);
    }
    if (p.type === 'slide') {
      const f = .04;
      this.box(M.alu, a, 0, -.04, b, .03, .04); this.box(M.alu, a, head - .04, -.04, b, head, .04);
      /* fixed pane on the b half, sliding pane parked over it (open half: a..mid) */
      const pane = (x0, x1, z) => { this.box(M.alu, x0, .03, z - .015, x0 + f, head - .04, z + .015); this.box(M.alu, x1 - f, .03, z - .015, x1, head - .04, z + .015); this.box(M.alu, x0, .03, z - .015, x1, .1, z + .015); this.box(M.alu, x0, head - .1, z - .015, x1, head - .04, z + .015); this.box(M.glass, x0 + f, .1, z - .004, x1 - f, head - .1, z + .004); this.box(M.chrome, x0 + .03, .95, z + (z > 0 ? .015 : -.03), x0 + .05, 1.2, z + (z > 0 ? .03 : -.015)); };
      pane(mid - .02, b, .02); pane(mid + (b - mid) * .15, b - .02 + (b - mid) * .0, -.02);
      this.walkable(a + .16, -.7, mid - .16, .7);
      if (p.curtain !== false) this.curtains(a, b, 0, head, inSide * (t / 2 + .09), p.curtainMat || M.curtain, true);
      return;
    }
    if (p.type === 'door') {
      const lw = b - a - .03, lh = head - .02, sw = p.swing || inSide, ang = (p.open ?? 0) * Math.PI / 180;
      const hx = p.hinge === 'b' ? b - .015 : a + .015, ry = p.hinge === 'b' ? Math.PI + sw * ang : -sw * ang;
      this.at(hx, 0, 0, ry, () => this.doorLeaf(lw, lh, p.mat || M.door, p.glassPane));
      if (p.walk !== false && ang > .3) this.walkable(a + .2, -.62, b - .2, .62);
    }
    if (p.type === 'open') this.walkable(a + .2, -.62, b - .2, .62);
  }
  doorLeaf(w, h, mat, glassPane) {
    const M = this.M, t = .04;
    this.rbox(mat, w / 2, h / 2 + .01, 0, w, h, t, .004, { seg: 2 });
    for (const s of [-1, 1]) {
      /* raised panels */
      this.rbox(mat, w / 2, h * .73, s * t / 2, w - .2, h * .38, .012, .004, { seg: 2 });
      this.rbox(mat, w / 2, h * .28, s * t / 2, w - .2, h * .38, .012, .004, { seg: 2 });
      /* lever handle */
      const z = s * (t / 2 + .006);
      this.cyl(M.chrome, w - .075, 1.0, z, .026, .026, .012, { axis: 'z', seg: 20 });
      this.at(0, 0, 0, 0, () => { this.rod(M.chrome, [w - .075, 1.0, s * (t / 2 + .01)], [w - .075, 1.0, s * (t / 2 + .055)], .009); this.rod(M.chrome, [w - .075, 1.0, s * (t / 2 + .055)], [w - .2, 1.0, s * (t / 2 + .055)], .009); });
      this.cyl(M.chrome, w - .075, .9, z, .011, .011, .01, { axis: 'z', seg: 12 });
    }
    for (const y of [.25, 1.05, h - .25]) this.cyl(M.chrome, .0, y - .05, 0, .008, .008, .1, { seg: 8 });
    this.solid(0, -.03, w, .03);
  }
  curtains(a, b, sill, head, z, mat, long) {
    const M = this.M, top = head + .14, bot = long ? .03 : Math.max(.03, sill - .14), ph = top - bot - .03;
    this.cyl(M.blackMetal, a - .22, top + .01, z, .012, .012, b - a + .44, { axis: 'x', seg: 12 });
    for (const xx of [a - .22, b + .22]) this.sphere(M.blackMetal, xx, top + .01, z, .022);
    for (const s of [0, 1]) {
      const pw = (b - a) * .3 + .24, cx = s ? b + .22 - pw / 2 : a - .22 + pw / 2;
      const g = new THREE.PlaneGeometry(pw, ph, 40, 2), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, Math.sin((x / pw) * Math.PI * 9) * .035 * (1 + .25 * (y / ph))); }
      g.computeVertexNormals(); g.translate(cx, bot + ph / 2, z); this.geo(mat, g);
      for (let k = 0; k < 6; k++) this.torus(M.blackMetal, cx - pw / 2 + (k + .5) * pw / 6, top + .01, z, .02, .004, { ry: Math.PI / 2, ts: 12, rs: 4 });
    }
  }

  /* ---------- merge into a scene ---------- */
  finish(meta) {
    const scene = new THREE.Scene(), tri = { n: 0 };
    for (const { mat, layer, list } of this.parts.values()) {
      if (mat.userData.world !== false) for (const g of list) worldUV(g, mat.userData.tile || 1);
      const geo = mergeVertices(mergeGeometries(list, false), 1e-4); geo.computeBoundingBox();
      const mesh = new THREE.Mesh(geo, mat); mesh.name = layer + '_' + mat.name; scene.add(mesh); tri.n += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    }
    scene.userData = { upa: { v: 2, H: this.H, eye: 1.6, walk: this.walk, blocks: this.blocks, lights: this.lights, spots: this.spots, ...meta } };
    scene.userData.triangles = Math.round(tri.n);
    return scene;
  }
}

/* box-projected UVs in metres, chosen per triangle from its face normal */
function worldUV(g, tile) {
  const P = g.attributes.position, U = g.attributes.uv, a = V(), b = V(), c = V(), n = V();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
    n.subVectors(c, b).cross(V().subVectors(a, b)); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) {
      const x = P.getX(i + k), y = P.getY(i + k), z = P.getZ(i + k);
      if (ay >= ax && ay >= az) U.setXY(i + k, x / tile, z / tile); else if (ax >= az) U.setXY(i + k, z / tile, y / tile); else U.setXY(i + k, x / tile, y / tile);
    }
  }
}

/* =================== furniture library =================== */
export const F = {
  bed(k, { w = 1.0, l = 2.0, frame, blanket, pillows = 1, accent } = {}) {
    const M = k.M; frame ||= M.oak; blanket ||= M.blanket;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(frame, x * (w / 2 - .06), 0, z * (l / 2 - .06), .025, .02, .12, { seg: 12 });
    k.rbox(frame, 0, .21, 0, w, .18, l, .015);
    /* headboard with upholstered panel */
    k.rbox(frame, 0, .55, -l / 2 - .03, w + .04, 1.1, .05, .012);
    k.rbox(M.sofa2, 0, .78, -l / 2 + .01, w - .08, .42, .04, .015);
    k.rbox(M.sheet, 0, .41, 0, w - .03, .22, l - .03, .055);
    /* blanket draped over the lower part, with the sheet folded back at the top */
    const bz0 = -l / 2 + .62, bz1 = l / 2 + .015, bl = bz1 - bz0;
    k.rbox(blanket, 0, .425, (bz0 + bz1) / 2, w + .03, .225, bl, .04);
    k.rbox(M.sheet, 0, .535, bz0 + .1, w + .035, .02, .2, .009);
    if (accent) k.rbox(accent, 0, .545, l / 2 - .32, w + .05, .02, .38, .009);
    const pw = (w - .1) / pillows;
    for (let i = 0; i < pillows; i++) k.rbox(M.sheet, -w / 2 + .05 + pw * (i + .5), .6, -l / 2 + .28, pw - .06, .13, .36, .06, { rx: -.35 });
    k.solid(-w / 2 - .02, -l / 2 - .06, w / 2 + .02, l / 2); k.blob(w, l);
  },
  nightstand(k, { mat, lamp = true, book = true } = {}) {
    const M = k.M; mat ||= M.oak;
    k.rbox(mat, 0, .3, 0, .44, .48, .38, .01);
    for (const y of [.2, .41]) { k.rbox(M.whiteLam, 0, y, .19, .4, .18, .012, .004); k.cyl(M.brass, 0, y, .196, .012, .012, .02, { axis: 'z', seg: 12 }); }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(mat, x * .18, 0, z * .15, .015, .012, .07, { seg: 10 });
    if (lamp) { k.cyl(M.ceramic, -.08, .54, -.05, .05, .07, .14, { seg: 24 }); k.rod(M.brass, [-.08, .68, -.05], [-.08, .78, -.05], .006); k.cyl(M.lampShade, -.08, .74, -.05, .09, .13, .17, { seg: 32, open: true }); k.sphere(M.bulb, -.08, .79, -.05, .025); }
    if (book) { k.box(M.books[0], .03, .54, .0, .19, .565, .2); k.box(M.books[3], .05, .565, .02, .18, .585, .18); }
    k.solid(-.22, -.19, .22, .19); k.blob(.44, .38);
  },
  wardrobe(k, { w = 1.0, h = 2.0, d = .58, mat, front, doors = 2, mirror = false } = {}) {
    const M = k.M; mat ||= M.whiteLam; front ||= mat;
    k.box(M.blackPlastic, -w / 2 + .03, 0, -d / 2 + .03, w / 2 - .03, .08, d / 2 - .04);
    k.box(mat, -w / 2, .08, -d / 2, w / 2, h, d / 2 - .02);
    k.box(mat, -w / 2 - .01, h - .03, -d / 2, w / 2 + .01, h, d / 2);
    const dw = w / doors;
    for (let i = 0; i < doors; i++) {
      const cx = -w / 2 + dw * (i + .5);
      k.rbox(front, cx, (h + .1) / 2, d / 2 - .01, dw - .006, h - .14, .02, .004, { seg: 2 });
      if (mirror && i === 0) k.box(M.mirror, cx - dw / 2 + .06, .3, d / 2, cx + dw / 2 - .06, h - .25, d / 2 + .003);
      const hx = cx + (i % 2 ? -1 : 1) * (dw / 2 - .05);
      k.rod(M.steel, [hx, h * .45, d / 2 + .04], [hx, h * .45 + .3, d / 2 + .04], .008);
      for (const y of [h * .45 + .03, h * .45 + .27]) k.rod(M.steel, [hx, y, d / 2], [hx, y, d / 2 + .04], .006);
    }
    k.solid(-w / 2, -d / 2, w / 2, d / 2); k.blob(w, d);
  },
  desk(k, { w = 1.1, d = .55, top, leg, laptop = true, lamp = true } = {}) {
    const M = k.M; top ||= M.oak; leg ||= M.blackMetal; const ty = .74;
    k.rbox(top, 0, ty - .015, 0, w, .03, d, .006);
    for (const x of [-1, 1]) { k.box(leg, x * (w / 2 - .05) - .015, 0, -d / 2 + .04, x * (w / 2 - .05) + .015, ty - .03, -d / 2 + .07); k.box(leg, x * (w / 2 - .05) - .015, 0, d / 2 - .07, x * (w / 2 - .05) + .015, ty - .03, d / 2 - .04); k.box(leg, x * (w / 2 - .05) - .015, .02, -d / 2 + .04, x * (w / 2 - .05) + .015, .05, d / 2 - .04); }
    k.box(leg, -w / 2 + .05, ty - .1, -d / 2 + .05, w / 2 - .05, ty - .03, -d / 2 + .07);
    /* small drawer unit */
    k.rbox(M.whiteLam, w / 2 - .22, ty - .1, .0, .34, .12, d - .08, .006);
    k.cyl(M.brass, w / 2 - .22, ty - .1, d / 2 - .035, .01, .01, .02, { axis: 'z', seg: 10 });
    if (laptop) {
      k.rbox(M.greyLam, -.05, ty + .008, .06, .33, .016, .23, .006);
      k.at(-.05, ty + .016, -.05, 0, () => { k.rbox(M.greyLam, 0, .105, 0, .33, .22, .008, .003, { rx: -.28 }); k.rbox(M.screenOn, 0, .107, .0058, .3, .19, .003, .001, { rx: -.28, seg: 1 }); });
      k.rbox(M.blackPlastic, .18, ty + .01, .1, .06, .02, .1, .02);
    }
    if (lamp) { const x = w / 2 - .15; k.cyl(M.blackMetal, x, ty, -.15, .07, .07, .02); k.rod(M.blackMetal, [x, ty + .02, -.15], [x - .05, ty + .36, -.12], .008); k.rod(M.blackMetal, [x - .05, ty + .36, -.12], [x - .2, ty + .4, -.02], .008); k.cyl(M.blackMetal, x - .2, ty + .32, -.02, .03, .07, .09, { seg: 20, open: true }); k.sphere(M.bulb, x - .2, ty + .33, -.02, .02); }
    /* books, mug, pen cup */
    k.box(M.books[1], -w / 2 + .06, ty, -.2, -w / 2 + .3, ty + .03, -.03); k.box(M.books[2], -w / 2 + .08, ty + .03, -.18, -w / 2 + .28, ty + .055, -.05); k.box(M.books[6], -w / 2 + .07, ty + .055, -.19, -w / 2 + .29, ty + .075, -.04);
    k.cyl(M.terracottaPot, w / 2 - .35, ty, .15, .04, .036, .09, { seg: 20 }); k.torus(M.terracottaPot, w / 2 - .31, ty + .045, .15, .025, .006, { ts: 14 });
    k.cyl(M.blackMetal, -w / 2 + .38, ty, -.18, .035, .035, .1, { seg: 16, open: true }); for (const [dx, c] of [[0, 3], [.012, 1], [-.01, 2]]) k.rod(M.books[c], [-w / 2 + .38 + dx, ty + .02, -.18], [-w / 2 + .38 + dx * 2, ty + .17, -.18 + dx], .004, 6);
    k.solid(-w / 2, -d / 2, w / 2, d / 2); k.blob(w, d);
  },
  chair(k, { seat, leg, office = false } = {}) {
    const M = k.M; seat ||= M.sofa; leg ||= M.oak;
    if (office) {
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; k.rod(M.blackPlastic, [0, .06, 0], [Math.sin(a) * .28, .04, Math.cos(a) * .28], .018); k.sphere(M.rubber, Math.sin(a) * .28, .025, Math.cos(a) * .28, .025); }
      k.cyl(M.chrome, 0, .06, 0, .022, .022, .34); k.rbox(seat, 0, .46, 0, .48, .08, .46, .035); k.rbox(M.blackPlastic, 0, .41, 0, .42, .03, .4, .01);
      k.rbox(seat, 0, .8, -.24, .44, .5, .07, .03, { rx: .1 }); k.rod(M.blackPlastic, [0, .45, -.2], [0, .6, -.27], .02);
      for (const x of [-1, 1]) { k.rod(M.blackPlastic, [x * .25, .44, .0], [x * .25, .62, .0], .012); k.rbox(M.blackPlastic, x * .25, .63, .0, .05, .025, .24, .01); }
      k.solid(-.3, -.3, .3, .3); k.blob(.5, .5); return;
    }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(leg, x * .18, 0, z * .18, .018, .014, .44, { seg: 10 });
    k.rbox(leg, 0, .45, 0, .44, .03, .42, .01); k.rbox(seat, 0, .475, .01, .4, .04, .38, .018);
    for (const x of [-1, 1]) k.box(leg, x * .18 - .015, .44, -.2, x * .18 + .015, .86, -.17);
    k.rbox(leg, 0, .74, -.19, .42, .16, .025, .01, { rx: .06 });
    k.solid(-.24, -.24, .24, .24); k.blob(.44, .42);
  },
  sofa(k, { w = 1.8, fab, legs, seats = 2, pillows } = {}) {
    const M = k.M; fab ||= M.sofa; legs ||= M.walnut; const d = .88;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(legs, x * (w / 2 - .08), 0, z * (d / 2 - .08), .02, .014, .12, { seg: 10 });
    k.rbox(fab, 0, .23, 0, w, .22, d, .03);
    k.rbox(fab, 0, .52, -d / 2 + .1, w - .04, .56, .2, .06);
    for (const x of [-1, 1]) k.rbox(fab, x * (w / 2 - .08), .43, .02, .16, .4, d - .04, .06);
    const sw = (w - .32) / seats;
    for (let i = 0; i < seats; i++) { const cx = -w / 2 + .16 + sw * (i + .5); k.rbox(fab, cx, .4, .08, sw - .01, .14, d - .26, .05); k.rbox(fab, cx, .66, -d / 2 + .25, sw - .02, .42, .16, .06, { rx: -.16 }); }
    (pillows || [M.mustard, M.teal]).forEach((m, i) => { const s = i ? 1 : -1; k.rbox(m, s * (w / 2 - .32), .64, -d / 2 + .38, .42, .4, .12, .05, { rx: -.3, ry: s * .3 }); });
    k.solid(-w / 2, -d / 2, w / 2, d / 2); k.blob(w, d);
  },
  armchair(k, { fab } = {}) {
    const M = k.M; fab ||= M.sofa2;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(M.walnut, x * .3, 0, z * .3, .018, .012, .16, { seg: 10 });
    k.rbox(fab, 0, .3, 0, .76, .2, .76, .04); k.rbox(fab, 0, .44, .06, .56, .12, .58, .045); k.rbox(fab, 0, .62, -.3, .72, .5, .16, .06, { rx: -.15 });
    for (const x of [-1, 1]) k.rbox(fab, x * .32, .5, .03, .12, .3, .7, .05);
    k.rbox(M.terracotta, 0, .66, -.18, .38, .36, .1, .045, { rx: -.3 });
    k.solid(-.38, -.38, .38, .38); k.blob(.76, .76);
  },
  coffeeTable(k, { w = 1.0, d = .55 } = {}) {
    const M = k.M;
    k.rbox(M.oak, 0, .4, 0, w, .035, d, .01); k.rbox(M.oak, 0, .12, 0, w - .1, .02, d - .1, .006);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(M.oak, x * (w / 2 - .05) - .02, 0, z * (d / 2 - .05) - .02, x * (w / 2 - .05) + .02, .385, z * (d / 2 - .05) + .02);
    k.box(M.books[4], -.35, .13, -.12, -.05, .16, .1); k.box(M.books[7], -.33, .16, -.1, -.08, .18, .08);
    k.lathe(M.ceramic, [[0, 0], [.07, 0], [.09, .06], [.06, .16], [.045, .2], [.05, .21], [0, .21]], .25, .4175, 0, 28);
    for (let i = 0; i < 5; i++) k.rod(M.green2, [.25, .6, 0], [.25 + rr(-.1, .1), .75 + rr(0, .1), rr(-.08, .08)], .004, 5);
    k.rbox(M.blackPlastic, -.05, .425, .1, .05, .015, .16, .006);
    k.solid(-w / 2, -d / 2, w / 2, d / 2); k.blob(w, d, 0, 0, .014);
  },
  tvSet(k, { w = 1.6, tv = 1.12 } = {}) {
    const M = k.M;
    for (const x of [-1, 1]) k.box(M.blackMetal, x * (w / 2 - .06) - .012, 0, -.15, x * (w / 2 - .06) + .012, .12, .15);
    k.rbox(M.walnut, 0, .32, 0, w, .4, .42, .01);
    for (let x = -w / 2 + .03; x < w / 2 - .02; x += .035) k.box(M.oak, x, .15, .21, x + .022, .49, .225);
    k.rbox(M.blackPlastic, 0, .56, -.05, .3, .02, .2, .006); k.box(M.blackPlastic, -.03, .57, -.07, .03, .64, -.05);
    const th = tv * 9 / 16;
    k.rbox(M.blackPlastic, 0, .64 + th / 2, -.06, tv, th, .035, .006); k.box(M.screen, -tv / 2 + .01, .65, -.042, tv / 2 - .01, .63 + th, -.041);
    k.rbox(M.blackPlastic, 0, .56, .1, .6, .06, .08, .02);
    k.lathe(M.terracottaPot, [[0, 0], [.06, 0], [.08, .1], [.07, .13], [0, .13]], w / 2 - .18, .52, 0); k.sphere(M.green, w / 2 - .18, .74, 0, .12, 1, .8, 1);
    k.solid(-w / 2, -.21, w / 2, .21); k.blob(w, .42);
  },
  diningTable(k, { w = 1.2, d = .75, chairs = 4, seat } = {}) {
    const M = k.M;
    k.rbox(M.oak, 0, .745, 0, w, .035, d, .008);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(M.oak, x * (w / 2 - .06) - .025, 0, z * (d / 2 - .06) - .025, x * (w / 2 - .06) + .025, .73, z * (d / 2 - .06) + .025);
    k.box(M.curtain2, -w / 2 + .1, .763, -.15, w / 2 - .1, .766, .15);
    k.lathe(M.ceramic, [[0, 0], [.06, 0], [.14, .07], [.15, .08], [0, .02]], 0, .763, 0);
    for (const [x, z, c] of [[-.04, .02, M.red], [.05, -.03, M.mustard], [.0, -.06, M.green2], [.06, .05, M.red]]) k.sphere(c, x, .815, z, .035);
    const pos = chairs === 2 ? [[0, d / 2 + .12, Math.PI], [0, -d / 2 - .12, 0]] : [[-w / 4, d / 2 + .12, Math.PI], [w / 4, d / 2 + .12, Math.PI], [-w / 4, -d / 2 - .12, 0], [w / 4, -d / 2 - .12, 0]];
    for (const [x, z, r] of pos) k.at(x, 0, z, r, () => F.chair(k, { seat }));
    k.solid(-w / 2, -d / 2, w / 2, d / 2); k.blob(w, d);
  },
  counter(k, { len, d = .6, sink, stove, hood, uppers = [], items } = {}) {
    const M = k.M, top = .9, cab = M.whiteLam, front = k.cabFront || M.sage;
    k.box(M.blackPlastic, 0, 0, 0, len, .1, d - .07);
    k.box(cab, 0, .1, 0, len, top - .04, d - .03);
    const n = Math.max(1, Math.round(len / .5)), sw = len / n;
    for (let i = 0; i < n; i++) {
      const cx = sw * (i + .5);
      k.rbox(front, cx, .785, d - .02, sw - .006, .14, .02, .004, { seg: 2 }); k.rod(M.steel, [cx - .08, .8, d + .012], [cx + .08, .8, d + .012], .006);
      k.rbox(front, cx, .4, d - .02, sw - .006, .56, .02, .004, { seg: 2 }); k.rod(M.steel, [cx - .08, .62, d + .012], [cx + .08, .62, d + .012], .006);
    }
    const tz0 = 0, tz1 = d + .02;
    if (sink != null) {
      const s0 = sink - .28, s1 = sink + .28;
      k.box(M.counter, 0, top - .04, tz0, s0, top, tz1); k.box(M.counter, s1, top - .04, tz0, len, top, tz1);
      k.box(M.counter, s0, top - .04, tz0, s1, top, .09); k.box(M.counter, s0, top - .04, .5, s1, top, tz1);
      k.box(M.steel, s0, top - .22, .09, s1, top - .21, .5);
      k.box(M.steel, s0, top - .22, .09, s0 + .01, top, .5); k.box(M.steel, s1 - .01, top - .22, .09, s1, top, .5); k.box(M.steel, s0, top - .22, .09, s1, top, .1); k.box(M.steel, s0, top - .22, .49, s1, top, .5);
      k.cyl(M.blackPlastic, sink, top - .212, .3, .035, .035, .004);
      k.rod(M.chrome, [sink, top, .05], [sink, top + .33, .05], .014); k.rod(M.chrome, [sink, top + .33, .05], [sink, top + .33, .22], .012); k.rod(M.chrome, [sink, top + .33, .22], [sink, top + .27, .22], .011);
      k.rod(M.chrome, [sink + .05, top + .05, .05], [sink + .05, top + .1, .12], .007);
    } else k.box(M.counter, 0, top - .04, tz0, len, top, tz1);
    k.box(M.splash, 0, top, 0, len, top + .58, .012);
    if (stove != null) {
      k.rbox(M.blackPlastic, stove, top + .05, .32, .68, .1, .42, .012);
      k.box(M.screen, stove - .32, top + .1, .13, stove + .32, top + .102, .51);
      for (const s of [-1, 1]) {
        const x = stove + s * .17;
        k.cyl(M.blackMetal, x, top + .1, .3, .085, .095, .02, { seg: 28 }); k.cyl(M.brass, x, top + .12, .3, .045, .045, .01, { seg: 20 });
        for (const a of [0, Math.PI / 2]) k.rod(M.blackMetal, [x - Math.cos(a) * .13, top + .135, .3 - Math.sin(a) * .13], [x + Math.cos(a) * .13, top + .135, .3 + Math.sin(a) * .13], .006, 6);
        k.cyl(M.chrome, x, top + .05, .53, .022, .022, .03, { axis: 'z', seg: 16 });
      }
    }
    if (hood != null) { const H = k.H; k.box(M.steel, hood - .36, 1.58, 0, hood + .36, 1.72, .48); k.box(M.steel, hood - .13, 1.72, 0, hood + .13, H, .24); k.box(M.panel, hood - .25, 1.578, .2, hood + .25, 1.58, .4); }
    for (const [a, b] of uppers) {
      k.box(cab, a, 1.48, 0, b, 2.22, .34);
      const m = Math.max(1, Math.round((b - a) / .45)), uw = (b - a) / m;
      for (let i = 0; i < m; i++) { const cx = a + uw * (i + .5); k.rbox(front, cx, 1.85, .345, uw - .006, .72, .02, .004, { seg: 2 }); k.rod(M.steel, [cx - .06, 1.52, .365], [cx + .06, 1.52, .365], .006); }
      k.box(M.panel, a + .05, 1.475, .22, b - .05, 1.48, .3);
    }
    if (items) items(top);
    k.solid(0, 0, len, d);
  },
  fridge(k, { w = .62, d = .66, h = 1.62 } = {}) {
    const M = k.M; const split = h * .7;
    k.rbox(M.steel, 0, h / 2, 0, w, h, d, .03);
    k.rbox(M.steel, 0, (split + h) / 2 + .005, d / 2 + .01, w - .01, h - split - .02, .03, .012); k.rbox(M.steel, 0, split / 2 + .01, d / 2 + .01, w - .01, split - .03, .03, .012);
    k.rod(M.chrome, [w / 2 - .06, split + .06, d / 2 + .055], [w / 2 - .06, split + .32, d / 2 + .055], .01); k.rod(M.chrome, [w / 2 - .06, split - .55, d / 2 + .055], [w / 2 - .06, split - .08, d / 2 + .055], .01);
    for (const [y, z] of [[split + .06, .03], [split + .32, .03], [split - .55, .03], [split - .08, .03]]) k.rod(M.chrome, [w / 2 - .06, y, d / 2 + .025], [w / 2 - .06, y, d / 2 + .055], .007);
    for (const [x, y, c] of [[-.15, h - .2, 1], [-.05, h - .3, 3], [-.18, h - .38, 2]]) k.box(M.books[c], x - .03, y - .03, d / 2 + .025, x + .03, y + .03, d / 2 + .03);
    k.box(M.art2, -.2, split - .42, d / 2 + .025, -.06, split - .24, d / 2 + .028);
    k.solid(-w / 2, -d / 2, w / 2, d / 2 + .05); k.blob(w, d);
  },
  riceCooker(k, x, y, z) { const M = k.M; k.cyl(M.plastic, x, y, z, .13, .12, .19, { seg: 32 }); k.sphere(M.plastic, x, y + .19, z, .125, 1, .45, 1, { half: true, seg: 32 }); k.rod(M.blackPlastic, [x - .08, y + .24, z], [x + .08, y + .24, z], .01); k.rbox(M.blackPlastic, x, y + .1, z + .12, .08, .05, .02, .006); k.sphere(M.ledGreen, x + .02, y + .1, z + .132, .005); },
  kettle(k, x, y, z) { const M = k.M; k.cyl(M.blackPlastic, x, y, z, .085, .085, .02, { seg: 24 }); k.cyl(M.steel, x, y + .02, z, .07, .09, .18, { seg: 28 }); k.sphere(M.steel, x, y + .2, z, .07, 1, .4, 1, { half: true }); k.torus(M.blackPlastic, x - .1, y + .13, z, .06, .012, { arc: Math.PI, rz: -Math.PI / 2 }); k.rod(M.steel, [x + .08, y + .06, z], [x + .15, y + .17, z], .012); },
  dishRack(k, x, y, z) { const M = k.M; k.rbox(M.plastic, x, y + .015, z, .36, .03, .26, .01); for (let i = 0; i < 5; i++) k.cyl(i % 2 ? M.ceramic : M.blue, x - .12 + i * .06, y + .13, z, .1, .1, .008, { axis: 'x', seg: 28 }); for (const s of [-1, 1]) k.rod(M.steel, [x - .17, y + .2, z + s * .12], [x + .17, y + .2, z + s * .12], .004); },
  toilet(k) {
    const M = k.M;
    k.lathe(M.ceramic, [[0, 0], [.13, 0], [.15, .2], [.19, .36], [.2, .39], [.15, .39], [0, .3]], 0, 0, .1, 32);
    k.rbox(M.ceramic, 0, .41, .12, .38, .035, .46, .17, { seg: 4 });
    k.rbox(M.ceramic, 0, .6, -.13, .4, .4, .19, .03); k.rbox(M.ceramic, 0, .81, -.13, .42, .03, .21, .012);
    k.cyl(M.chrome, 0, .825, -.13, .025, .025, .01);
    k.solid(-.21, -.23, .21, .38); k.blob(.36, .5);
  },
  vanity(k, { w = .6 } = {}) {
    const M = k.M;
    k.rbox(M.oak, 0, .45, .0, w, .5, .45, .01); k.rbox(M.whiteLam, 0, .42, .23, w - .02, .44, .02, .004); k.rod(M.steel, [-.08, .6, .25], [.08, .6, .25], .006);
    k.rbox(M.ceramic, 0, .74, .0, w + .02, .12, .48, .03);
    k.box(M.ceramic, -w / 2 + .08, .79, -.12, w / 2 - .08, .802, .18);
    k.cyl(M.chrome, 0, .8, -.18, .018, .018, .2); k.rod(M.chrome, [0, .98, -.18], [0, .98, -.06], .012); k.rod(M.chrome, [.0, 1.0, -.2], [.06, 1.02, -.2], .006);
    k.box(M.mirror, -w / 2 + .03, 1.05, -.235, w / 2 - .03, 1.75, -.228); k.box(M.blackMetal, -w / 2 + .02, 1.04, -.24, w / 2 - .02, 1.76, -.235);
    k.cyl(M.teal, -w / 2 + .1, .8, .12, .03, .03, .14, { seg: 16 }); k.cyl(M.ceramic, -w / 2 + .17, .8, .14, .025, .025, .1, { seg: 16 });
    k.solid(-w / 2, -.24, w / 2, .24); k.blob(w, .45);
  },
  shower(k, { w = .9, d = .9, heater = true, glass = true } = {}) {
    const M = k.M;
    k.box(M.showerFloor, 0, -.02, 0, w, .005, d); k.box(M.steel, w / 2 - .06, .005, d / 2 - .06, w / 2 + .06, .007, d / 2 + .06);
    if (glass) { k.box(M.glass, 0, .01, d, w - .1, 1.95, d + .008); k.box(M.chrome, 0, .0, d - .005, .02, 1.95, d + .013); k.box(M.chrome, 0, 1.94, d - .005, w - .1, 1.96, d + .013); }
    k.rod(M.chrome, [w / 2, .9, .02], [w / 2, 2.0, .02], .011); k.rod(M.chrome, [w / 2, 2.0, .02], [w / 2, 2.05, .2], .01); k.cyl(M.chrome, w / 2, 2.0, .23, .09, .09, .015, { seg: 28 });
    k.cyl(M.chrome, w / 2, 1.1, .03, .035, .035, .03, { axis: 'z', seg: 20 }); k.rod(M.chrome, [w / 2, 1.1, .06], [w / 2 + .07, 1.12, .06], .008);
    if (heater) { k.rbox(M.plastic, w / 2, 1.45, .06, .24, .34, .09, .02); k.sphere(M.ledGreen, w / 2 + .07, 1.55, .108, .006); k.cyl(M.blackPlastic, w / 2, 1.38, .1, .025, .025, .02, { axis: 'z', seg: 16 }); }
    /* pail and tabo */
    k.cyl(M.blue, w - .2, 0, .25, .15, .12, .32, { seg: 28, open: true }); k.cyl(M.blue, w - .2, .0, .25, .12, .12, .01, { seg: 28 }); k.torus(M.blue, w - .2, .32, .25, .15, .008, { rx: Math.PI / 2, ts: 32 });
    k.cyl(M.red, w - .2, .32, .22, .06, .05, .1, { seg: 20, open: true }); k.rod(M.red, [w - .2, .38, .16], [w - .2, .4, .02], .01);
  },
  towelBar(k, { w = .5 } = {}) { const M = k.M; k.rod(M.chrome, [-w / 2, 0, .06], [w / 2, 0, .06], .009); for (const s of [-1, 1]) k.rod(M.chrome, [s * w / 2, 0, 0], [s * w / 2, 0, .06], .008); k.rbox(M.towel, 0, -.2, .065, w * .7, .45, .03, .012); },
  aircon(k, { w = .82 } = {}) { const M = k.M; k.rbox(M.plastic, 0, .14, .11, w, .28, .22, .04); k.box(M.blackPlastic, -w / 2 + .05, .02, .2, w / 2 - .05, .05, .215); k.rbox(M.plastic, 0, .05, .225, w - .12, .03, .03, .01, { rx: .5 }); k.box(M.screen, w / 2 - .14, .18, .221, w / 2 - .06, .2, .222); k.sphere(M.ledGreen, w / 2 - .17, .19, .222, .004); },
  standFan(k) {
    const M = k.M; k.cyl(M.plastic, 0, 0, 0, .16, .19, .04, { seg: 32 }); k.cyl(M.plastic, 0, .04, 0, .02, .02, .95, { seg: 12 });
    k.at(0, 1.05, 0, 0, () => {
      k.sphere(M.plastic, 0, 0, -.06, .08, 1, 1, 1.25); k.cyl(M.plastic, 0, 0, -.18, .03, .03, .08, { axis: 'z', seg: 12 });
      for (const z of [.02, .11]) k.torus(M.plastic, 0, 0, z, .21, .006, { ts: 40 });
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; k.rod(M.plastic, [0, 0, .13], [Math.cos(a) * .21, Math.sin(a) * .21, .11], .002, 4); k.rod(M.plastic, [Math.cos(a) * .21, Math.sin(a) * .21, .02], [Math.cos(a) * .21, Math.sin(a) * .21, .11], .002, 4); }
      k.cyl(M.blue, 0, 0, .13, .035, .035, .01, { axis: 'z' });
      for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; k.sphere(M.frosted, Math.cos(a) * .1, Math.sin(a) * .1, .07, .1, 1, .55, .08, { rz: a }); }
    });
    k.solid(-.2, -.2, .2, .2); k.blob(.36, .36);
  },
  plant(k, { kind = 'monstera', h = .9, pot } = {}) {
    const M = k.M; pot ||= M.terracottaPot; reseed(Math.round(h * 1000));
    k.lathe(pot, [[0, 0], [.12, 0], [.15, .26], [.165, .28], [.16, .3], [.145, .3], [.14, .27], [0, .27]], 0, 0, 0, 32);
    k.cyl(M.soil, 0, .26, 0, .14, .14, .015);
    if (kind === 'snake') {
      for (let i = 0; i < 11; i++) { const a = rr(0, 6.28), r = rr(0, .07), hh = rr(.45, h), g = new THREE.CylinderGeometry(.004, .03, hh, 6); g.scale(1, 1, .25); g.translate(0, hh / 2, 0); g.rotateZ(rr(-.18, .18)); g.rotateY(a); g.translate(Math.cos(a) * r, .27, Math.sin(a) * r); k.geo(i % 2 ? M.green : M.green2, g); }
    } else {
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2 + rr(-.3, .3), tilt = rr(.5, 1.05), len = rr(h * .45, h * .85), r = len * Math.sin(tilt) * .55;
        const tip = [Math.cos(a) * r, .27 + len * Math.cos(tilt * .7), Math.sin(a) * r];
        k.rod(M.green2, [0, .27, 0], tip, .006, 6);
        const g = new THREE.PlaneGeometry(.34, .34); g.translate(0, .15, 0); g.rotateX(-(tilt + .25)); g.rotateY(-a - Math.PI / 2); g.translate(...tip); k.geo(M.leaf, g);
      }
    }
    k.solid(-.17, -.17, .17, .17); k.blob(.3, .3);
  },
  shelf(k, { w = .8, h = 1.1, d = .3 } = {}) {
    const M = k.M; reseed(Math.round(w * 977));
    for (const x of [-1, 1]) k.box(M.oak, x * w / 2 - .01, 0, -d / 2, x * w / 2 + .01, h, d / 2);
    const levels = [.03, h * .36, h * .68, h - .02];
    for (const y of levels) k.box(M.oak, -w / 2, y - .02, -d / 2, w / 2, y, d / 2);
    k.box(M.oak, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + .01);
    for (const y of levels.slice(0, 3)) { let x = -w / 2 + .03; const stop = w / 2 - (rnd() < .5 ? .2 : .03); while (x < stop) { const bw = rr(.02, .045), bh = rr(.16, Math.min(.26, h * .3)), bd = rr(.14, d - .04); k.box(pick(M.books), x, y, -bd / 2, x + bw, y + bh, bd / 2); x += bw + .003; } }
    k.lathe(M.ceramic, [[0, 0], [.05, 0], [.07, .1], [.03, .18], [0, .18]], w / 2 - .1, h * .68, 0);
    k.rbox(M.rattan, -w / 2 + .16, h + .06, 0, .22, .12, .2, .02);
    k.solid(-w / 2, -d / 2, w / 2, d / 2); k.blob(w, d);
  },
  frame(k, { w = .6, h = .75, mat } = {}) { const M = k.M; k.box(M.blackMetal, -w / 2, -h / 2, .004, w / 2, h / 2, .03); k.box(M.whiteLam, -w / 2 + .02, -h / 2 + .02, .03, w / 2 - .02, h / 2 - .02, .036); k.box(mat || M.art1, -w / 2 + .06, -h / 2 + .06, .036, w / 2 - .06, h / 2 - .06, .042); },
  clock(k) { const M = k.M; k.cyl(M.blackMetal, 0, 0, 0, .16, .16, .035, { axis: 'z', seg: 48 }); k.cyl(M.clock, 0, 0, .035, .145, .145, .002, { axis: 'z', seg: 48 }); },
  rug(k, { w = 1.6, d = 1.1, mat } = {}) { k.box(mat || k.M.rug, -w / 2, 0, -d / 2, w / 2, .008, d / 2); },
  doormat(k) { const M = k.M; k.rbox(M.mat, 0, .006, 0, .7, .012, .45, .004); /* tsinelas by the door */ for (const [x, c] of [[-.15, M.blue], [.12, M.red]]) for (const s of [-1, 1]) { k.rbox(c, x + s * .055, .012, .32, .08, .016, .24, .008); k.torus(c, x + s * .055, .02, .27, .03, .006, { rx: Math.PI / 2, arc: Math.PI, ts: 10 }); } },
  switchPlate(k, y = 1.25) { const M = k.M; k.rbox(M.plastic, 0, y, .005, .08, .12, .012, .003); k.box(M.plastic, -.015, y - .03, .01, .015, y + .03, .016); },
  outlet(k, y = .32) { const M = k.M; k.rbox(M.plastic, 0, y, .005, .12, .08, .012, .003); for (const s of [-1, 1]) k.box(M.blackPlastic, s * .03 - .006, y - .012, .011, s * .03 + .006, y + .012, .0115); },
  pendant(k, x, z, y = 1.95) { const M = k.M, H = k.H; k.in('ceil', () => { k.cyl(M.blackMetal, x, H - .02, z, .05, .05, .02); k.rod(M.blackPlastic, [x, y + .2, z], [x, H - .02, z], .003, 4); k.lathe(M.rattan, [[0.02, .2], [.08, .19], [.18, .08], [.22, 0], [.215, -.005]], x, y, z, 32); k.sphere(M.bulb, x, y + .06, z, .04); }); k.light(x, y - .05, z, .7); },
  trashBin(k) { const M = k.M; k.cyl(M.greyLam, 0, 0, 0, .13, .11, .34, { seg: 28 }); k.cyl(M.blackPlastic, 0, .34, 0, .135, .135, .02, { seg: 28 }); k.solid(-.14, -.14, .14, .14); k.blob(.26, .26); },
};

/* Sky and town wrapped around the unit; only seen through the windows. */
export function outside(k, cx, cz) {
  /* the painted horizon (43% up the texture) sits at eye height, 1.6 m */
  const g = new THREE.CylinderGeometry(30, 30, 60, 72, 1, true); g.translate(cx, 1.6 - .43 * 60 + 30, cz); k.in('out', () => k.geo(k.M.outside, g));
}
