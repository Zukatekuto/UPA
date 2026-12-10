/* The three demo units, drawn to the floor areas in the listings (js/data.js).
   x runs left to right, z from the back wall to the front wall, all in metres. */
import { Kit, F, outside } from './kit.js';
const P = Math.PI, R = P / 2;

/* tile a wall face, leaving holes for doors / windows: holes = [[a, b, lo, hi]] along the wall */
function clad(k, mat, dir, fixed, from, to, side, h, holes = []) {
  const cuts = [from, to, ...holes.flatMap(([a, b]) => [a, b])].filter(v => v >= from && v <= to).sort((p, q) => p - q);
  const t = .014, piece = (a, b, y0, y1) => {
    if (b - a < .005 || y1 - y0 < .005) return;
    if (dir === 'h') k.box(mat, a, y0, fixed, b, y1, fixed + side * t); else k.box(mat, fixed, y0, a, fixed + side * t, y1, b);
  };
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2, hole = holes.find(([p, q]) => m > p && m < q);
    if (!hole) piece(a, b, 0, h); else { piece(a, b, 0, hole[2]); piece(a, b, hole[3], h); }
  }
}

/* ---------------- Pimentel rooftop room: 3.5 m x 4.0 m (14 m2) ---------------- */
export function room(M) {
  const k = new Kit(M, 2.6), W = 3.5, D = 4.0;
  k.room(0, 0, W, D, { floor: M.floorWood });
  k.hwall(-.075, W + .075, 0, { t: .15, out: -1, ops: [{ type: 'win', a: 1.6, b: 2.8 }] });
  k.hwall(-.075, W + .075, D, { t: .15, out: 1, ops: [{ type: 'door', a: 2.45, b: 3.3, hinge: 'b', open: 0, walk: false }] });
  k.vwall(0, D, 0, { t: .15, out: -1, ops: [{ type: 'win', a: 2.4, b: 3.4, curtainMat: M.curtain2 }] });
  k.vwall(0, D, W, { t: .15, out: 1 });
  k.at(.6, 0, 1.16, 0, () => F.bed(k, { w: 1.0, l: 2.0, blanket: M.blanket, accent: M.mustard }));
  k.at(1.38, 0, .3, 0, () => F.nightstand(k, {}));
  k.at(2.2, 0, .35, 0, () => F.desk(k, { w: 1.1 }));
  k.at(2.12, 0, 1.0, P - .2, () => F.chair(k, { office: true, seat: M.navy }));
  k.at(3.13, 0, 1.5, -R, () => F.wardrobe(k, { w: 1.0, mat: M.whiteLam, front: M.oak }));
  k.at(3.27, 0, 2.75, -R, () => F.shelf(k, { w: .8, h: 1.05 }));
  k.at(.45, 0, 2.62, P - .5, () => F.standFan(k));
  k.at(.38, 0, 3.62, 0, () => F.plant(k, { kind: 'monstera', h: .95 }));
  k.at(1.85, 0, 2.55, 0, () => F.rug(k, { w: 1.5, d: 1.0, mat: M.rug }));
  k.at(2.88, 0, 3.55, 0, () => F.doormat(k));
  k.at(2.95, 0, 1.0, 0, () => F.trashBin(k));
  k.at(.6, 1.55, .075, 0, () => F.frame(k, { w: .62, h: .44, mat: M.beach }));
  k.at(.075, 1.45, 1.25, R, () => F.frame(k, { w: .45, h: .6, mat: M.art1 }));
  k.at(3.425, 1.95, 2.75, -R, () => F.clock(k));
  k.at(2.3, 0, D - .075, P, () => F.switchPlate(k));
  k.at(1.4, 0, .075, 0, () => F.outlet(k)); k.at(2.9, 0, .075, 0, () => F.outlet(k));
  outside(k, W / 2, D / 2);
  k.spot('Door', 2.85, 3.45, 12); k.spot('Bed', 1.75, 2.0, 80); k.spot('Study desk', 2.15, 1.75, -8); k.spot('Window', 1.25, 2.9, 95);
  return k.finish({ name: 'Pimentel rooftop room', size: [W, D], sun: [.35, -.55, .76], start: 0 });
}

