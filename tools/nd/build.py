"""The book's pages in the Obstetrics design (owner, 8 Dec 2026: «change text and design to the new Obstetrics design we made, keep
pictures and every chapter's colours, fix page size and empty spaces»).

The Obstetrics book is shown on A4 pages in its print design (obstetrics-master-review/tools/print): serif text in one column, numbered
section bars, boxes with a coloured title band, pictures one height per row with their caption, every chapter in its own colours.
This tool reads the Pediatrics topics (content/topics/<id>.html: <page sub="…"> main … <aside> side … </aside></page>), joins the
sections that the old page layout divided, and writes them in the markup of that design:
  chapter cover · topic title bar (number + title, subtitle) · sections «N.M.k Title» · the topic's Key numbers (table.numt of the side
  column) as a box at its end. The side column (Formula, Clue switch, Try it) stays the source of the Rapid Review, as before.
tools/nd/pages.js lays the pages out (tools/nd/paginate.js) and tools/nd/to_app.py makes them app pages (content/nd/).

Usage: python3 tools/nd/build.py [chapter numbers]   →  build/nd/pd.html   (no numbers = every chapter)
"""
import json, os, re, sys, html
from bs4 import BeautifulSoup, Tag
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _obs_helpers import (ROOT, IMG, tidy, join_tables, tidy_labels, tidy_boxes, size_pictures, mark_floats)  # noqa: E402

CONTENT = os.path.join(ROOT, 'content')
OUT = os.path.join(ROOT, 'build', 'nd')
CSS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'print.css'), encoding='utf-8').read()


