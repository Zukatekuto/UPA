/* 2:22-3:12  Jaden: map page, listing details & price check, save & share. Signed in as the demo renter. */
const { segment, scrollTo, tag, signedIn } = require("./lib");
module.exports = {
  page: "/map.html",
  storage: signedIn("u-juan"),
  async run(D) {
    const s = segment(D, "map", "save");
    s.feat("map", 150, "Feature 05 · Map", `Every rental in Daet, <span class="g">on one map</span>`, `Grouped by barangay, with the <b>UNC campus</b> marked. Drawn from OpenStreetMap data, so it works <b>offline</b>.`, ["OpenStreetMap", "Pin clusters", ["Works offline", "hot"]]);
    await D.wait(500);
    await D.scroll("#mapCats", 1400);
    await D.move("#wlist .wgh:nth-of-type(1)", 900);
    await D.wait(700);
    await D.move("#wlist .wi:nth-of-type(2)", 600);
    await D.wait(800);
    // the campus marker
    const c = await D.rect("#wmap circle.uncm");
    await D.move([c.x + c.w / 2 + 10, c.y + c.h / 2 + 8], 900);
    D.set("hl", [{ id: "unc", x: c.x - 4, y: c.y - 4, w: c.w + 8, h: c.h + 8, r: 40, pad: 8, t0: D.t, t1: D.t + 3600 }]);
    D.set("co", [{ id: "unc", site: [c.x + c.w + 18, c.y + c.h / 2], html: "<b>UNC campus</b><small>University of Camarines Norte</small>", t0: D.t + 150, t1: D.t + 3600 }]);
    await s.at("map", 9800);
    D.camOn("#wmap", { s: 1.22, q: [560, 640], ms: 1400 });
    await tag(D, "#wmap button", "^\\s*\\+\\s*$", "zin"); await tag(D, "#wmap button", "^\\s*[−-]\\s*$", "zout");
    await D.click("[data-k=zin]", { post: 700 });
    await D.click(null, { post: 1200 });
    await D.click("[data-k=zout]", { post: 600 });
    await s.at("map", 14600);
    await D.click("#wmap .mpin.cl", { post: 1800 });
    D.camTo("rest", 1100);
    // listing details
    await s.at("listing");
    s.feat("listing", s.L("listing") + 150, "Feature 06 · Listing details", `Photos, facts and a <span class="g">price check</span>`, `Gallery, amenities, house rules, nearby places, and how the rent compares with <b>similar places in Daet</b>.`, ["Gallery", "Amenities", ["Price check", "hot"]]);
    await tag(D, "#wlist .wi", "Cobangbang studio", "cob");
    await scrollTo(D, "[data-k=cob]", 800, 160);
    await D.click("[data-k=cob]", { post: 700 });
    await D.click("#wmap .mpop", { post: 600 });
    await D.ev(() => document.activeElement && document.activeElement.blur());
    await D.move("#ovBody button:nth-of-type(2)", 800);
    await D.wait(500);
    await tag(D, "#ovBody h2", "About this place", "about");
    await tag(D, "#ovBody h2", "What this place offers", "amen");
    await tag(D, "#ovBody h2", "nearby", "near");
    await tag(D, "#ovBody h2", "Price check", "price");
    await scrollTo(D, "[data-k=about]", 1100, 330);
    await D.wait(500);
    await scrollTo(D, "[data-k=amen]", 1000, 60);
    await D.wait(700);
    await scrollTo(D, "[data-k=near]", 1100, 60);
    await D.wait(500);
    await s.at("listing", 11200);
    await scrollTo(D, "[data-k=price]", 1300, 70);
    const pr = await D.ev(() => { const h = document.querySelector("[data-k=price]"); const b = h.getBoundingClientRect(); let e = h.nextElementSibling, y2 = b.bottom; for (let i = 0; i < 3 && e && e.tagName !== "H2"; i++, e = e.nextElementSibling) y2 = Math.max(y2, e.getBoundingClientRect().bottom); return { x: b.x, y: b.y, w: 740, h: y2 - b.y }; });
    D.camTo({ x: pr.x, y: pr.y, w: pr.w, h: pr.h, s: 1.35, q: [600, 560] }, 1400);
    D.set("hl", [{ id: "pc", x: pr.x - 6, y: pr.y - 6, w: pr.w + 12, h: pr.h + 12, t0: D.t + 900, t1: s.E("listing") - 300 }]);
    await D.wait(1600);
    await D.move([pr.x + 380, pr.y + pr.h * 0.55], 900);
    await s.at("listing", 18600);
    D.camTo("rest", 1100);
    // save and share
    await s.at("save");
    s.feat("save", s.L("save") + 150, "Feature 07 · Save & share", `Save it, <span class="g">share it</span>`, `The heart saves a place to your list. Every listing has its own link to share or bookmark.`, ["Saved list", "Deep links"]);
    D.set("hl", []);
    await scrollTo(D, "#ovBody", 900, 0);
    await D.click("#ovFav", { post: 900 });
    await D.move("#savedBtn", 800);
    await D.wait(1200);
    await D.click("#ovShare", { post: 400 });
    D.set("co", [{ id: "link", at: [760, 150], ax: 0.5, ay: 0, html: "<b>Link copied</b><small>upa-daet.onrender.com/rent.html#room-9</small>", t0: D.t, t1: s.E("save") - 200, cls: "ok" }]);
    await D.move([700, 20], 900);
    await s.end();
  }
};
