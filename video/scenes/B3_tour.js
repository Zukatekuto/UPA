/* 3:12-3:49  Jaden: 3D tour of listing 9, then the AR preview (motion graphic). */
const { segment } = require("./lib");
module.exports = {
  page: "/rent.html#room-9",
  async run(D) {
    const s = segment(D, "tour", "ar");
    // the cut from the previous segment lands on this same listing: make sure its photos are decoded before frame one
    await D.ev(() => Promise.all([...document.images].filter(i => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; }).map(i => i.decode().catch(() => {}))));
    await D.ev(() => document.activeElement && document.activeElement.blur());
    s.feat("tour", 150, "Emerging tech · 3D tour", `A true-to-scale <span class="g">3D tour</span>`, `Turn it, zoom in and check the real size of the place before you travel. Powered by Google's <b>model-viewer</b>.`, ["WebGL", "glTF model", ["Real size", "hot"]]);
    await D.wait(600);
    await D.click("#ovBody .g3d", { ms: 1000, post: 300 });
    await D.ev(() => document.activeElement && document.activeElement.blur());
    await D.wait(1300);
    // turn the model
    await D.move([560, 420], 700);
    await D.drag([820, 408], 1400);
    await D.wait(100);
    await D.drag([690, 428], 1200);
    await s.at("tour", 7600);
    // zoom in
    await D.move([640, 420], 500);
    await D.wheel(-420, 1300, 12);
    await D.wait(900);
    // real size
    const r = await D.rect("#v3size");
    D.set("hl", [{ id: "sz", x: r.x, y: r.y, w: r.w, h: r.h, r: 10, pad: 8, t0: D.t, t1: D.t + 4200 }]);
    D.camOn("#v3size", { s: 1.5, q: [720, 760], ms: 1300 });
    await D.move([r.x + r.w + 30, r.y + r.h / 2 + 6], 900);
    await D.wait(2600);
    D.camTo("rest", 1100);
    await D.wheel(300, 900, 8);
    await D.move([700, 430], 600);
    await D.drag([480, 450], 1500);
    // AR: motion graphic (the browser window steps aside)
    const ar = s.L("ar");
    s.win(0, ar - 600, 700);
    D.show(false, 300);
    s.nofeat();
    s.mg([{ name: "ar", t0: ar, dur: s.E("ar") - ar, data: { dur: s.E("ar") - ar } }]);
    await s.end();
  }
};
