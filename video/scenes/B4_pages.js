/* 3:49-4:15  Jaden: How it works, For owners, Help; dark mode; phones and tablets (motion graphic). */
const { segment, scrollTo, revealUpTo } = require("./lib");
module.exports = {
  page: "/how-it-works.html",
  async run(D) {
    const s = segment(D, "pages", "responsive");
    s.win(1, 0, 900);
    s.feat("pages", 300, "Feature 10 · Guides &amp; help", `How it works, owners <span class="g">and help</span>`, `A step-by-step guide with a <b>safety checklist</b>, a page for owners, and searchable FAQs with a contact form.`, ["Safety checklist", "FAQ search", "Contact form"]);
    await D.wait(600);
    const h = await D.ev(() => { const e = [...document.querySelectorAll("h2")].find(x => /safety/i.test(x.textContent)); e.setAttribute("data-k", "safe"); return true; });
    await revealUpTo(D, "[data-k=safe]");
    await D.scroll("[data-k=safe]", 1300);
    await D.move("[data-k=safe]", 600);
    await D.wait(400);
    await D.click(".nlinks a[href='owners.html']", { nav: true, ms: 800, post: 300 });
    await D.scroll("#steps", 1100);
    await D.wait(200);
    await D.click(".nlinks a[href='help.html']", { nav: true, ms: 800, post: 300 });
    await D.click("#faqQ", { ms: 600, post: 150 });
    await D.type("deposit", { cps: 11, after: 300 });
    await revealUpTo(D, ".faq");
    await D.scroll(".faq", 900);
    await D.click("#faqList details summary", { ms: 600, post: 500 });
    // dark mode
    await s.at("responsive");
    s.feat("responsive", s.L("responsive") + 150, "Feature 11 · Responsive", `Light, dark and <span class="g">every screen</span>`, `Every page adapts from <b>320 px phones</b> to <b>1920 px desktops</b>, in light and dark theme.`, ["Dark mode", "320–1920 px", "Mobile drawer"]);
    await D.click("#themeBtn", { ms: 800, post: 700 });
    await D.scroll(0, 1000);
    await D.wait(300);
    const dv = s.L("responsive") + 4300;
    await D.until(dv - 700);
    s.win(0, dv - 700, 700);
    D.show(false, 300);
    s.nofeat();
    s.mg([{ name: "devices", t0: dv, dur: s.E("responsive") - dv, data: { dur: s.E("responsive") - dv } }]);
    await s.end();
  }
};
