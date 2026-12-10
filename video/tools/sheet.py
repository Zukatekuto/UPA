# python3 tools/sheet.py <video> <t1,t2,...> <out.png> [cols]  -> contact sheet of frames (seconds)
import sys, subprocess, os, tempfile
from PIL import Image, ImageDraw
v, ts, out = sys.argv[1], [float(x) for x in sys.argv[2].split(",")], sys.argv[3]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 3
d = tempfile.mkdtemp()
ims = []
for i, t in enumerate(ts):
    f = os.path.join(d, f"{i}.png")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(t), "-i", v, "-frames:v", "1", f], check=True)
    im = Image.open(f).convert("RGB").resize((640, 360)); ImageDraw.Draw(im).text((8, 6), f"{t:.1f}s", fill=(255, 60, 60)); ims.append(im)
rows = (len(ims) + cols - 1) // cols
s = Image.new("RGB", (cols * 640, rows * 360))
for i, im in enumerate(ims): s.paste(im, ((i % cols) * 640, (i // cols) * 360))
s.save(out); print(out)
