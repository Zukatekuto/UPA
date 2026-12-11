/* 2:32-2:47  Mervin: Write with UPA AI drafts a listing description for an owner. Signed in as the demo landlord. */
const { segment, scrollTo, signedIn } = require("./lib");
module.exports = {
  page: "/rent.html",
  storage: signedIn("u-ella"),
  async run(D) {
    const s = segment(D, "aiwrite", "aiwrite");
    s.feat("aiwrite", 150, "UPA AI · For owners", `It writes <span class="g">the listing</span> too`, `<b>Write with UPA AI</b> drafts the description from the details already filled in.`, ["Owner tool", ["AI writer", "ai"]]);
    await D.wait(300);
    await D.click("#llBtn", { ms: 800, post: 500 });
    await D.click("#pvBody [role=tab][data-pt=add]", { ms: 700, post: 200 });
    // the owner has already typed the details: fill them in quietly
    await D.ev(() => {
      const set = (sel, v) => { const e = document.querySelector(sel); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
      set("#aTitle", "Riverside studio near La Consolacion"); set("#aPrice", "6800");
      set("#aStreet", "Vinzons Avenue, near the river"); set("#aBeds", "0"); set("#aBaths", "1"); set("#aSqm", "24"); set("#aFurn", "Furnished");
      set("#aUni", "La Consolacion College Daet"); set("#aMin", "5"); set("#aHost", "Ella"); set("#aPhone", "0917 555 0199");
      document.querySelectorAll("#aAmen label").forEach(l => { if (/^(Wifi|Aircon|CR inside|Furnished)$/.test(l.textContent.trim())) l.querySelector("input").checked = true; });
    });
    // drop the pin (Barangay VIII), then ask UPA AI for the description
    await scrollTo(D, "#pmap", 800, 150);
    const pin = await D.ev(() => {
      const p = document.querySelector('#pmap .bf[data-b="Barangay VIII"]'), r = p.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
      let best = null;
      for (let dy = -40; dy <= 40; dy += 8) for (let dx = -60; dx <= 60; dx += 8) {
        const x = cx + dx, y = cy + dy, st = document.elementsFromPoint(x, y);
        if (st[0] === p || (st.includes(p) && !st[0].closest(".mpin,.mctl,.tb,text"))) { const d = dx * dx + dy * dy; if (!best || d < best.d) best = { x, y, d }; }
      }
      return best || { x: cx, y: cy };
    });
    await D.click([pin.x, pin.y], { ms: 800, post: 200 });
    await scrollTo(D, "#aiWrite", 800, 200);
    const wb = await D.rect("#aiWrite"), tb = await D.rect("#aDesc");
    D.camTo({ x: tb.x, y: wb.y - 20, w: tb.w, h: tb.y + tb.h - wb.y + 60, s: 1.14, q: [720, 470] }, 1100);
    D.studio.pace.cps = 120;
    await D.click("#aiWrite", { ms: 800, post: 200 });
    const ta = await D.rect("#aDesc");
    D.set("hl", [{ id: "desc", x: ta.x, y: ta.y, w: ta.w, h: ta.h, r: 12, pad: 5, t0: D.t + 1200, t1: s.dur - 400 }]);
    await D.move([ta.x + ta.w * 0.62, ta.y + ta.h + 40], 1400);
    await D.until(s.dur - 2600);
    D.studio.pace.cps = 75;
    // the owner can still edit it
    await D.click([ta.x + ta.w * 0.5, ta.y + ta.h * 0.5], { ms: 700, post: 200 });
    await s.end();
  }
};