/* ---------------- Cobangbang studio: 5.2 m x 5.0 m (26 m2) with its own bathroom ---------------- */
export function studio(M) {
  const k = new Kit(M, 2.7), W = 5.2, D = 5.0, bx = 3.45, bz = 1.9;
  k.room(0, 0, W, D, { floor: M.floorWood, walk: false, light: false });
  k.room(bx + .05, .075, W - .075, bz - .05, { floor: M.bathFloor, walk: false, floorY: .006, light: .8, ceiling: false });
  k.walkable(.27, bz + .32, W - .27, D - .27); k.walkable(.27, .27, bx - .32, D - .27); k.walkable(bx + .32, .3, W - .3, bz - .32);
  k.ceilingLight(1.7, 2.6); k.light(1.7, 2.45, 2.6, 1); k.ceilingLight(4.3, 3.5); k.light(4.3, 2.45, 3.5, .9);
  k.hwall(-.075, W + .075, 0, { t: .15, out: -1, ops: [{ type: 'win', a: 2.1, b: 3.2 }, { type: 'win', a: 4.0, b: 4.7, sill: 1.5, head: 2.05, frost: true, curtain: false }] });
  k.hwall(-.075, W + .075, D, { t: .15, out: 1, ops: [{ type: 'win', a: 2.3, b: 3.2 }, { type: 'door', a: 3.55, b: 4.45, hinge: 'a', open: 0, walk: false }] });
  k.vwall(0, D, 0, { t: .15, out: -1, ops: [{ type: 'win', a: 3.2, b: 4.4, curtainMat: M.curtain2 }] });
  k.vwall(0, D, W, { t: .15, out: 1 });
  k.hwall(bx - .05, W, bz, { t: .1, ops: [{ type: 'door', a: 3.8, b: 4.55, hinge: 'a', open: 95, swing: -1, mat: M.doorWhite }] });
  k.vwall(0, bz + .05, bx, { t: .1 });
  /* bathroom tiles */
  clad(k, M.bathWall, 'h', .075, bx + .05, W - .075, 1, 2.1, [[4.0, 4.7, 1.5, 9]]);
  clad(k, M.bathWall, 'h', bz - .05, bx + .05, W - .075, -1, 2.1, [[3.8, 4.55, 0, 9]]);
  clad(k, M.bathWall, 'v', bx + .05, .075, bz - .05, 1, 2.1);
  clad(k, M.bathWall, 'v', W - .075, .075, bz - .05, -1, 2.1);
  k.at(4.25, 0, .075, 0, () => F.shower(k, { w: .875, d: .9 }));
  k.at(3.74, 0, .55, R, () => F.toilet(k));
  k.at(W - .075 - .24, 0, 1.42, -R, () => F.vanity(k, { w: .6 }));
  k.at(3.82, 1.45, .089, 0, () => F.towelBar(k, { w: .4 }));
  /* sleeping and study corner */
  k.at(.78, 0, 1.14, 0, () => F.bed(k, { w: 1.35, l: 2.0, pillows: 2, blanket: M.blanket2, accent: M.teal }));
  k.at(1.72, 0, .3, 0, () => F.nightstand(k, {}));
  k.at(.8, 2.15, .075, 0, () => F.aircon(k));
  k.at(2.62, 0, .35, 0, () => F.desk(k, { w: 1.1, lamp: false }));
  k.at(2.6, 0, 1.02, P + .15, () => F.chair(k, { office: true, seat: M.sofa }));
  k.at(3.4, 1.5, 1.25, -R, () => F.frame(k, { w: .5, h: .62, mat: M.art2 }));
  k.at(.37, 0, 2.68, R, () => F.wardrobe(k, { w: .9, mirror: true, mat: M.whiteLam, front: M.whiteLam }));
  /* living / dining */
  k.at(.5, 0, 3.85, R, () => F.armchair(k, {}));
  k.at(.36, 0, 4.66, 0, () => F.plant(k, { kind: 'monstera', h: .85 }));
  k.at(1.55, 0, 3.2, 0, () => F.rug(k, { w: 1.3, d: 1.2, mat: M.rug2 }));
  k.at(1.55, 0, D - .075 - .21, P, () => F.tvSet(k, { w: 1.4, tv: .98 }));
  k.at(1.55, 1.9, D - .075, P, () => F.clock(k));
  k.at(2.72, 0, 3.4, 0, () => F.diningTable(k, { w: .9, d: .7, chairs: 2, seat: M.mustard }));
  F.pendant(k, 2.72, 3.4, 1.75);
  k.at(3.3, 0, 4.68, 0, () => F.plant(k, { kind: 'snake', h: .8, pot: M.ceramic }));
  /* kitchenette along the right wall */
  k.at(W - .075, 0, 2.1, -R, () => F.counter(k, { len: 1.9, sink: .62, stove: 1.45, hood: 1.45, uppers: [[0, 1.06]], items: top => { F.riceCooker(k, .96, top, .3); F.kettle(k, 1.62, top + .1, .3); } }));
  k.at(4.8, 0, 4.55, -R, () => F.fridge(k, {}));
  k.at(4.0, 0, 4.55, 0, () => F.doormat(k));
  k.at(3.35, 0, D - .075, P, () => F.switchPlate(k));
  outside(k, W / 2, D / 2);
  k.spot('Door', 4.0, 4.25, 25); k.spot('Bed', 2.0, 2.75, 40); k.spot('Kitchen', 3.75, 3.0, -100); k.spot('Bathroom', 4.15, 1.42, -35);
  return k.finish({ name: 'Cobangbang studio', size: [W, D], sun: [.82, -.5, .28], start: 0 });
}

