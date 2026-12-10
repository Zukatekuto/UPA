/* 4:15-5:22  Mervin: AI search in Taglish, the UPA AI assistant answering live. */
const { segment } = require("./lib");
module.exports = {
  page: "/rent.html",
  async run(D) {
    const s = segment(D, "aisearch", "chat2");
    s.chapter(2, 0);
    s.speaker("mervin", 900);
    s.win(1, 2700, 1000);
    s.feat("aisearch", 3300, "Emerging tech · AI search", `Search <span class="g">the way you talk</span>`, `Type a sentence, even in <b>Taglish</b>. UPA AI turns it into filters and finds matching places.`, ["GPT-OSS 120B", "Groq API", ["Taglish", "ai"]]);
    await D.wait(3500);
    D.camOn("#aiSearch", { s: 1.32, q: [720, 540], ms: 1500 });
    await D.click("#aiQ", { ms: 1100, post: 500 });
    await s.at("aisearch", 9300);
    await D.type("malapit sa UNC, may aircon, below 5k", { cps: 9.5, after: 450 });
    await D.press("Enter", 400);
    D.camTo("rest", 1200);
    await s.at("aisearch2");
    s.feat("aisearch2", s.L("aisearch2") + 150, "AI search · Result", `A sentence becomes <span class="g">filters</span>`, `Near campus, aircon, up to ₱5,000, shown as chips. If nothing matches, UPA AI loosens the search and says what it changed.`, ["Filters as chips", ["Explains itself", "ai"]]);
    await D.wait(300);
    const ny = await D.ev(() => { const e = document.querySelector("#aiNote"); return e ? e.getBoundingClientRect().top + scrollY - 150 : null; });
    if (ny != null) await D.scroll(ny, 900);
    const n = await D.rect("#aiNote").catch(() => null);
    if (n && n.h > 0) {
      D.camTo({ x: n.x, y: n.y, w: Math.min(n.w, 900), h: n.h, s: 1.3, q: [720, 420] }, 1300);
      D.set("hl", [{ id: "note", x: n.x, y: n.y, w: n.w, h: n.h, r: 14, pad: 6, t0: D.t + 600, t1: D.t + 6500 }]);
      await D.move([n.x + Math.min(n.w, 700) * 0.6, n.y + n.h / 2 + 6], 1000);
    }
    await s.at("aisearch2", 7600);
    D.camTo("rest", 1100);
    await D.scroll(".fbar", 1000);
    await D.move("#grid article:nth-child(1)", 900);
    await D.wait(900);
    await D.move("#achips", 900);
    // the assistant
    await s.at("chat");
    D.set("hl", []);
    s.feat("chat", s.L("chat") + 150, "Emerging tech · UPA AI", `An assistant that knows <span class="g">every listing</span>`, `Answers stream in live from <b>GPT-OSS 120B</b>, a free open-weight model, and it recommends only real listings.`, ["Live streaming", "Real listings only", ["Groq", "ai"]]);
    await D.move(".nlinks .ailink", 1000);
    await D.wait(700);
    await D.click("#aiFab", { ms: 1100, post: 900 });
    await D.click("#aiPanel textarea", { ms: 700, post: 300 });
    await s.at("chat", 5200);
    await D.type("Find a furnished studio near La Consolacion under ₱7,000", { cps: 14, after: 300 });
    await D.press("Enter", 200);
    const p = await D.rect("#aiPanel");
    D.camTo({ x: p.x, y: p.y, w: p.w, h: p.h, s: 1.22, q: [900, 540] }, 1600);
    await D.wait(5200);
    await D.move("#aiPanel .aicard", 1100);
    await s.at("chat", 23800);
    // a renting question
    await s.at("chat2");
    s.feat("chat2", s.L("chat2") + 150, "UPA AI · Renting help", `Answers <span class="g">renting questions</span>`, `Deposits, contracts, what to check on a visit. It reminds renters to <b>visit before paying</b>.`, ["Taglish or English", ["Safety tips", "ai"]]);
    await D.click("#aiPanel textarea", { ms: 800, post: 200 });
    await D.type("How much deposit is normal in Daet?", { cps: 15, after: 200 });
    await D.press("Enter", 200);
    await s.end();
  }
};
