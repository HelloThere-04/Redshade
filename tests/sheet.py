import sys, glob, os
from PIL import Image, ImageDraw
d, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
rows = []
for n in names:
    r = [Image.open(f).convert('RGB').resize((196, 330)) if os.path.exists(f := f'{d}/{n}.{m}.png') else Image.new('RGB', (196, 330), 'gray') for m in ('plain', 'ours', 'darkreader', 'invert')]
    rows.append((n, r))
cols = 2; W = 4 * 200 + 16; H = 350; im = Image.new('RGB', (W * cols, H * ((len(rows) + cols - 1) // cols)), '#444'); dr = ImageDraw.Draw(im)
for i, (n, r) in enumerate(rows):
    x, y = (i % cols) * W, (i // cols) * H; dr.text((x + 4, y + 2), n + '   [plain | ours | DR engine | invert]', fill='white')
    for k, p in enumerate(r): im.paste(p, (x + k * 200, y + 16))
im.save(out)
