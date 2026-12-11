/* The capture segments in playback order, with their place on the global timeline (from script/script.js). */
const { beat } = require("../script/script");
const SEGS = [["A_intro", "open", "overview"], ["C1_ai", "aisearch", "chat2"], ["C1b_aiwrite", "aiwrite", "aiwrite"],
  ["B1_discover", "home", "brgy"], ["B2_map", "map", "save"], ["B3_tour", "tour", "ar"], ["B4_pages", "pages", "responsive"],
  ["C2_account", "account", "chatowner"], ["C3_landlord", "landlord", "manage"], ["D1_tech", "convert", "deploy"], ["D2_end", "aiflow", "outro"]]
  .map(([name, from, to]) => ({ name, from, to, a: beat(from).a, b: beat(to).b, dur: beat(to).b - beat(from).a }));
module.exports = { SEGS };
if (require.main === module) { let t = 0; for (const s of SEGS) { console.log(s.name.padEnd(12), s.a.toFixed(1).padStart(6), s.b.toFixed(1).padStart(6), s.dur.toFixed(1).padStart(5), s.a === t ? "" : "GAP/OVERLAP"); t = s.b; } }
