"""Helpers copied from obstetrics-master-review/tools/print/build.py (the print design), unchanged except paths. Do not edit here:
change them there and copy again (tools/nd/README)."""

import os, re, html

from bs4 import BeautifulSoup, NavigableString, Tag



ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

IMG = '../../content/img/'

TEXT_MM = 176.0

PIC_MM = 52.0

PIC_TALL = {}

MIN_PT = 7.0

OBVIOUS = set()



def svg_width(svg):
    """the printed width of a drawing: wide enough that its smallest label is MIN_PT, never wider than the text"""
    vb = svg.get('viewbox') or svg.get('viewBox') or ''
    parts = vb.replace(',', ' ').split()
    if len(parts) != 4:
        return None
    w = float(parts[2])
    sizes = [float(x) for x in re.findall(r'font-size[=:]"?\s*([\d.]+)', str(svg))] or [9.0]
    need = w * (MIN_PT * 0.3528) / min(sizes)
    return max(90.0, min(TEXT_MM, need))



def tidy(root, ch):
    for a in root.select('[style]'):
        if 'lbw' in (a.get('class') or []):
            m = re.search(r'width:(\d+)px;height:(\d+)px', a['style'])
            if m:
                a['style'] = 'aspect-ratio:%s/%s' % (m.group(1), m.group(2))
            continue
        if a.name == 'col':
            continue
        if a.find_parent('svg') is not None or a.name == 'svg':
            continue
        if 'lbt' in (a.get('class') or []):
            continue
        del a['style']
    for img in root.find_all('img'):
        src = img.get('src', '')
        if src.startswith('img/'):
            img['src'] = IMG + src[4:]
    for fig in root.select('div.fig'):
        svg = fig.find('svg')
        if svg is not None:
            mm = svg_width(svg)
            if mm:
                svg['style'] = 'width:%.0fmm' % mm
    for t in root.select('table.t'):
        cols = 0
        tr = t.find('tr')
        if tr:
            cols = sum(int(c.get('colspan', 1)) for c in tr.find_all(['th', 'td'], recursive=False))
        # the table sizes its own columns for paper (the app's column widths were made for a phone), and a short header stays on one
        # line (owner, 29 Nov 2026: «the table title bar looks disorganised»: «Weeks from / LMP» broke while its neighbours did not)
        for cg in t.find_all('colgroup'):
            cg.decompose()
        for th in t.select('thead th'):
            if len(th.get_text(' ', strip=True)) <= 30:
                th['class'] = th.get('class', []) + ['nw']



def est_mm(box, width_mm):
    """rough printed height of a box at a given width (9 pt text)"""
    chars = len(box.get_text(' ', strip=True))
    per_line = width_mm * 0.62          # characters per mm at 9 pt
    rows = len(box.select('li, .r, .q, .a, tr, p, .eq'))
    return 8 + (chars / per_line + rows * 0.6) * 4.1



def small_box(b):
    return isinstance(b, Tag) and 'box' in b.get('class', []) and not b.find(['table', 'img', 'svg', 'figure']) and est_mm(b, 84) < 70



def mark_floats(root, start):
    """pieces that must not be cut between pages get a number; render.js moves one down past the next paragraph when it
    leaves a blank foot on the page before it"""
    n = start
    for x in root.select('figure, div.fig, div.pair, div.box, table.t'):
        if x.find_parent(['figure']) is not None or (x.name == 'div' and x.find_parent('div', class_='pair') is not None):
            continue
        if x.name == 'table':
            if len(x.find_all('tr')) > 7:
                x['class'] = x.get('class', []) + ['long']
                continue            # long tables break between rows
        elif x.name == 'div' and 'box' in x.get('class', []) and est_mm(x, TEXT_MM) > 80:
            x['class'] = x.get('class', []) + ['brk']     # a long box may break
            continue
        n += 1
        x['data-fl'] = str(n)
    return n



def next_tag(t):
    """the element that follows t in reading order (its next sibling, or the next sibling of an ancestor)"""
    x = t
    while x is not None:
        n = x.next_sibling
        while n is not None and not isinstance(n, Tag):
            if str(n).strip():
                return None
            n = n.next_sibling
        if n is not None:
            return n
        x = x.parent
    return None



def first_tag(t):
    while isinstance(t, Tag) and t.name in ('section', 'div') and 'sec' in ' '.join(t.get('class', [])):
        kids = [k for k in t.children if isinstance(k, Tag) or str(k).strip()]
        if not kids or not isinstance(kids[0], Tag):
            return None
        t = kids[0]
    return t