/* ---------------- Vinzons Avenue 2-bedroom apartment: 6.6 m x 8.4 m (55 m2) + balcony ---------------- */
export function apt2br(M) {
  const k = new Kit(M, 2.7), W = 6.6, D = 8.4;
  k.room(0, 0, 3.3, 3.2, { floor: M.floorWood, walk: false, light: false });
  k.room(3.3, 0, W, 3.2, { floor: M.floorWood, walk: false, light: false });
  k.room(.075, 3.25, 2.15, 5.35, { floor: M.bathFloor, walk: false, floorY: .006, light: false });
  k.room(2.2, 3.2, W, 5.4, { floor: M.floorTile, walk: false, light: false });
  k.room(0, 5.4, W, D, { floor: M.floorTile, walk: false, light: false });
  k.ceilingLight(1.65, 1.6); k.light(1.65, 2.45, 1.6, 1); k.ceilingLight(4.95, 1.6); k.light(4.95, 2.45, 1.6, 1);
  k.ceilingLight(1.1, 4.3); k.light(1.1, 2.45, 4.3, .8); k.ceilingLight(3.2, 4.3); k.light(3.2, 2.45, 4.3, .7);
  k.ceilingLight(5.4, 4.3); k.light(5.4, 2.45, 4.3, .9); k.ceilingLight(1.4, 6.9); k.light(1.4, 2.45, 6.9, 1.1);
  /* walkable areas */
  k.walkable(.35, .35, 2.98, 2.88); k.walkable(3.62, .35, 6.25, 2.88);
  k.walkable(2.52, 3.52, 3.88, 5.9); k.walkable(.35, 3.52, 1.88, 5.08); k.walkable(4.52, 3.52, 6.25, 5.08);
  k.walkable(.35, 5.72, 6.25, 8.05); k.walkable(3.95, 8.7, 6.15, 9.3);
  /* exterior walls */
  k.hwall(-.075, W + .075, 0, { t: .15, out: -1, ops: [{ type: 'win', a: 1.0, b: 2.2 }, { type: 'win', a: 4.4, b: 5.6 }] });
  k.hwall(-.075, W + .075, D, { t: .15, out: 1, ops: [{ type: 'win', a: .9, b: 2.3, curtainMat: M.curtain2 }, { type: 'slide', a: 3.9, b: 6.1 }] });
  k.vwall(-.075, D + .075, 0, { t: .15, out: -1, ops: [{ type: 'win', a: 4.0, b: 4.6, sill: 1.55, head: 2.05, frost: true, curtain: false }, { type: 'door', a: 5.95, b: 6.9, hinge: 'a', open: 0, walk: false }] });
  k.vwall(-.075, D + .075, W, { t: .15, out: 1, ops: [{ type: 'win', a: 1.0, b: 2.2 }, { type: 'win', a: 3.7, b: 4.45, sill: 1.1, curtain: false }, { type: 'win', a: 6.4, b: 7.6, curtainMat: M.curtain2 }] });
  /* interior walls */
  k.hwall(0, W, 3.2, { t: .1, ops: [{ type: 'door', a: 2.35, b: 3.15, hinge: 'a', open: 88, swing: -1 }, { type: 'door', a: 3.45, b: 4.2, hinge: 'b', open: 88, swing: -1 }] });
  k.vwall(0, 3.2, 3.3, { t: .1 });
  k.vwall(3.2, 5.4, 2.2, { t: .1, ops: [{ type: 'door', a: 4.35, b: 5.1, hinge: 'b', open: 88, swing: -1, mat: M.doorWhite }] });
  k.vwall(3.2, 5.4, 4.2, { t: .1 });
  k.hwall(0, 2.25, 5.4, { t: .1 });
  k.hwall(4.15, W, 5.4, { t: .1, ops: [{ type: 'open', a: 4.6, b: 5.6 }] });
  /* bathroom */
  clad(k, M.bathWall, 'v', .075, 3.25, 5.35, 1, 2.1, [[4.0, 4.6, 1.55, 9]]);
  clad(k, M.bathWall, 'h', 3.25, .075, 2.15, 1, 2.1);
  clad(k, M.bathWall, 'v', 2.15, 3.25, 5.35, -1, 2.1, [[4.35, 5.1, 0, 9]]);
  clad(k, M.bathWall, 'h', 5.35, .075, 2.15, -1, 2.1);
  k.at(.5, 0, 3.49, 0, () => F.toilet(k));
  k.at(.62, 0, 5.11, P, () => F.vanity(k, { w: .62 }));
  k.at(1.245, 0, 3.264, 0, () => F.shower(k, { w: .9, d: .9 }));
  k.at(.089, 1.45, 4.85, R, () => F.towelBar(k, { w: .42 }));
  /* bedroom 1 */
  k.at(1.5, 0, 1.14, 0, () => F.bed(k, { w: 1.5, l: 2.0, pillows: 2, blanket: M.blanket, accent: M.terracotta }));
  k.at(2.55, 0, .3, 0, () => F.nightstand(k, {}));
  k.at(.37, 0, 1.6, R, () => F.wardrobe(k, { w: 1.2, mat: M.whiteLam, front: M.oak, doors: 3 }));
  k.at(1.6, 2.2, .075, 0, () => F.aircon(k));
  k.at(1.5, 0, 2.6, 0, () => F.rug(k, { w: 1.8, d: .75, mat: M.rug2 }));
  k.at(3.25, 1.5, 1.6, -R, () => F.frame(k, { w: .55, h: .7, mat: M.art1 }));
  k.at(2.95, 0, .4, 0, () => F.plant(k, { kind: 'snake', h: .75, pot: M.ceramic }));
  /* bedroom 2 */
  k.at(5.99, 0, 1.14, 0, () => F.bed(k, { w: 1.0, l: 2.0, blanket: M.blanket2, accent: M.navy }));
  k.at(5.2, 0, .3, 0, () => F.nightstand(k, { book: false }));
  k.at(4.0, 0, .35, 0, () => F.desk(k, { w: 1.0, lamp: true }));
  k.at(4.0, 0, 1.0, P, () => F.chair(k, { seat: M.mustard }));
  k.at(3.64, 0, 1.85, R, () => F.wardrobe(k, { w: .9, mat: M.whiteLam, front: M.whiteLam, mirror: true }));
  k.at(5.15, 0, 2.62, P + .6, () => F.standFan(k));
  /* kitchen */
  k.cabFront = M.sage;
  k.at(4.25, 0, 3.25, 0, () => F.counter(k, { len: 2.275, sink: .7, stove: 1.75, hood: 1.75, uppers: [[0, 1.33]], items: top => { F.dishRack(k, .2, top, .32); F.riceCooker(k, 1.2, top, .32); F.kettle(k, 1.92, top + .1, .3); } }));
  k.at(6.18, 0, 4.95, -R, () => F.fridge(k, {}));
  /* living and dining */
  k.at(1.1, 0, 5.66, 0, () => F.tvSet(k, { w: 1.6, tv: 1.12 }));
  k.at(1.1, 1.78, 5.45, 0, () => F.frame(k, { w: .9, h: .5, mat: M.beach }));
  k.at(1.1, 0, 7.75, P, () => F.sofa(k, { w: 2.0, seats: 3, pillows: [M.mustard, M.terracotta] }));
  k.at(1.1, 0, 6.78, 0, () => F.rug(k, { w: 2.1, d: 1.6, mat: M.rug }));
  k.at(1.1, 0, 6.75, 0, () => F.coffeeTable(k, { w: 1.0, d: .55 }));
  k.at(2.62, 0, 7.05, -R, () => F.armchair(k, {}));
  k.at(.075, 2.2, 7.75, R, () => F.aircon(k));
  k.at(5.1, 0, 6.75, 0, () => F.diningTable(k, { w: 1.4, d: .85, chairs: 4, seat: M.sofa2 }));
  F.pendant(k, 5.1, 6.75, 1.8);
  k.at(6.375, 0, 5.95, -R, () => F.shelf(k, { w: .7, h: 1.15 }));
  k.at(6.15, 1.9, 5.45, 0, () => F.clock(k));
  k.at(6.2, 0, 8.0, 0, () => F.plant(k, { kind: 'monstera', h: 1.0 }));
  k.at(3.4, 0, 8.05, 0, () => F.plant(k, { kind: 'snake', h: .85 }));
  k.at(2.25, 1.5, 3.85, R, () => F.frame(k, { w: .45, h: .6, mat: M.art2 }));
  k.at(4.15, 1.5, 4.4, -R, () => F.frame(k, { w: .45, h: .6, mat: M.art1 }));
  k.at(.45, 0, 6.42, -R, () => F.doormat(k));
  k.at(.075, 0, 5.75, R, () => F.switchPlate(k));
  /* balcony */
  k.box(M.floorTile, 3.7, -.2, D + .075, 6.4, -.0, 9.6);
  k.in('ceil', () => k.box(M.ceiling, 3.6, 2.72, D, 6.5, 2.86, 9.7));
  for (let x = 3.75; x <= 6.36; x += .29) k.rod(M.grill, [x, 0, 9.55], [x, 1.02, 9.55], .012);
  for (let z = D + .2; z < 9.56; z += .29) for (const x of [3.75, 6.35]) k.rod(M.grill, [x, 0, z], [x, 1.02, z], .012);
  k.box(M.blackMetal, 3.72, 1.02, 9.52, 6.38, 1.06, 9.58); for (const x of [3.72, 6.32]) k.box(M.blackMetal, x, 1.02, D + .075, x + .06, 1.06, 9.58);
  k.at(4.1, 0, 9.25, 0, () => F.plant(k, { kind: 'monstera', h: .8 }));
  k.at(6.0, 0, 9.2, 0, () => F.plant(k, { kind: 'snake', h: .7, pot: M.ceramic }));
  k.at(5.1, 0, 9.15, P, () => F.chair(k, { seat: M.teal, leg: M.blackMetal }));
  k.light(5.0, 2.5, 9.0, .5);
  outside(k, W / 2, D / 2 + .6);
  k.spot('Entrance', .6, 6.45, -80); k.spot('Living room', 2.9, 5.95, 136); k.spot('Dining', 3.55, 7.7, -52); k.spot('Kitchen', 5.25, 4.85, 0);
  k.spot('Bedroom 1', 2.05, 2.7, 17); k.spot('Bedroom 2', 4.6, 2.55, -43); k.spot('Bathroom', 1.6, 4.75, 34); k.spot('Balcony', 5.0, 8.95, 180);
  return k.finish({ name: 'Vinzons Avenue 2-bedroom apartment', size: [W, D], sun: [-.35, -.55, -.76], start: 0 });
}
