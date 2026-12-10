"""The book's pages in the Obstetrics design → app pages (owner, 8 Dec 2026).

    python3 tools/nd/build.py && node tools/nd/pages.js && python3 tools/nd/to_app.py && python3 build.py && node tools/fill.js && python3 build.py

reads build/nd/pages.json (every A4 page as laid out by tools/nd/pages.js) and writes
  content/nd/pages.json   one entry per page: chapter, cover or topic id, label (the page's first section title), html (inside .ppx)
  content/nd/nd.css       the page box (the A4 sheet scaled to the app page 816 × 1152: same shape), the design's styles limited to
                          these pages (.ppx, every class inside prefixed q-), the fonts renamed PInter / PSrc / PCairo
  content/img/fonts/pp-*.woff2   the design's fonts, cut to the characters the book uses, so every phone breaks the lines as planned
build.py uses content/nd for every chapter found there (page numbers, the cover's topic pages and their taps are filled in there);
the tap meanings and topic links are added by the app on these pages as on the others (app.js decorate / termify).
Same as obstetrics-master-review/tools/print/to_app.py.
"""
import json, os, re, html, hashlib
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
C = os.path.join(ROOT, 'content')
ND = os.path.join(ROOT, 'build', 'nd')
OUT = os.path.join(C, 'nd')
APPW, APPH = 816, 1152
MM = 96 / 25.4
SCALE = 1.0      # the pages are laid out on the app's own page (816 × 1152, the Medicine book's page: tools/nd/med.css)
FONTS = {'Inter': 'PInter', 'Src': 'PSrc', 'Cairo': 'PCairo'}


def scope_css(css):
    """every rule limited to .ppx, class names prefixed q-; @page and @font-face dropped; fonts renamed"""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)

    def block(s, pos):
        d = 0
        for j in range(pos, len(s)):
            if s[j] == '{': d += 1
            elif s[j] == '}':
                d -= 1
                if d == 0: return j
        return len(s) - 1

    def sel_split(sel):
        parts, d, cur = [], 0, ''
        for ch in sel:
            if ch == '(': d += 1
            elif ch == ')': d -= 1
            if ch == ',' and d == 0:
                parts.append(cur); cur = ''
            else:
                cur += ch
        parts.append(cur)
        return [p.strip() for p in parts if p.strip()]

    def pre(sel):
        s = re.sub(r'\.(-?[A-Za-z_][\w-]*)', lambda m: '.q-' + m.group(1), sel.strip())
        m = re.match(r'^(:root|html|body)\b(.*)$', s)
        if m:
            rest = m.group(2).strip()
            return '.ppx' + ((' ' + rest) if rest and not rest.startswith((':', '.', '[')) else rest)
        return '.ppx ' + s

    def decl(d):
        for a, b in FONTS.items():
            d = re.sub(r"(?<![\w-])'%s'(?![\w-])" % a, "'%s'" % b, d)
            d = re.sub(r'(?<![\w\'-])%s(?![\w\'-])' % a, b, d)
        return d

    def walk(s):
        res, k = [], 0
        while k < len(s):
            ob = s.find('{', k)
            if ob < 0: break
            head = s[k:ob].strip()
            cb = block(s, ob)
            body = s[ob + 1:cb]
            if head.startswith('@media'):
                if 'print' not in head:
                    res.append(head + '{' + walk(body) + '}')
            elif head.startswith(('@page', '@font-face')):
                pass
            elif head.startswith('@'):
                res.append(head + '{' + body + '}')
            elif head:
                res.append(','.join(pre(x) for x in sel_split(head)) + '{' + decl(body) + '}')
            k = cb + 1
        return ''.join(res)
    return walk(css)


