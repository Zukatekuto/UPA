/* 6:55-8:17  Lheo: Android-to-web conversion, technologies, how the system works, deployment (motion graphics). */
const { segment } = require("./lib");
module.exports = {
  page: "",
  async run(D) {
    const s = segment(D, "convert", "deploy");
    s.win(0, -9999, 1);
    s.nofeat();
    s.chapter(3, 0, 2800);
    const m = (name, id, t0 = s.L(id)) => ({ name, t0, dur: s.E(id) - t0, data: { dur: s.E(id) - t0 } });
    s.mg([m("convert", "convert", 2000), m("convert2", "convert2"), m("stack", "stack"), m("system", "system"), m("deploy", "deploy")]);
    await s.end();
  }
};