def join_tables(root):
    """two tables with the same header one after the other (the app cut them into separate blocks) become one table"""
    for t in list(root.select('table.t')):
        if not t.parent:
            continue
        while True:
            n = next_tag(t)
            f = first_tag(n) if n is not None else None
            if f is None or f.name != 'table' or 't' not in f.get('class', []):
                break
            h1, h2 = t.find('thead'), f.find('thead')
            if h1 is None or h2 is None or h1.get_text() != h2.get_text():
                break
            tb = t.find('tbody') or t
            for tr in (f.find('tbody') or f).find_all('tr', recursive=False):
                tb.append(tr.extract())
            holder = f.parent
            f.decompose()
            while holder is not None and holder is not root and not holder.get_text(strip=True) and not holder.find(['img', 'svg']):
                up = holder.parent
                holder.decompose()
                holder = up



def tidy_labels(root):
    for lb in list(root.select('.lbt')):
        if lb.get_text(' ', strip=True).lower() in OBVIOUS:
            m = re.search(r'left:([\d.]+)%;top:([\d.]+)%', lb.get('style', ''))
            svg = lb.find_parent(class_='lbw').find('svg')
            if m and svg is not None:
                x, y = float(m.group(1)), float(m.group(2))
                for ln in svg.find_all('line'):
                    if abs(float(ln.get('x1', -99)) - x) < 0.6 and abs(float(ln.get('y1', -99)) - y) < 0.6:
                        ln.decompose()
            lb.decompose()



def tidy_boxes(root):
    """distinguishing rows: clue · · · → answer; a clinical picture of more than three parts or long parts is a list"""
    for r in root.select('.rs .r'):
        to = r.find(class_='to')
        pass      # clue | → answer in two columns, no dotted leader (owner: «what are those lines»)
    # clinical picture (owner, 29 Nov 2026: the chips and lists looked distorted): one layout for every card: the findings as one
    # line of text joined by «+», the answer under them after an arrow, all in black
    for eq in root.select('.eq'):
        kids = [k for k in eq.children if isinstance(k, Tag)]
        parts = [k for k in kids if 'c' in k.get('class', [])]
        ans = next((k for k in kids if 'ans' in k.get('class', [])), None)
        if not parts or ans is None:
            continue
        # one flowing line, «finding + finding + finding = answer» (owner, 29 Nov 2026: no line for each finding, no wasted space)
        line = ' <i>+</i> '.join('<span>%s</span>' % k.decode_contents().strip() for k in parts)
        eq.replace_with(BeautifulSoup('<p class="eqs">%s <i>=</i> <b>%s</b></p>' % (line, ans.decode_contents().strip()), 'html.parser'))



def img_ratio(src):
    """width / height of a picture file of assets/img"""
    try:
        from PIL import Image
        with Image.open(os.path.join(ROOT, 'content', 'img', os.path.basename(src))) as im:
            return im.width / im.height
    except Exception:
        return 1.4



def size_pictures(root):
    """every picture row is one height, as tall as the text width allows (at most PIC_MM).
    Pictures without label boxes (.fp > img) get their size too (owner, 1 Dec 2026: three of them came out wider than the page, cut off,
    and made Chrome shrink every page of the book to about 83 %)."""
    for fig in root.select('figure'):
        if 'fsplit' in fig.get('class', []):
            continue
        # one box per picture, in order: a labelled picture (.lbw) or a plain one (.fp > img); a figure may mix both
        # (owner's pictures of 3 Dec 2026: 2.4.1 has two plain photos and a labelled drawing)
        boxes = []
        for el in fig.select('.lbw, .fp'):
            if 'lbw' in el.get('class', []):
                boxes.append(el)
            elif el.find('img', recursive=False) is not None and el.select_one('.lbw') is None:
                el['class'] = el.get('class', []) + ['fpi']
                boxes.append(el)
        if not boxes:
            continue
        ars = []
        for b in boxes:
            m = re.search(r'aspect-ratio:(\d+)/(\d+)', b.get('style', ''))
            if m:
                ars.append(int(m.group(1)) / int(m.group(2)))
            elif b.find('img', recursive=False) is not None:
                ars.append(img_ratio(b.find('img', recursive=False).get('src', '')))
            else:
                ars.append(1.4)
        top = max([PIC_TALL.get(os.path.basename(i.get('src', '')), PIC_MM) for i in fig.select('img')] or [PIC_MM])
        h = min(top, (TEXT_MM - 4 * (len(boxes) - 1)) / sum(ars))
        for b, ar in zip(boxes, ars):
            b['style'] = 'width:%.1fmm;height:%.1fmm' % (h * ar, h)
        # a narrow picture row takes its caption beside it, so the row has no empty space on both sides
        # (owner, 3 Dec 2026: the single pictures sat in the middle of a wide white band)
        wide = h * sum(ars) + 4 * (len(boxes) - 1)
        cap = fig.find('figcaption', recursive=False)
        if cap is not None and wide <= TEXT_MM - 62:
            fig['class'] = fig.get('class', []) + ['fside']