def fonts(text):
    src = os.path.join(ROOT, 'tools', 'nd', 'fonts')
    dst = os.path.join(C, 'img', 'fonts')
    chars = set(text) | set(chr(c) for c in range(0x20, 0x7f)) | set('–—‘’“”•·…→←↑↓≥≤±×°µ')
    faces = []
    for fn in sorted(os.listdir(src)):
        if not fn.endswith('.ttf'): continue
        fam, w = fn[:-4].rsplit('-', 1)
        name = {'inter': 'PInter', 'sourceserif4': 'PSrc', 'cairo': 'PCairo'}[fam]
        out = os.path.join(dst, 'pp-%s-%s.woff2' % (fam, w))
        opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']; opt.name_IDs = ['*']; opt.notdef_outline = True
        opt.hinting = False; opt.desubroutinize = True
        f = TTFont(os.path.join(src, fn))
        sub = subset.Subsetter(opt)
        sub.populate(unicodes=[ord(c) for c in chars])
        sub.subset(f)
        f.flavor = 'woff2'
        f.save(out)
        wt = int(w)
        rng = ({400: '100 500', 600: '550 650', 700: '651 900'}[wt] if name == 'PSrc' else
               {400: '100 500', 700: '501 900'}[wt] if name == 'PCairo' else str(wt))
        faces.append("@font-face{font-family:'%s';src:url(img/fonts/%s) format('woff2');font-weight:%s;font-style:normal;font-display:block%s}" % (
            name, os.path.basename(out), rng, ';unicode-range:U+0600-06FF,U+FB50-FEFF' if name == 'PCairo' else ''))
    return ''.join(faces)


def qcls(s):
    """every class inside a page gets the prefix q-: the app has its own rules for names such as box, bh, two, photo"""
    return re.sub(r'(\sclass=")([^"]*)(")', lambda m: m.group(1) + ' '.join('q-' + c for c in m.group(2).split()) + m.group(3), s)


def main():
    d = json.load(open(os.path.join(ND, 'pages.json'), encoding='utf-8'))
    book = json.load(open(os.path.join(C, 'book.json'), encoding='utf-8'))
    by_no = {t['no']: t for ch in book['chapters'] for t in ch['topics']}
    os.makedirs(OUT, exist_ok=True)
    out, cur, label = [], None, ''
    for pg in d['pages']:
        h = pg['html'].replace('../../content/img/', 'img/')
        h = re.sub(r'\sdata-(?:tp|keep|fl|mid)="[^"]*"', '', h)
        # app.js cuts the book text into pages at every "<section": a section inside a page would start a new (empty / broken) page
        h = re.sub(r'<section(?=[\s>])', '<div', h).replace('</section>', '</div>')
        h = re.sub(r'\sstyle="--px:\s*([\d.]+);?"', lambda m: ' style="--px:%s"' % m.group(1)[:5], h)
        if pg['cov']:
            out.append({'ch': pg['ch'], 'cov': 1, 'label': '', 'html': qcls(h)})
            cur = None
            continue
        no = pg['tps'][0] if pg['tps'] else cur
        t = by_no[no]
        if no != cur:
            label = ''
        cur = no
        label = pg['h2'] or label or re.sub(r'<[^>]+>', '', t['title'])
        out.append({'ch': pg['ch'], 'tid': t['id'], 'no': no, 'label': html.unescape(label), 'html': qcls(h)})
    text = html.unescape(re.sub(r'<[^>]+>', ' ', ' '.join(p['html'] for p in out)))
    # app.js adds the tap meanings and topic links on these pages; .rh / .rf / titles / covers are left alone (TSKIP, skipNode)
    css = ('.bk section.page.pp{position:relative;width:%dpx;height:%dpx;padding:0;margin:0;overflow:hidden;background:#fff;color:#1c1917}'
           '.bk section.page.pp>.ppx{position:absolute;left:0;top:0;width:816px;height:1152px;transform:scale(%.5f);transform-origin:0 0;text-align:left}'
           '.ppx [data-p]{cursor:pointer}'
           '.bk .ppx a.xr{color:var(--tb,#0f7c78);font-weight:600;text-decoration:none;border-bottom:1px dotted currentColor}'
           '.bk .ppx a.xr::after{content:none}'
           '.bk section.page.pp .ppx{font-feature-settings:normal;font-variant-numeric:normal;letter-spacing:normal;word-spacing:normal;text-transform:none;'
           'font-kerning:auto;-webkit-text-size-adjust:none;text-size-adjust:none}'
           '.bk section.page.pp .ppx .gt{font:inherit}' % (APPW, APPH, SCALE))
    css = fonts(text + html.unescape(d['css'])) + css + scope_css(d['css'])
    json.dump(out, open(os.path.join(OUT, 'pages.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    open(os.path.join(OUT, 'nd.css'), 'w', encoding='utf-8').write(css)
    print('content/nd: %d pages (%d chapters) · css %d KB · scale %.4f' % (
        len(out), len({p['ch'] for p in out}), len(css) // 1024, SCALE))


if __name__ == '__main__':
    main()
