/* 1:18-2:22  Jaden: home page & hero search, home sections, rent page & filters, barangay picker. */
const { segment, pick, revealUpTo } = require("./lib");
module.exports = {
  page: "/index.html",
  async run(D) {
    const s = segment(D, "home", "brgy");
    s.chapter(1, 0);
    s.speaker("jaden", 900);
    s.win(1, 2700, 1000);
    s.feat("home", 3300, "Feature 01 · Home", `A search box that <span class="g">understands Daet</span>`, `Type a <b>barangay, school, street</b> or a full sentence. Matching places appear as you type.`, ["HTML", "CSS animations", ["Live suggestions", "hot"]]);
    // the headline types the kinds of places you can rent
    await D.wait(3500);
    D.camOn(".hero h1", { s: 1.3, q: [720, 470], ms: 1500 });
    await D.wait(4300);
    D.camOn("#hs", { s: 1.42, q: [720, 560], ms: 1300 });
    await D.wait(600);
    await D.move("#hsQ", 900, { ax: 0.25 });
    await D.click(null, { post: 1400 });
    await s.at("home", 12600);
    await D.type("Bagasbas", { cps: 7.5, after: 900 });
    await D.move("#sugg li:nth-child(1)", 800, { ax: 0.3 });
    await D.wait(1300);
    await D.move("#sugg li:nth-child(2)", 500, { ax: 0.3 });
    await D.wait(900);
    await s.at("home", 18300);
    await D.press("Escape", 100);
    D.camTo("rest", 900);
    // home 2: categories, newest listings, areas
    await s.at("home2");
    s.feat("home2", s.L("home2") + 200, "Feature 02 · Browse", `Browse by type, <span class="g">newest</span> and area`, `Property types, the newest listings and every area of Daet with its <b>starting rent</b>.`, ["Categories", "Newest first", "Areas"]);
    await D.scroll("#catGrid", 1300);
    await D.move("#catGrid a:nth-child(2)", 700);
    await D.wait(900);
    await D.scroll("#featGrid", 1200);
    await D.move("#featGrid article:nth-child(2)", 600);
    await D.wait(700);
    await revealUpTo(D, "#areaGrid");
    await D.scroll("#areaGrid", 1200);
    await D.move("#areaGrid a:nth-child(2)", 600);
    await s.at("home2", 8700);
    await D.click(".nlinks a[href='rent.html']", { nav: true, ms: 900, post: 100 });
    // rent a property
    s.feat("rent", s.L("rent") + 150, "Feature 03 · Rent a property", `Cards and <span class="g">price pins</span>, in sync`, `Filter by <b>type, price, bedrooms and barangay</b>. The Filters menu adds Wi-Fi, aircon, 3D tour and more.`, ["Filters", "Map pins", ["Instant update", "hot"]]);
    await s.at("rent", 600);
    await D.scroll(".fbar", 1200);
    await D.move("#grid article:nth-child(1)", 900);
    await D.wait(900);
    await D.move("#bmap .mpin:nth-of-type(3)", 800);
    await D.wait(900);
    D.camOn(".fbar", { s: 1.25, q: [700, 300], ms: 1200 });
    await pick(D, "#fType", "apartments");
    await pick(D, "#fBudget", "8000");
    await D.click("#fMoreBtn", { post: 600 });
    await D.click("#fMore [data-f='Wifi']", { post: 350 });
    await D.click("#fMore [data-f='Aircon']", { post: 600 });
    await D.click("#fMoreDone", { post: 400 });
    D.camTo("rest", 1100);
    await D.move("#rCount", 900);
    await D.wait(1500);
    await D.move("#grid article:nth-child(1)", 900);
    await s.at("rent", 21600);
    // clear the filters before the barangay picker
    await D.ev(() => { const b = [...document.querySelectorAll("#achips button, #achips a")].pop(); if (b) b.scrollIntoView({ block: "nearest" }); });
    await D.click("#achips button:last-child", { post: 400 });
    // barangay picker
    await s.at("brgy");
    s.feat("brgy", s.L("brgy") + 150, "Feature 04 · Barangay picker", `Pick a barangay, <span class="g">see its boundary</span>`, `The map zooms in and outlines the barangay in green. Only places inside it stay.`, ["OpenStreetMap data", "SVG map", ["Zoom to area", "hot"]]);
    D.camOn(".fbar", { s: 1.2, q: [760, 300], ms: 1000 });
    await pick(D, "#fArea", "Bagasbas", { dwell: 500 });
    D.camOn("#bmap", { s: 1.18, q: [640, 640], ms: 1500 });
    await D.wait(3200);
    D.camTo("rest", 1200);
    await D.move("#grid article:nth-child(1)", 900);
    await D.wait(800);
    await D.move("#grid article:nth-child(2)", 800);
    await s.end();
  }
};
