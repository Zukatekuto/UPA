/* 0:00-1:26  Part 1, Introduction. The three members together in the group frame (each says their own name),
   then Lheo alone in the circle: the problem, the old Android app, an overview of the website. Motion graphics only. */
const { segment, PEOPLE, P } = require("./lib");
module.exports = {
  page: "",
  async run(D) {
    const s = segment(D, "open", "overview");
    s.win(0, -9999, 1);
    D.set("rail", { v: 0, t0: -9999 });
    D.set("face", { v: 0, t0: -9999 });
    const hello = s.L("hello");
    D.set("group", { v: 1, t0: hello - 300, ms: 900 });
    D.set("ptag", { v: 1, t0: hello + 400 });
    const m = (name, from, to, data = {}) => ({ name, t0: s.L(from), dur: s.E(to) - s.L(from), data: { dur: s.E(to) - s.L(from), ...data } });
    const rel = id => s.L(id) - hello;
    s.mg([m("xopen", "open", "open"), m("xtitle", "hello", "selfM", { people: PEOPLE, cues: [rel("selfL"), rel("selfJ"), rel("selfM")] }),
      m("xproblem", "problem", "problem"), m("xold", "oldapp", "oldapp"), m("xover", "overview", "overview")]);
    const tag = (key, p, t0) => D.set("gtag", { key, name: p.name, role: p.role, t0 });
    tag("grp", { name: "Group UPA", role: "BSIT 2A · IT105" }, hello + 1200);
    for (const [id, who] of [["selfL", "lheo"], ["selfJ", "jaden"], ["selfM", "mervin"]]) {
      await s.at(id); tag(who, P[who], s.L(id) + 150); s.speaker(who, s.L(id));
    }
    // the group frame shrinks into the face-cam circle: from here on, only the speaker is on screen
    await s.at("problem");
    const t = s.L("problem");
    D.set("group", { v: 0, t0: t, ms: 650, morph: 1 });
    D.set("face", { v: 1, t0: t + 150 });
    s.speaker("lheo", t - 400);   // already swapped (face hidden) before the circle appears
    await s.end();
  }
};
