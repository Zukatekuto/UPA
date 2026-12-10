/* 8:17-9:00  Mervin: how UPA AI answers (and its fallback), testing. Lheo: closing (motion graphics). */
const { segment, PEOPLE } = require("./lib");
module.exports = {
  page: "",
  async run(D) {
    const s = segment(D, "aiflow", "outro");
    s.win(0, -9999, 1);
    s.nofeat();
    const m = (name, id, t0 = s.L(id)) => ({ name, t0, dur: s.E(id) - t0, data: { dur: s.E(id) - t0 } });
    s.mg([m("aiflow", "aiflow"), m("testing", "testing"), { ...m("outro", "outro"), data: { dur: s.E("outro") - s.L("outro"), people: PEOPLE } }]);
    D.set("rail", { v: 0, t0: s.L("outro") - 300 });
    D.set("fade", { from: 0, to: 1, t0: s.dur - 1000, ms: 1000 });
    await s.at("outro");
    s.speaker("lheo", D.t);
    await s.end();
  }
};
