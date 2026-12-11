/* 7:24-8:47  Part 3, Technical explanation. Lheo: Android-to-web conversion, technologies, how the system works, deployment. */
const { segment } = require("./lib");
module.exports = {
  page: "",
  async run(D) {
    const s = segment(D, "convert", "deploy");
    s.win(0, -9999, 1);
    s.nofeat();
    D.set("rail", { v: 0, t0: -9999 });
    D.set("ptag", { v: 1, t0: 2700 });
    s.chapter("tech", 0, 2800);
    const m = (name, id, t0 = s.L(id), data = {}) => ({ name, t0, dur: s.E(id) - t0, data: { dur: s.E(id) - t0, ...data } });
    s.mg([m("xconvert", "convert", 2000, { off: 2000 }), m("xconvert2", "convert2"), m("xstack", "stack"), m("xsystem", "system"), m("xdeploy", "deploy")]);
    await s.end();
  }
};
