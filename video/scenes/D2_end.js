/* 8:47-9:30  Mervin: how UPA AI answers (and its fallbacks), testing. Then all three together: thank you. */
const { segment, PEOPLE } = require("./lib");
module.exports = {
  page: "",
  async run(D) {
    const s = segment(D, "aiflow", "outro");
    s.win(0, -9999, 1);
    s.nofeat();
    D.set("rail", { v: 0, t0: -9999 });
    D.set("ptag", { v: 1, t0: -9999 });
    const m = (name, id, data = {}) => ({ name, t0: s.L(id), dur: s.E(id) - s.L(id), data: { dur: s.E(id) - s.L(id), ...data } });
    s.mg([m("xaiflow", "aiflow"), m("xtesting", "testing"), m("xoutro", "outro", { people: PEOPLE })]);
    // the circle grows back into the group frame for the thank-you
    const o = s.L("outro");
    D.set("fade", { from: 0, to: 1, t0: s.dur - 1000, ms: 1000 });
    await s.at("outro", -400);
    D.set("ptag", { v: 0, t0: o - 400 });
    D.set("face", { v: 0, t0: o - 200 });
    D.set("group", { v: 1, t0: o, ms: 750, morph: 1 });
    D.set("gtag", { key: "grp", name: "Group UPA", role: "Lheo · Jaden · Mervin", t0: o + 900 });
    await s.end();
  }
};
