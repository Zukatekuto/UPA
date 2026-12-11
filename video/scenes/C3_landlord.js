/* 6:40-7:24  Mervin: landlord dashboard, add a listing (map pin, 3D scan, 360 photo), manage listings. Signed in as the demo landlord. */
const path = require("path");
const { segment, scrollTo } = require("./lib");
module.exports = {
  page: "/rent.html",
  storage: require("./lib").signedIn("u-ella"),
  async run(D) {
    const s = segment(D, "landlord", "manage");
    s.feat("landlord", 150, "Owners · Dashboard", `Everything an owner needs, <span class="g">in one place</span>`, `Listings, inquiries and viewing requests. Confirm or decline in <b>one click</b>.`, ["Inquiries", ["Viewing requests", "hot"]]);
    await D.wait(500);
    await D.click("#llBtn", { ms: 900, post: 800 });
    await D.move("#pvBody .stat:nth-of-type(3), #pvBody [class*=stat] > *:nth-child(3)", 800).catch(() => {});
    await D.wait(500);
    await D.click("#pvBody [role=tab][data-pt=inbox]", { ms: 800, post: 1100 });
    await D.click("#pvBody [role=tab][data-pt=visits]", { ms: 700, post: 500 });
    const row = await D.ev(() => { const b = document.querySelector("[data-vs='v-seed|confirmed']"); let e = b; while (e && e.getBoundingClientRect().width < 900) e = e.parentElement; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    D.set("hl", [{ id: "req", x: row.x, y: row.y, w: row.w, h: row.h, r: 16, pad: 5, t0: D.t + 200, t1: D.t + 3400 }]);
    await D.wait(900);
    await D.click("[data-vs='v-seed|confirmed']", { ms: 900, post: 1300 });
    // add a listing
    await s.at("addlisting");
    s.feat("addlisting", s.L("addlisting") + 150, "Owners · Add a listing", `Pin it, add a scan, <span class="g">publish</span>`, `Tap the map and the <b>barangay fills in</b>. Attach a <b>3D scan</b> or a <b>360° photo</b>.`, ["Map pin", ["3D scan", "hot"], "360° photo"]);
    await D.click("#pvBody [role=tab][data-pt=add]", { ms: 800, post: 400 });
    // the plain fields further down are filled in quietly; the demo shows the interesting ones
    await D.ev(() => {
      const set = (sel, v) => { const e = document.querySelector(sel); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
      set("#aStreet", "Vinzons Avenue, near the river"); set("#aBeds", "0"); set("#aBaths", "1"); set("#aSqm", "24"); set("#aFurn", "Furnished");
      set("#aUni", "La Consolacion College Daet"); set("#aMin", "5"); set("#aHost", "Ella"); set("#aPhone", "0917 555 0199");
      document.querySelectorAll("#aAmen label").forEach(l => { if (/^(Wifi|Aircon|CR inside|Furnished)$/.test(l.textContent.trim())) l.querySelector("input").checked = true; });
    });
    await D.click("#aTitle", { ms: 700, post: 100 });
    await D.type("Riverside studio near La Consolacion", { cps: 19, after: 200 });
    await D.click("#aPrice", { ms: 600, post: 100 });
    await D.type("6800", { cps: 10, after: 200 });
    await scrollTo(D, "#pmap", 900, 150);
    const pin = await D.ev(() => {
      const p = document.querySelector('#pmap .bf[data-b="Barangay VIII"]'), r = p.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
      let best = null;
      for (let dy = -40; dy <= 40; dy += 8) for (let dx = -60; dx <= 60; dx += 8) {
        const x = cx + dx, y = cy + dy, st = document.elementsFromPoint(x, y);
        if (st[0] === p || (st.includes(p) && !st[0].closest(".mpin,.mctl,.tb,text"))) { const d = dx * dx + dy * dy; if (!best || d < best.d) best = { x, y, d }; }
      }
      return best || { x: cx, y: cy };
    });
    await D.click([pin.x, pin.y], { ms: 900, post: 300 });
    const ar = await D.rect("#aArea");
    D.set("hl", [{ id: "area", x: ar.x, y: ar.y, w: ar.w, h: ar.h, r: 12, pad: 5, t0: D.t, t1: D.t + 1800 }]);
    D.set("co", [{ id: "area", site: [ar.x + ar.w + 16, ar.y + ar.h / 2], html: "<b>Filled in for you</b><small>From the pin on the map</small>", t0: D.t + 100, t1: D.t + 1800 }]);
    await D.wait(1300);
    // the description, already written (UPA AI wrote one earlier in the video)
    await D.ev(() => { const e = document.querySelector("#aDesc"); e.value = "A bright, furnished studio by the river on Vinzons Avenue, a five-minute walk from La Consolacion College Daet. It has its own bathroom, aircon and Wi-Fi, so it suits a student or a young professional. Message Ella to book a viewing."; e.dispatchEvent(new Event("input", { bubbles: true })); });
    await scrollTo(D, "#aScan", 900, 280);
    const sc = await D.rect("#aScan");
    await D.move([sc.x + 60, sc.y + sc.h / 2], 700);
    await D.click(null, { fake: true, post: 200 });
    await D.site.locator("#aScan").setInputFiles(path.join(__dirname, "../assets/models/riverside-studio-scan.glb"));
    await D.wait(300);
    const sr = await D.ev(() => { const p = document.querySelector("#aScanRow .pill").getBoundingClientRect(), bs = [...document.querySelectorAll("#aScanRow button")].map(b => b.getBoundingClientRect().right); return { x: p.x, y: p.y, w: p.width, h: p.height, right: Math.max(p.right, ...bs) }; });
    D.set("hl", [{ id: "scan", x: sr.x, y: sr.y, w: sr.w, h: sr.h, r: 20, pad: 5, t0: D.t, t1: D.t + 1500 }]);
    D.set("co", [{ id: "scan", site: [sr.right + 18, sr.y + sr.h / 2], html: "<b>3D scan attached</b><small>Exported as .glb from a free phone app</small>", t0: D.t + 100, t1: D.t + 1500 }]);
    await D.wait(1300);
    // a 360° photo of the main room
    const pn = await D.rect("#aPano");
    await D.move([pn.x + 60, pn.y + pn.h / 2], 700);
    await D.click(null, { fake: true, post: 200 });
    await D.site.locator("#aPano").setInputFiles(path.join(__dirname, "../assets/riverside-studio-360.jpg"));
    for (let i = 0; i < 40 && !(await D.ev(() => !document.querySelector("#aPanoRow").hidden)); i++) await new Promise(o => setTimeout(o, 100));
    await D.wait(200);
    const pr = await D.ev(() => { const p = document.querySelector("#aPanoRow .pill").getBoundingClientRect(), bs = [...document.querySelectorAll("#aPanoRow button")].map(b => b.getBoundingClientRect().right); return { x: p.x, y: p.y, w: p.width, h: p.height, right: Math.max(p.right, ...bs) }; });
    D.set("hl", [{ id: "pano", x: pr.x, y: pr.y, w: pr.w, h: pr.h, r: 20, pad: 5, t0: D.t, t1: D.t + 1600 }]);
    D.set("co", [{ id: "pano", site: [pr.right + 18, pr.y + pr.h / 2], html: "<b>360° photo attached</b><small>From a phone's Photo Sphere mode</small>", t0: D.t + 100, t1: D.t + 1600 }]);
    await D.wait(1400);
    await D.click("#aSubmit", { ms: 700, post: 500 });
    // manage
    await s.at("manage");
    s.feat("manage", s.L("manage") + 150, "Owners · Manage", `Edit, rent out, <span class="g">or remove</span>`, `Each change asks for a <b>confirmation</b> first.`, ["Mark as rented", ["Confirm first", "hot"]]);
    await D.move("#pvBody [data-edit^='u']", 800);
    await D.wait(400);
    await D.click("#pvBody [data-stat='3']", { ms: 900, post: 1100 });
    await D.click("#cfOk", { ms: 700, post: 900 });
    await D.click("#pvBody [data-del^='u']", { ms: 900, post: 1100 });
    await D.click("#cfOk", { ms: 700, post: 900 });
    await D.move([700, 300], 900);
    await s.end();
  }
};