def mix(hex_, other, t):
    a = [int(hex_[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(other[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join('%02x' % round(x + (y - x) * t) for x, y in zip(a, b))


def palette(c):
    """the chapter's colours (the same mix as build.py chapter_css) and the title-bar colours of the design (--tb, --tbl)"""
    w, k = '#ffffff', '#000000'
    v = {'--ch': c, '--ch-dark': mix(c, k, .45), '--ch-mid': mix(c, w, .35), '--ch-tint': mix(c, w, .88), '--ch-tint-2': mix(c, w, .95),
         '--ch-line': mix(c, w, .78), '--ch-line2': mix(c, w, .89), '--ch-wash': mix(c, w, .975)}
    v['--tb'], v['--tbl'] = c, v['--ch-tint']
    return ';'.join('%s:%s' % kv for kv in v.items())


# ---------------------------------------------------------------- Pediatrics blocks → the design's markup
def figure_of(photos, many):
    """div.photo (one) or div.photos (several) → figure.bf with its pictures in one row and one caption"""
    fps, caps = [], []
    for k, ph in enumerate(photos):
        img = ph.find('img')
        if img is None:
            continue
        src = img.get('src', '')
        letter = 'abcdefgh'[k] if many else ''
        fps.append('<div class="fp"><img alt="%s" src="%s">%s</div>' % (html.escape(img.get('alt', ''), quote=True), src,
                                                                       '<span class="fk">%s</span>' % letter if letter else ''))
        cap = ph.find(class_='cap')
        if cap is not None and cap.get_text(strip=True):
            caps.append(('(%s) ' % letter if letter else '') + cap.decode_contents().strip())
    if not fps:
        return None
    return BeautifulSoup('<figure class="bf"><div class="fps">%s</div><figcaption><span class="fn">Figure</span> %s</figcaption></figure>'
                         % (''.join(fps), ' '.join(caps)), 'html.parser').figure


def convert(el):
    """one top-level element of a page's main column, made ready for the design"""
    for ph in el.select('div.photos'):
        f = figure_of(ph.select('div.photo'), True)
        if f is not None:
            ph.replace_with(f)
    for ph in el.select('div.photo'):
        f = figure_of([ph], False)
        if f is not None:
            ph.replace_with(f)
    if el.name == 'div' and 'photos' in el.get('class', []):
        return figure_of(el.select('div.photo'), True)
    if el.name == 'div' and 'photo' in el.get('class', []):
        return figure_of([el], False)
    for b in el.select('div.box.mnem') + ([el] if el.name == 'div' and 'mnem' in el.get('class', []) else []):
        pass    # mnemonic boxes keep their class (own colour in the CSS below)
    if el.name == 'p' and 'lead' in el.get('class', []):
        el['class'] = ['lead']
    return el


def plain_div(x):
    """a wrapper with no meaning of its own: div.two (the old side-by-side layout) or a div with no class"""
    return isinstance(x, Tag) and x.name == 'div' and (not x.get('class') or x.get('class') == ['two'])


def flatten(el):
    """the design is one column: side-by-side blocks are stacked, so every paragraph, list and table can break between pages"""
    if plain_div(el):
        out = []
        for k in el.find_all(recursive=False):
            out += flatten(k)
        return out
    for d in el.find_all('div'):                     # inside a box: the same wrappers go
        if plain_div(d):
            d.unwrap()
    return [el]


def topic_blocks(tid):
    """the topic's sections, joined across the old pages: [(title or None, [elements])], and its Key numbers rows"""
    src = open(os.path.join(CONTENT, 'topics', tid + '.html'), encoding='utf-8').read()
    pages = re.findall(r'<page sub="(.*?)"( layout="mosaic")?>(.*?)</page>', src, re.S)
    secs, numbers = [], []
    for sub, mosaic, body in pages:
        main, _, side = body.partition('<aside>')
        for t in BeautifulSoup(side, 'html.parser').select('table.numt'):
            numbers += [str(r) for r in t.find_all('tr')]
        soup = BeautifulSoup(main, 'html.parser')
        for el in soup.find_all(recursive=False):
            if el.name == 'h2':
                secs.append([el.decode_contents().strip(), []])
                continue
            if not secs:
                secs.append([None, []])
            x = convert(el)
            if x is not None:
                secs[-1][1] += flatten(x)
    return secs, numbers


def topic_html(t, ch):
    secs, numbers = topic_blocks(t['id'])
    out, k = [], 0
    for title, els in secs:
        body = ''.join(str(e) for e in els)
        if title is None:
            out.append('<section class="sec cont">%s</section>' % body)
        else:
            k += 1
            # the title in its own span: h2 is a flex row (number tab + title), and the tap meanings the app adds inside it would
            # otherwise become separate flex items with the spaces around them lost
            out.append('<section class="sec"><h2><span class="sn">%s.%d</span><span class="ht">%s</span></h2>%s</section>' % (t['no'], k, title, body))
    if numbers:
        out.append('<section class="sec cont"><div class="box core knum"><div class="bh">Key numbers</div>'
                   '<table class="t kn"><tbody>%s</tbody></table></div></section>' % ''.join(numbers))
    soup = BeautifulSoup('<div class="tb">%s</div>' % ''.join(out), 'html.parser')
    root = soup.select_one('.tb')
    for tr in root.select('table.kn tr'):           # Key numbers: value | meaning
        tds = tr.find_all('td')
        if tds:
            tds[0]['class'] = ['hl']
    tidy(root, ch)
    join_tables(root)
    tidy_labels(root)
    tidy_boxes(root)
    size_pictures(root)
    for n, fn in enumerate(root.select('figure figcaption .fn'), 1):
        fn.string = 'Figure %s.%d' % (t['no'], n)
    return root


def build(chs):
    book = json.load(open(os.path.join(CONTENT, 'book.json'), encoding='utf-8'))
    out, fl = [], 0
    logo = IMG + 'v2_logo.webp'
    for ch in book['chapters']:
        if ch.get('edition', 1) != 1 or (chs and ch['no'] not in chs):
            continue
        tps = [t for t in ch['topics'] if os.path.exists(os.path.join(CONTENT, 'topics', t['id'] + '.html'))]
        if not tps:
            continue
        name = re.sub(r'<[^>]+>', '', ch['title'])
        h = ['<section class="chap c%d" style="%s" data-head="Chapter %d · %s">' % (ch['no'], palette(ch['color']), ch['no'], html.escape(name))]
        pic = 'chcover_%d.jpg' % ch['no']
        many = len(tps) > 5
        cpic = ('<div class="cpic"><img src="%s%s" alt=""></div>' % (IMG, pic) if os.path.exists(os.path.join(CONTENT, 'img', pic))
                else '<div class="cpic cnum"><b>%d</b></div>' % ch['no'])
        h.append('<section class="cov"%s><div class="ctop"><img src="%s" alt=""><div><b>%s Master Review</b><span>%s · %s</span></div></div>'
                 '<div class="cno">Chapter %d</div><h1>%s</h1>%s<div class="cin"><h3>In this chapter</h3><ol>%s</ol></div>'
                 '<div class="cbot"><span>%s Master Review</span><span>Chapter %d</span></div></section>' % (
                     ' style="--cc:2"' if many else '', logo, book['subject'], book['series'], book['edition'], ch['no'], html.escape(name), cpic,
                     ''.join('<li data-t="%s"><i>%s</i><span>%s<small>%s</small></span><em data-pg="%s"></em></li>' % (
                         t['no'], t['no'], re.sub(r'<[^>]+>', '', t['title']), '' if many else html.escape(re.sub(r'<[^>]+>', '', t.get('sub', ''))), t['no'])
                         for t in tps), book['subject'], ch['no']))
        for t in tps:
            root = topic_html(t, ch['no'])
            fl = mark_floats(root, fl)
            title = re.sub(r'<[^>]+>', '', t['title'])
            h.append('<article class="topic" data-id="%s"><div class="tt"><span>%s</span><b>%s</b></div><div class="tsub">%s</div>%s</article>' % (
                t['id'], t['no'], html.escape(title), html.escape(re.sub(r'<[^>]+>', '', t.get('sub', ''))), root.decode_contents()))
        h.append('</section>')
        out.append(''.join(h))
    doc = ('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Pediatric Master Review · pages</title><style>%s\n%s</style></head>'
           '<body>%s</body></html>' % (CSS, EXTRA_CSS, ''.join(out)))
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, 'pd.html')
    open(p, 'w', encoding='utf-8').write(doc)
    print(p)


# the Pediatrics blocks the Obstetrics design did not have
EXTRA_CSS = r"""
/* opening paragraph of a topic */
p.lead{font-size:11pt}
/* numbered steps */
ol.steps{padding-left:6.5mm}
ol.steps>li{margin-bottom:2pt}
ol.steps>li::marker{font:800 9.6pt Inter,'Cairo',sans-serif;color:var(--tb)}
/* mnemonic: each letter in a small tile of the chapter colour */
.box.mnem{--bc:#b7791f}
.mnl{display:flex;flex-wrap:wrap;gap:1.6mm 3.2mm;margin:1mm 3.2mm 0!important;font:600 9.6pt/1.3 Inter,'Cairo',sans-serif}
.mnl>span{display:inline-flex;align-items:center;gap:1.4mm}
.mnl>span>i{font-style:normal;font-weight:800;color:#fff;background:var(--tb);border-radius:1mm;min-width:5mm;height:5mm;display:inline-grid;place-items:center;padding:0 1mm}
/* Key numbers of a topic: value | meaning */
.box.knum table.t{margin:0 0 1mm!important}
.box.knum td.hl{white-space:nowrap;width:30%}
.box.knum td small{font-size:.85em;color:#57534e}
/* a chapter without its picture: the chapter number in its colours */
.cov .cpic.cnum{display:grid;place-items:center;background:linear-gradient(135deg,var(--ch-tint) 0,var(--ch-tint-2) 100%)}
.cov .cpic.cnum b{font:800 90pt/1 Inter,sans-serif;color:transparent;-webkit-text-stroke:2pt var(--ch)}
/* the chapter pictures of this book are wide panels: shown whole */
.cov .cpic{flex:none;min-height:0;background:none}
.cov .cpic img{height:auto;object-fit:contain}
.cov .cpic.cnum{flex:1;min-height:70mm}
.dose{font-size:inherit}
"""

if __name__ == '__main__':
    build([int(x) for x in sys.argv[1:]])
