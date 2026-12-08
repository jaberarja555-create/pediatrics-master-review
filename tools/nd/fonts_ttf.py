"""Print fonts as static TrueType (owner, 1 Dec 2026: «the text is distorted» in the PDF).
Chromium embeds a CFF font (Inter) or a variable font (Source Serif 4) in a PDF as a Type 3 font, which phone viewers and printers draw
badly; a static TrueType font is embedded as a real font. Makes assets/fonts/print/*.ttf from the app's fonts (needs: pip install fonttools brotli).
Usage: python3 tools/print/fonts_ttf.py"""
import os
from fontTools.ttLib import TTFont, newTable
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC, OUT = os.path.join(ROOT, 'assets', 'fonts'), os.path.join(ROOT, 'assets', 'fonts', 'print')
os.makedirs(OUT, exist_ok=True)


def cff_to_ttf(src, dst):
    f = TTFont(src)
    gs = f.getGlyphSet()
    glyf = newTable('glyf'); glyf.glyphOrder = f.getGlyphOrder(); glyf.glyphs = {}
    for name in f.getGlyphOrder():
        pen = TTGlyphPen(gs)
        gs[name].draw(Cu2QuPen(pen, 1.0, reverse_direction=True))
        glyf.glyphs[name] = pen.glyph()
    f['glyf'] = glyf
    f['loca'] = newTable('loca')
    f['maxp'] = newTable('maxp'); m = f['maxp']
    m.tableVersion = 0x00010000
    for k in ('maxZones', 'maxTwilightPoints', 'maxStorage', 'maxFunctionDefs', 'maxInstructionDefs', 'maxStackElements',
              'maxSizeOfInstructions', 'maxComponentElements'):
        setattr(m, k, 0)
    m.maxZones = 1
    f['head'].indexToLocFormat = 0; f['head'].glyphDataFormat = 0
    del f['CFF ']
    if 'VORG' in f:
        del f['VORG']
    f['post'].formatType = 2.0; f['post'].extraNames = []; f['post'].mapping = {}
    f.sfntVersion = '\x00\x01\x00\x00'
    f.flavor = None
    f.save(dst)


# Inter: the full font (the app's woff files are a subset without « » ◇ ↕, which then came from another font); the system's Inter
# (fonts-inter package) when it is there, otherwise the app's subset
SYS = '/usr/share/fonts/opentype/inter/Inter-%s.otf'
for w, n in ((400, 'Regular'), (500, 'Medium'), (600, 'SemiBold'), (700, 'Bold'), (800, 'ExtraBold')):
    src = SYS % n if os.path.exists(SYS % n) else os.path.join(SRC, 'inter-%d.woff' % w)
    cff_to_ttf(src, os.path.join(OUT, 'inter-%d.ttf' % w))
# Source Serif 4: the full static fonts of the type's own release (SIL Open Font Licence), because the app's latin subset has no
# subscripts, ≈ or ≥ (they came from another serif): https://github.com/adobe-fonts/source-serif (release/TTF/SourceSerif4-Regular,
# -Semibold, -Bold.ttf) saved as assets/fonts/print/sourceserif4-400/600/700.ttf.
for w in (400, 700):
    f = TTFont(os.path.join(SRC, 'cairo-arabic-%d-normal.woff2' % w)); f.flavor = None
    f.save(os.path.join(OUT, 'cairo-%d.ttf' % w))
print(sorted(os.listdir(OUT)))
