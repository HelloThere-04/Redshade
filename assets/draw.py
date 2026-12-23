# Draws the app icon: a page that is half dark, half red, with a low glowing sun.
import cairocffi as c, math, os
def icon(s, rounded=False, bare=False):
    f = c.ImageSurface(c.FORMAT_ARGB32, s, s); x = c.Context(f); x.scale(s / 1024, s / 1024)
    if not bare:
        g = c.LinearGradient(0, 0, 0, 1024); g.add_color_stop_rgb(0, .10, .085, .09); g.add_color_stop_rgb(1, .055, .045, .05); x.set_source(g)
        if rounded:
            r = 230
            for a, b, t in ((1024 - r, r, -90), (1024 - r, 1024 - r, 0), (r, 1024 - r, 90), (r, r, 180)): x.arc(a, b, r, math.radians(t), math.radians(t + 90))
            x.close_path(); x.fill()
        else: x.paint()
    R = 300 if not bare else 440; cx = cy = 512
    x.save(); x.arc(cx, cy, R, 0, 2 * math.pi); x.clip()
    x.set_source_rgb(.945, .92, .905); x.paint()
    x.rectangle(cx, 0, 1024, 1024); x.set_source_rgb(1, 0.10, 0.04) if not bare else x.set_source_rgb(.945, .92, .905); x.fill()
    x.restore()
    if bare:
        x.set_operator(c.OPERATOR_CLEAR); x.arc(cx, cy, R - 70, -math.pi / 2, math.pi / 2); x.fill()
    else:
        # quiet lines of text crossing both halves
        for i, w in enumerate((330, 400, 250)):
            y = 420 + i * 92; x.set_line_width(38); x.set_line_cap(c.LINE_CAP_ROUND); x.set_source_rgb(.10, .085, .09); x.move_to(512 - w / 2, y); x.line_to(512 - w / 2 + w, y); x.stroke()
    return f
here = os.path.dirname(os.path.abspath(__file__))
for s in (48, 96, 128, 256, 512): icon(s, True).write_to_png(f'{here}/icon-{s}.png')
for s in (19, 38, 72): icon(s, bare=True).write_to_png(f'{here}/tool-{s}.png')
d = f'{here}/../App/Resources/Assets.xcassets/AppIcon.appiconset'; os.makedirs(d, exist_ok=True); icon(1024).write_to_png(d + '/a.png')
from PIL import Image; Image.open(d + '/a.png').convert('RGB').save(d + '/icon.png'); os.remove(d + '/a.png')
open(d + '/Contents.json', 'w').write('{"images":[{"filename":"icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}')
open(d + '/../Contents.json', 'w').write('{"info":{"author":"xcode","version":1}}')
