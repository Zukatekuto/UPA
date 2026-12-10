/* node tools/assemble.js [--fps 60] [--music out/music.wav] [--music-db -5] [--out deliver/UPA_Showcase_1080p60.mp4] [--crf 17] [--preset slow]
   Joins the segment captures (each cut to its exact length on the timeline), converts the full-range JPEG
   frames to BT.709 limited range, encodes H.264 and lays the music bed underneath. */
const { spawnSync } = require("child_process");
const fs = require("fs"), path = require("path");
const { SEGS } = require("./segments");
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf("--" + k); return i >= 0 ? a[i + 1] : d; };
const ROOT = path.join(__dirname, "..");
const fps = +arg("fps", 60), crf = arg("crf", "17"), preset = arg("preset", "slow");
const music = arg("music", path.join(ROOT, "out", "music.wav")), mdb = arg("music-db", "-5");
const out = path.resolve(ROOT, arg("out", fps === 60 ? "deliver/UPA_Showcase_1080p60.mp4" : `out/preview_${fps}.mp4`));
fs.mkdirSync(path.dirname(out), { recursive: true });
const args = ["-hide_banner", "-y"];
const parts = [];
SEGS.forEach((s, i) => {
  const f = path.join(ROOT, "out", `${s.name}${fps === 60 ? "" : "_" + fps}.mkv`);
  if (!fs.existsSync(f)) throw new Error("missing " + f);
  args.push("-i", f);
  parts.push(`[${i}:v]trim=end_frame=${Math.round(s.dur * fps)},setpts=PTS-STARTPTS[v${i}]`);
});
const total = SEGS.reduce((t, s) => t + s.dur, 0);
let fc = parts.join(";") + ";" + SEGS.map((_, i) => `[v${i}]`).join("") + `concat=n=${SEGS.length}:v=1:a=0,fps=${fps},` +
  "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p[v]";
const hasMusic = music !== "none" && fs.existsSync(music);
if (hasMusic) { args.push("-i", music); fc += `;[${SEGS.length}:a]atrim=0:${total},asetpts=PTS-STARTPTS,volume=${mdb}dB,aresample=48000[a]`; }
args.push("-filter_complex", fc, "-map", "[v]");
if (hasMusic) args.push("-map", "[a]", "-c:a", "aac", "-b:a", "192k");
args.push("-c:v", "libx264", "-preset", preset, "-crf", crf, "-profile:v", "high", "-level", "4.2", "-g", String(fps * 2), "-pix_fmt", "yuv420p",
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-r", String(fps), "-t", String(total), "-movflags", "+faststart", out);
console.log("ffmpeg", args.map(x => /[\s;\[]/.test(x) ? JSON.stringify(x) : x).join(" ").slice(0, 400) + " …");
const r = spawnSync("ffmpeg", args, { stdio: ["ignore", "inherit", "inherit"] });
if (r.status) process.exit(r.status);
console.log("->", out);
