"""The other books of the series standing on a shelf, drawn as ONE opaque picture for the print front pages (owner, 13 Dec 2026, with a
picture of the covers on a navy shelf with gold brackets: «the other book design should be better like in the attached picture»).
Covers with a darker spine and a soft shadow, a navy shelf with a lighter top and a gold line, two gold brackets, all on the
light blue of the panel behind it. Opaque RGB only: a see-through layer becomes a soft mask in the PDF (coloured patches on phones).

python3 tools/print/shelf.py <out.png> <bg hex> <cover> [<cover> …]
"""
import sys
from PIL import Image, ImageDraw, ImageFilter

S = 24                       # pixels per millimetre (about 600 dpi)
CW, CH = 31, 43.5            # cover size in mm
GAP = 8                      # between covers
SIDE = 7                     # shelf beyond the outer covers
TOP = 3                      # room above the covers
PL = 4.2                     # shelf thickness
BR = 8                       # bracket height under the shelf


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mm(v):
    return int(round(v * S))


def main(out, bg, covers):
    bg = hexrgb(bg)
    n = len(covers)
    W = 2 * SIDE + n * CW + (n - 1) * GAP + 6
    H = TOP + CH + PL + BR + 2
    im = Image.new('RGB', (mm(W), mm(H)), bg)
    x0 = SIDE + 3
    base = TOP + CH                      # where the covers stand
    # shadows: a blurred dark shape on the background colour (made opaque by compositing)
    sh = Image.new('L', im.size, 0)
    d = ImageDraw.Draw(sh)
    for k in range(n):
        x = x0 + k * (CW + GAP)
        d.rectangle([mm(x + 1.6), mm(TOP + 1.2), mm(x + CW + 1.6), mm(base + .4)], fill=120)
    d.rectangle([mm(SIDE - 1), mm(base + PL - .6), mm(W - SIDE + 1), mm(base + PL + 1.6)], fill=90)
    sh = sh.filter(ImageFilter.GaussianBlur(mm(1.3)))
    im = Image.composite(Image.new('RGB', im.size, (40, 60, 95)), im, sh)
    d = ImageDraw.Draw(im)
    # the covers, each with a darker spine and a light page edge on the right
    for k, f in enumerate(covers):
        x = x0 + k * (CW + GAP)
        with Image.open(f) as c:
            c = c.convert('RGB').resize((mm(CW), mm(CH)), Image.LANCZOS)
        sp = mm(2.2)
        for i in range(sp):                  # spine: darker towards the edge, with a thin highlight where it folds
            t = 1 - i / sp
            col = c.crop((i, 0, i + 1, c.height))
            dark = Image.new('RGB', col.size, (0, 0, 0))
            c.paste(Image.blend(col, dark, .42 * t), (i, 0))
        hl = Image.new('RGB', (mm(.35), c.height), (255, 255, 255))
        c.paste(Image.blend(c.crop((sp, 0, sp + hl.width, c.height)), hl, .35), (sp, 0))
        im.paste(c, (mm(x), mm(TOP)))
        d.rectangle([mm(x + CW) - mm(.5), mm(TOP + .5), mm(x + CW), mm(base)], fill=(236, 236, 230))   # pages
        d.rectangle([mm(x), mm(TOP), mm(x + CW), mm(base)], outline=(60, 70, 90), width=max(1, mm(.12)))
    # the shelf: lighter top surface, navy front with a gold line, rounded ends
    top = (54, 88, 158)
    front = (24, 48, 104)
    r = mm(1.2)
    d.rounded_rectangle([mm(SIDE - 2), mm(base - .2), mm(W - SIDE + 2), mm(base + 1.4)], radius=r, fill=top)
    d.rounded_rectangle([mm(SIDE - 2), mm(base + 1.2), mm(W - SIDE + 2), mm(base + PL)], radius=r, fill=front)
    d.rectangle([mm(SIDE - 1.4), mm(base + 2.5), mm(W - SIDE + 1.4), mm(base + 2.95)], fill=(214, 172, 62))
    d.rectangle([mm(SIDE - 1.4), mm(base + 2.95), mm(W - SIDE + 1.4), mm(base + 3.1)], fill=(150, 112, 30))
    # gold brackets under the shelf
    for bx in (SIDE + 6, W - SIDE - 6 - 6):
        y = base + PL
        d.polygon([(mm(bx), mm(y)), (mm(bx + 6), mm(y)), (mm(bx + 5), mm(y + 1.6)), (mm(bx + 3.4), mm(y + BR - 1.2)),
                   (mm(bx + 2.6), mm(y + BR - 1.2)), (mm(bx + 1), mm(y + 1.6))], fill=(201, 160, 64))
        d.polygon([(mm(bx + 3), mm(y)), (mm(bx + 6), mm(y)), (mm(bx + 5), mm(y + 1.6)), (mm(bx + 3.4), mm(y + BR - 1.2)),
                   (mm(bx + 3), mm(y + BR - 1.2))], fill=(176, 136, 44))
        d.rectangle([mm(bx + 2.2), mm(y + BR - 1.4), mm(bx + 3.8), mm(y + BR - .6)], fill=(150, 112, 30))
    im.save(out)
    print('%s %.1f × %.1f mm' % (out, W, H))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3:])
