/* 5:22-6:09  Mervin: sign-in with validation, booking a viewing, messaging the owner. */
const { segment, pick, scrollTo, tag } = require("./lib");
module.exports = {
  page: "/rent.html",
  async run(D) {
    const s = segment(D, "account", "chatowner");
    s.feat("account", 150, "Feature 12 · Accounts", `Clear errors, <span class="g">safe passwords</span>`, `Errors show right under the field. Passwords are checked for strength and hashed with <b>SHA-256</b>. New accounts confirm a <b>6-digit code</b>.`, ["Inline validation", "Strength meter", ["Email code", "hot"]]);
    await D.wait(400);
    await tag(D, "header button, header a", "^\\s*Sign in\\s*$", "signin");
    await D.click("[data-k=signin]", { ms: 800, post: 500 });
    const dlg = await D.rect("#authDlg");
    D.camTo({ ...dlg, s: 1.18 }, 1100);
    await D.click("#inE", { ms: 700, post: 100 });
    await D.type("juan@", { cps: 10, after: 200 });
    await D.click("#fIn button.btn.wide", { ms: 600, post: 1100 });
    await scrollTo(D, "#fIn [data-auth=up]", 400, 300);
    await D.click("#fIn [data-auth=up]", { ms: 600, post: 400 });
    await scrollTo(D, "#fUp input[type=password]", 400, 260);
    await D.click("#fUp input[type=password]", { ms: 700, post: 100 });
    await D.type("upa", { cps: 8, after: 400 });
    await D.type("Daet2026!", { cps: 11, after: 300 });
    D.set("co", [{ id: "code", at: [1050, 560], ax: 0, ay: 0.5, html: "<b>6-digit email code</b><small>New accounts are verified before use</small>", t0: D.t, t1: D.t + 3000 }]);
    await D.wait(900);
    await scrollTo(D, "#fUp [data-auth=in]", 400, 300);
    await D.click("#fUp [data-auth=in]", { ms: 700, post: 500 });
    await scrollTo(D, "#fIn [data-demo^='student1']", 400, 300);
    await s.at("account", 14600);
    await D.click("#fIn [data-demo^='student1']", { ms: 900, post: 900 });
    D.camTo("rest", 1000);
    await D.wait(400);
    await D.scroll(".fbar", 800);
    // book a viewing
    await s.at("book");
    s.feat("book", s.L("book") + 150, "Feature 13 · Book a viewing", `A calendar that knows <span class="g">the owner's hours</span>`, `Past days are blocked and only <b>half-hour slots</b> inside the owner's viewing hours can be picked.`, ["Custom calendar", "Time slots", ["Owner hours", "hot"]]);
    await tag(D, "#grid article", "Cobangbang studio", "cob");
    await scrollTo(D, "[data-k=cob]", 700, 140);
    await D.click("[data-k=cob] h3", { ms: 800, post: 500 });
    await D.ev(() => document.activeElement && document.activeElement.blur());
    await scrollTo(D, "#vForm", 800, 260);
    const bk = await D.rect("#book");
    D.camTo({ ...bk, s: 1.3, q: [840, 560] }, 1200);
    await D.click("#vDateBtn", { ms: 900, post: 500 });
    await tag(D, "button", "^\\s*14\\s*$", "d14");
    await D.click("[data-k=d14]", { ms: 800, post: 400 });
    await pick(D, "#vTime", "15:00", { open: 500, dwell: 300, post: 400 });
    await pick(D, "#vWhy", "Meet the owner", { open: 500, dwell: 300, post: 400 });
    await tag(D, "#vForm button", "Request viewing", "req");
    await D.click("[data-k=req]", { ms: 800, post: 1200 });
    await s.at("book", 14200);
    // message the owner
    await s.at("chatowner");
    s.feat("chatowner", s.L("chatowner") + 150, "Feature 14 · Messages", `Talk to the owner <span class="g">on the listing</span>`, `Quick questions in one tap. Replies land in the same chat, unread messages show in the top bar, and requests are tracked in <b>My viewings</b>.`, ["Quick questions", "Unread badge", "My viewings"]);
    await D.click("#book [data-lt=chat]", { ms: 800, post: 500 });
    await D.click("#book [data-say='Is this still available?']", { ms: 800, post: 300 });
    await D.wait(3000);
    D.camTo("rest", 1000);
    await D.click("#ovBack", { ms: 900, post: 500 });
    await D.scroll(0, 800);
    const hb = await D.rect("#avBtn");
    await D.move([hb.x + hb.w / 2, hb.y + hb.h / 2], 700);
    D.set("hl", [{ id: "unread", x: hb.x, y: hb.y, w: hb.w, h: hb.h, r: 22, pad: 6, t0: D.t, t1: D.t + 1800 }]);
    await D.wait(800);
    await D.click("#avBtn", { ms: 400, post: 500 });
    await D.click("#amenu [data-go=visits]", { ms: 700, post: 700 });
    await s.end();
  }
};
