/* 4:35-5:31  Jaden: walk-inside 3D tour of listing 9 (joystick, WASD, look around, minimap, room buttons, Dollhouse),
   then the AR preview on a phone (motion graphic). */
const { segment } = require("./lib");
module.exports = {
  page: "/rent.html#room-9",
  async run(D) {
    const s = segment(D, "tour", "ar");
    // the cut from the previous segment lands on this same listing: make sure its photos are decoded before frame one
    await D.ev(() => Promise.all([...document.images].filter(i => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; }).map(i => i.decode().catch(() => {}))));
    await D.ev(() => document.activeElement && document.activeElement.blur());
    s.feat("tour", 150, "Discover · 3D tour", `Walk <span class="g">inside</span> the place`, `Move with the <b>joystick</b> or <b>W A S D</b>, drag to look around. Built with <b>three.js</b>.`, ["WebGL", "Minimap", ["Real size", "hot"]]);
    const keys = (on) => `<span class="keys">${["W", "A", "S", "D"].map(k => `<span class="kc ${k === on ? "on" : ""}">${k}</span>`).join("")}</span>`;
    /* press at a point, move while holding, keep holding, release (a thumb on the joystick) */
    const hold = async (from, to, moveMs, holdMs) => {
      await D.move(from, 700);
      const [sx, sy] = D.toStage([D.cur.x, D.cur.y], D.curCam);
      await D.page.mouse.move(sx, sy); await D.page.mouse.down(); D.cur.down = 1;
      await D.wait(140);
      await D.move(to, moveMs);
      await D.wait(holdMs);
      await D.page.mouse.up(); D.cur.down = 0;
      await D.wait(160);
    };
    await D.wait(500);
    // the 3D badge
    const g = await D.rect("#ovBody .g3d");
    await D.move([g.x + g.w * 0.5, g.y + g.h * 0.5], 1300);
    D.set("hl", [{ id: "g3d", x: g.x, y: g.y, w: g.w, h: g.h, r: 12, pad: 6, t0: D.t, t1: D.t + 1300 }]);
    await D.wait(1100);
    await D.click(null, { post: 200 });
    await D.ev(() => document.activeElement && document.activeElement.blur());
    D.set("hl", []);
    await D.wait(1400);
    // the joystick: walk forward, then bear right
    await s.at("tour", 5000);
    await hold([76, 611], [74, 562], 500, 1500);
    await hold([76, 611], [104, 578], 450, 700);
    // W A S D
    await s.at("tour", 7600);
    await D.ev(() => document.querySelector("canvas.t3c").focus({ preventScroll: true }));
    D.show(false, 250);
    const co = (on, t1) => D.set("co", [{ id: "keys", at: [720, 930], ax: 0.5, ay: 0.5, html: `${keys(on)}<span style="margin-left:6px">Keyboard</span>`, t0: D.t, t1 }]);
    co("W", D.t + 2600);
    await D.page.keyboard.down("w"); await D.wait(900); await D.page.keyboard.up("w");
    co("A", D.t + 1700);
    await D.page.keyboard.down("a"); await D.wait(500); await D.page.keyboard.up("a");
    co("W", D.t + 1200);
    await D.page.keyboard.down("w"); await D.wait(600); await D.page.keyboard.up("w");
    await D.wait(200);
    // drag to look around, the way a person does: a pause, a look one way, then back
    await s.at("tour", 10400);
    await D.move([700, 430], 700);
    await D.wait(200);
    await D.drag([520, 446], 1300, { post: 250 });
    await D.drag([610, 400], 900, { post: 150 });
    await D.move([760, 420], 500);
    await D.drag([880, 436], 1100, { post: 200 });
    // the minimap
    await s.at("tour", 15200);
    const mp = await D.rect("canvas.t3map");
    D.camTo({ x: mp.x - 120, y: mp.y, w: mp.w + 120, h: mp.h, s: 1.45, q: [1020, 380] }, 1200);
    D.set("hl", [{ id: "mm", x: mp.x, y: mp.y, w: mp.w, h: mp.h, r: 14, pad: 6, t0: D.t + 700, t1: D.t + 3800 }]);
    await D.move([mp.x - 40, mp.y + mp.h * 0.7], 1000);
    await D.wait(2900);
    D.camTo("rest", 1100);
    await hold([76, 611], [60, 566], 500, 1200);
    // room buttons
    await s.at("tour2");
    s.feat("tour2", s.L("tour2") + 150, "Discover · 3D tour", `Jump to a room, <span class="g">or see it all</span>`, `Room buttons, a <b>Dollhouse</b> view from above, and the true size of the place.`, ["Room buttons", "Dollhouse", ["True to scale", "hot"]]);
    D.set("hl", []);
    await D.click([267, 705], { ms: 900, post: 1500 });
    await D.click([355, 705], { ms: 700, post: 1300 });
    await D.click([462, 705], { ms: 700, post: 1300 });
    // Dollhouse
    await s.at("tour2", 5900);
    await D.click([191, 116], { ms: 900, post: 1000 });
    await D.move([640, 430], 700);
    await D.drag([820, 412], 1600, { post: 300 });
    await D.wheel(-260, 800, 8);
    await D.wait(300);
    // true to scale
    await s.at("tour2", 10000);
    const r = await D.rect("#v3size");
    D.set("hl", [{ id: "sz", x: r.x, y: r.y, w: r.w, h: r.h, r: 10, pad: 8, t0: D.t, t1: D.t + 3300 }]);
    D.camOn("#v3size", { s: 1.5, q: [560, 760], ms: 1200 });
    await D.move([r.x + r.w + 30, r.y + r.h / 2 + 6], 900);
    await D.wait(2000);
    D.camTo("rest", 1000);
    await D.move([700, 430], 600);
    await D.drag([560, 440], 1200);
    // AR: motion graphic (the browser window steps aside)
    const ar = s.L("ar");
    s.win(0, ar - 600, 700);
    D.show(false, 300);
    s.nofeat();
    s.mg([{ name: "ar", t0: ar, dur: s.E("ar") - ar, data: { dur: s.E("ar") - ar } }]);
    await s.end();
  }
};
