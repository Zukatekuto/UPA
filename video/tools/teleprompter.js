/* node tools/teleprompter.js [lheo|jaden|mervin] [--embed]  ->  deliver/UPA_Teleprompter_<Name>.html
   A black, text-only prompter page for one member, filled from script/script.js so its times match the video.
   With deliver/UPA_Teleprompter_preview.mp4 beside it, a small muted copy of the video plays at the top and drives the clock:
   ffmpeg -i deliver/UPA_Showcase_1080p60.mp4 -an -vf "scale=640:360:flags=lanczos,fps=30" -c:v libx264 -preset slow -crf 25 -g 60 -pix_fmt yuv420p -movflags +faststart deliver/UPA_Teleprompter_preview.mp4
   --embed puts a lighter copy inside the page instead, so the one HTML file works on its own (about 12 MB):
   ffmpeg -i deliver/UPA_Showcase_1080p60.mp4 -an -vf "scale=640:360:flags=lanczos,fps=24" -c:v libx264 -preset slow -crf 30 -g 48 -pix_fmt yuv420p -movflags +faststart deliver/UPA_Teleprompter_preview_embed.mp4 */
const fs = require("fs"), path = require("path");
const { P, BEATS, TOTAL } = require("../script/script");
const args = process.argv.slice(2), EMBED = args.includes("--embed");
const me = args.find(a => !a.startsWith("--")) || "jaden";
if (!P[me]) { console.error("unknown member: " + me); process.exit(1); }
const ROOT = path.join(__dirname, "..");
// small silent copy of the showcase, next to the page (see the ffmpeg line in the comment at the top)
const VIDEO = "UPA_Teleprompter_preview.mp4", VIDEO_EMBED = "UPA_Teleprompter_preview_embed.mp4";
const first = s => s.split(/\s+/)[0];
const names = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, p.short || first(p.name)]));
const lastSentence = s => { const parts = (s || "").split(/(?<=[.!?])\s+/); return parts[parts.length - 1] || ""; };
const beats = BEATS.map(b => {
  const o = { id: b.id, a: b.a, b: b.b, who: b.who || null, frame: b.frame || "none" };
  if (b.who === me || b.who === "all") o.text = b.text; else if (b.text) o.last = lastSentence(b.text);
  return o;
});
const data = JSON.stringify({ me, total: TOTAL, names, beats }).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, "");
const title = `${names[me]}'s teleprompter`;
const has = f => fs.existsSync(path.join(ROOT, "deliver", f));
if (EMBED && !has(VIDEO_EMBED)) { console.error("--embed needs deliver/" + VIDEO_EMBED + " (see the ffmpeg line at the top)"); process.exit(1); }
const b64 = EMBED ? fs.readFileSync(path.join(ROOT, "deliver", VIDEO_EMBED)).toString("base64") : "";
const html = fs.readFileSync(path.join(__dirname, "teleprompter.template.html"), "utf8")
  .replace("__TITLE__", () => title).replace("__DATA__", () => data)
  .replace("__VIDEO__", () => EMBED ? "" : has(VIDEO) ? VIDEO : "")
  .replace("__VIDEOB64__", () => b64);
const out = path.join(ROOT, "deliver", `UPA_Teleprompter_${names[me]}.html`);
fs.writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(1) + " KB" + (EMBED ? ", video inside" : ""));
