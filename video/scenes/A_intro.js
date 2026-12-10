/* 0:00-1:18  Opening, title, team, problem, solution (motion graphics only). Speaker: Lheo. */
const { segment, PEOPLE } = require("./lib");
module.exports = {
  page: "",
  async run(D) {
    const s = segment(D, "open", "solution");
    s.win(0, -9999, 1);
    D.set("face", { v: 1, t0: 5700 });
    D.set("rail", { v: 1, t0: s.L("members") - 200 });
    s.speaker("lheo", 6300);
    const m = (name, id, data = {}) => ({ name, t0: s.L(id), dur: s.E(id) - s.L(id), data: { dur: s.E(id) - s.L(id), ...data } });
    s.mg([m("open", "open"), m("title", "title"), m("members", "members", { people: PEOPLE, cues: [200, 4300, 7000] }), m("problem", "problem"), m("solution", "solution")]);
    await s.end();
  }
};
