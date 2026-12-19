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
import abbr
ABTEXT = []
from _obs_helpers import (ROOT, IMG, tidy, join_tables, tidy_labels, tidy_boxes, size_pictures, mark_floats, img_ratio)  # noqa: E402

CONTENT = os.path.join(ROOT, 'content')
OUT = os.path.join(ROOT, 'build', 'nd')
CSS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'print.css'), encoding='utf-8').read()
# the Medicine book's page (owner, 10 Dec 2026), loaded last so it wins over print.css and EXTRA_CSS
LOOK_CSS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'print_look.css'), encoding='utf-8').read()
MED_CSS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'med.css'), encoding='utf-8').read()
# PRINT=1: the A4 print book (owner, 12 Dec 2026: «pdf print for obstetric, surgery, pediatric and medicine without OSCE, about 200 pages,
# and a small OSCE book»): the Obstetrics print design as it is (no med.css), each chapter opened by a slim band instead of a cover page,
# written to build/nd/pd_print.html (tools/nd/print.js makes the PDF). PART=main leaves out the OSCE chapter (15), PART=osce keeps only it,
# numbered OSCE_NO as a chapter of the OSCE book.
PRINT = bool(os.environ.get('PRINT'))
PART = os.environ.get('PART', '')
OSCE_CH = [14]
OSCE_NO = int(os.environ.get('OSCE_NO', '0') or 0)
# owner, 12 Dec 2026 (print book): the chapters in this order, plain names (no «& Hepatology», «Respiratory System»), Genetics and
# Neonatology inside General Pediatrics, no drugs chapter. [new title, app chapters whose topics it holds, app chapter of its cover picture]
PRINT_PLAN = [('Cardiology', [8]), ('Pulmonology', [7]), ('Nephrology', [10]), ('Gastroenterology', [6]), ('Neurology', [11]),
              ('Infectious Diseases', [5]), ('Endocrinology', [12]), ('Hematology', [9]), ('Rheumatology', [13]),
              ('General Pediatrics', [1, 2, 4, 3]),
              ('Clinical Examination & OSCE', [14])]   # owner, 19 Dec 2026: «bring back the OSCE to the pediatric book»
# owner, 12 Dec 2026: «some pictures look very AI, especially the cyanotic child: better to remove them»; solid-tumours_wilms_ct.jpg is
# the raccoon-eyes photo again, not a CT (print only; the app keeps its pictures until the owner decides)
PRINT_DROP = {'cyanotic_central_cyanosis.jpg', 'cyanotic_squatting.jpg', 'cyanotic_polycythaemia.jpg', 'solid-tumours_wilms_ct.jpg',
              'ftt_constitutional.jpg', 'haemolytic_thal_face.jpg', 'upper-airway_tripod.jpg', 'solid-tumours_burkitt_jaw.jpg'}
# owner, 19 Dec 2026: «In pediatric book there are a lot of AI pictures, some of them are not matching what the description says and some of
# them are wrong, we either remove them or put correct medical pictures»: every AI-made photo of a patient or an AI-drawn diagram is left out
# of the print book (real X-rays, ultrasound, microscopy, endoscopy and the CDC heart drawings stay)
PRINT_DROP |= {'cardio-basics_down.jpg', 'cardio-basics_normal_heart.jpg', 'acyanotic_vsd_heart.jpg', 'acyanotic_asd_heart.jpg', 'acyanotic_pda_heart.jpg', 'rheumatic_arthritis.jpg', 'rheumatic_erythema_marginatum.jpg', 'rheumatic_nodules.jpg', 'rheumatic_chorea.jpg', 'endocarditis_splinter.jpg', 'endocarditis_osler.jpg', 'endocarditis_janeway.jpg', 'endocarditis_roth.jpg', 'bronchiolitis_indrawing.jpg', 'bronchiolitis_clubbing.jpg', 'asthma_spacer.jpg', 'gastroenteritis_sunken_eyes.jpg', 'gastroenteritis_skin_pinch.jpg', 'gastroenteritis_ors.jpg', 'gastroenteritis_ors_spoon.jpg', 'chronic-diarrhoea_coeliac.jpg', 'chronic-diarrhoea_dh.jpg', 'chronic-diarrhoea_aphthous.jpg', 'chronic-diarrhoea_erythema_nodosum.jpg', 'vomiting_olive_mass.jpg', 'abdomen_redcurrant_stool.jpg', 'liver_palmar_erythema.jpg', 'liver_spider_naevi.jpg', 'liver_ascites.jpg', 'liver_kf_ring.jpg', 'inf_film.jpg', 'inf_rdt.jpg', 'inf_glass.jpg', 'inf_koplik.jpg', 'inf_measles.jpg', 'inf_varicella.jpg', 'inf_scarlet.jpg', 'inf_slapped.jpg', 'inf_hfmd.jpg', 'inf_tb_primary.jpg', 'inf_mantoux.jpg', 'inf_thrush.jpg', 'inf_kala_spleen.jpg', 'inf_diphtheria.jpg', 'inf_pertussis.jpg', 'anaemia_conjunctival_pallor.jpg', 'anaemia_angular_stomatitis.jpg', 'sickle_dactylitis.jpg', 'haemolytic_hepatosplenomegaly.jpg', 'bleeding_petechiae.jpg', 'bleeding_wet_purpura.jpg', 'bleeding_ecchymoses.jpg', 'bleeding_haemarthrosis.jpg', 'bleeding_purpura_fulminans.jpg', 'leukaemia_gum_hypertrophy.jpg', 'leukaemia_auer_rod.jpg', 'solid-tumours_reed_sternberg.jpg', 'solid-tumours_raccoon_eyes.jpg', 'solid-tumours_blueberry_muffin.jpg', 'solid-tumours_leukocoria.jpg', 'growth_length.jpg', 'growth_achondroplasia.jpg', 'growth_hydrocephalus.jpg', 'growth_muac.jpg', 'dev_moro.jpg', 'dev_atnr.jpg', 'dev_parachute.jpg', 'ftt_marasmus.jpg', 'feed_attach.jpg', 'sam_kwash.jpg', 'sam_oedema.jpg', 'sam_rutf.jpg', 'rickets_legs.jpg', 'micro_bitot.jpg', 'micro_acro.jpg', 'micro_angular.jpg', 'osce-growth_ofc.jpg', 'osce-neuro_gowers.jpg', 'osce-neuro_duchenne.jpg', 'osce-neuro_scissoring.jpg', 'osce-newborn_ortolani.jpg', 'osce-newborn_cephalhaematoma.jpg', 'osce-newborn_erb.jpg', 'osce-newborn_bagmask.jpg'}
# the same X-rays with the cartoon overlay (boot, egg, snowman, church) cut off: content/img/<name>_print.jpg
PRINT_CROP = {'cyanotic_boot_xray.jpg', 'cyanotic_egg_xray.jpg', 'cyanotic_snowman_xray.jpg', 'upper-airway_steeple.jpg'}
XREF = {}           # app topic number → print topic number (cross-references such as «(8.5)» in the text)
SLIM_CSS = r"""
.pg>h2{font-size:11.8pt!important;line-height:1.2!important}.pg>h2 .sn{padding:1mm 4.2mm 1mm 2.4mm!important}
.pg>.box .bh{margin-bottom:1.2mm}
.pg>h2{margin:4.6mm 0 1.8mm!important}
.pg>table.t{margin:2mm 0 3.2mm!important}
.pg>table.t td{padding:calc(1.25mm + .2mm*var(--lx,0) + .3mm*var(--px,0)) 2.4mm!important}
.pg>table.t th{padding:calc(1.35mm + .15mm*var(--lx,0) + .2mm*var(--px,0)) 2.4mm!important}
.pg>.box{margin:2.8mm 0 3.2mm!important}
.pg>figure,.pg>.fig{margin:2.8mm 0 3.6mm!important}
.pg>ul>li,.pg>ol>li{margin-bottom:calc(1.4pt + .4pt*var(--lx,0) + .6pt*var(--px,0))!important}
td ul.b li{margin-bottom:.8pt}
ul.b.c2{columns:2;column-gap:7mm}ul.b.c2>li{break-inside:avoid}

body{font-size:10.4pt}  /* print text as in the Surgery and Medicine print books (owner, 12 Dec 2026: ≤ 250 pages) */
.pg>p{font-size:calc(10.4pt*(1 + .022*var(--lx,0)))!important;line-height:calc(1.47 + .03*var(--lx,0) + .04*var(--px,0))!important}
.pg>ul,.pg>ol{font-size:calc(10.4pt*(1 + .022*var(--lx,0)))!important;line-height:calc(1.47 + .03*var(--lx,0) + .04*var(--px,0))!important}
.pg>table.t{font-size:calc(9.5pt*(1 + .022*var(--lx,0)))!important}
.pg>.box{font-size:calc(10pt*(1 + .022*var(--lx,0)))!important;line-height:calc(1.45 + .03*var(--lx,0) + .04*var(--px,0))!important}
.cov.slim{height:auto;display:block;margin:0 0 4.4mm}
.cov.slim .chb{display:flex;align-items:center;gap:3.4mm;padding:0 0 2mm;border-bottom:1.6pt solid var(--tb)}
.cov.slim .cno{flex:none;margin:0;padding:1.4mm 3mm;border-radius:1.4mm;background:var(--tb);color:#fff;font:800 8pt/1 Inter,sans-serif;letter-spacing:.18em;text-transform:uppercase}
.cov.slim h1{flex:1;margin:0;font:800 17pt/1.15 Inter,'Cairo',sans-serif;color:var(--ch-dark)}
.cov.slim .cpt{flex:none;font:700 7.4pt Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
"""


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
    if PRINT:   # the Surgery print look (owner, 18 Dec 2026: «make the Pediatrics print book the same way»): one navy scheme, each
        v.update(PRINT_PAL)   # chapter its own LIGHT colour on the title tabs, bars and table grid (tools/print/build.py light())
        v['--tb'], v['--tbl'], v['--tbline'] = light(c)
    return ';'.join('%s:%s' % kv for kv in v.items())


PRINT_PAL = {'--ch': '#1f3a5f', '--ch-dark': '#14263f', '--ch-mid': '#4a6a92', '--ch-tint': '#e6ecf4', '--ch-tint-2': '#f3f6fa',
             '--ch-line': '#c9d5e4', '--ch-line2': '#dfe6ef'}


def light(col):
    import colorsys
    r, g, b = [int(col[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if 0.78 < h < 0.97:            # purple running into pink: kept on the blue side of purple
        h = 0.74

    def mk(L, S):
        return '#' + ''.join('%02x' % round(x * 255) for x in colorsys.hls_to_rgb(h, L, S))
    return mk(0.56, min(0.6, max(0.42, s))), mk(0.935, 0.55), mk(0.76, 0.3)


# ---------------------------------------------------------------- Pediatrics blocks → the design's markup
def figure_of(photos, many):
    """div.photo (one) or div.photos (several) → figure.bf with its pictures in one row and one caption"""
    fps, caps = [], []
    if PRINT:
        photos = [ph for ph in photos if ph.find('img') is not None and os.path.basename(ph.find('img').get('src', '')) not in PRINT_DROP]
        many = many and len(photos) > 1
    for k, ph in enumerate(photos):
        img = ph.find('img')
        if img is None:
            continue
        src = img.get('src', '')
        if PRINT and os.path.basename(src) in PRINT_CROP:          # the real X-ray without its cartoon overlay
            src = src[:-4] + '_print.jpg'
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
    if el.name == 'div' and 'photos' in el.get('class', []):      # a row of pictures standing alone (before its pictures are converted)
        return figure_of(el.select('div.photo'), True)
    if el.name == 'div' and 'photo' in el.get('class', []):
        return figure_of([el], False)
    for ph in el.select('div.photos'):
        f = figure_of(ph.select('div.photo'), True)
        if f is not None:
            ph.replace_with(f)
        elif PRINT:
            ph.decompose()          # every picture of the row was left out of the print book
    for ph in el.select('div.photo'):
        f = figure_of([ph], False)
        if f is not None:
            ph.replace_with(f)
        elif PRINT:
            ph.decompose()
    for b in el.select('div.box.mnem') + ([el] if el.name == 'div' and 'mnem' in el.get('class', []) else []):
        pass    # mnemonic boxes keep their class (own colour in the CSS below)
    if el.name == 'p' and 'lead' in el.get('class', []):
        el['class'] = ['lead']
    return el


def plain_div(x):
    """a wrapper with no meaning of its own: div.two (the old side-by-side layout) or a div with no class"""
    return isinstance(x, Tag) and x.name == 'div' and (not x.get('class') or x.get('class') == ['two'])


def is_fig(x):
    return isinstance(x, Tag) and x.name == 'figure'


def textlike(x):
    return isinstance(x, Tag) and (x.name in ('p', 'ul', 'ol', 'table') or (x.name == 'div' and ('box' in x.get('class', []) or 'fig' in x.get('class', []))))


def ncols(t):
    tr = t.find('tr')
    return sum(int(c.get('colspan', 1)) for c in tr.find_all(['th', 'td'], recursive=False)) if tr else 0


def pairable(text):
    """text that can stand beside a picture: no table of four or more columns (it needs the full width); in print no table at all
    (owner, 12 Dec 2026: a table beside a picture went on under it at another width: «very unorganized»)"""
    for x in text:
        if PRINT and (x.name == 'table' or x.find('table') is not None):
            return False
        for t in ([x] if x.name == 'table' else []) + x.find_all('table'):
            if ncols(t) >= 4:
                return False
    return True


def make_pair(text, pics):
    """a picture beside its text (owner, 8 Dec 2026: «picture positioned in bad way and disorganized»): the old book showed most
    pictures beside the table or list they illustrate; here the text keeps the width on the left and the picture with its caption
    stands in a column on the right. tools/nd/paginate.js may continue the text on the next page at full width."""
    pr = BeautifulSoup('<div class="pr"><div class="prt"></div><div class="prp"></div></div>', 'html.parser').div
    prt, prp = pr.find_all('div', recursive=False)
    for e in text:
        prt.append(e.extract() if e.parent is not None else e)
    for f in pics:
        prp.append(f.extract() if f.parent is not None else f)
    return pr


def pair_of(two):
    """div.two holding a picture (one or two) and text → a pair; None when it is something else"""
    pics, text = [], []
    for k in two.find_all(recursive=False):
        kids = k.find_all(recursive=False)
        if is_fig(k):
            pics.append(k)
        elif plain_div(k) and kids and all(is_fig(c) for c in kids):
            pics += kids
        else:
            text += flatten(k)
    if not pics or not text or sum(len(f.select('.fp')) for f in pics) > 2 or not pairable(text):
        return None
    return make_pair(text, pics)


def flatten(el):
    """the design is one column: side-by-side blocks are stacked, so every paragraph, list and table can break between pages;
    a picture that stood beside its text stays beside it (pair_of)"""
    if plain_div(el) and 'two' in el.get('class', []) and el.find('figure'):
        pr = pair_of(el)
        if pr is not None:
            return [pr]
    if plain_div(el):
        out = []
        for k in el.find_all(recursive=False):
            out += flatten(k)
        return out
    for d in el.find_all('div'):                     # inside a box: the same wrappers go
        if plain_div(d):
            d.unwrap()
    return [el]


XLOG = []


def xref(src, tid):
    """«(8.5)», «see 5.6 and 5.9», «(portal hypertension, 6.7)»: app topic numbers in the text become the print numbers"""
    def rep(m):
        old = m.group(2)
        if old not in XREF:
            XLOG.append((tid, m.group(0), 'kept'))
            return m.group(0)
        XLOG.append((tid, m.group(0), XREF[old]))
        return m.group(1) + XREF[old]
    return re.sub(r'((?:\(|\(see |, |see |and |or |is in )\s?)(\d{1,2}\.\d{1,2})(?=\)|,|;| and | or )', rep, src)


def group_figures(root):
    """print (owner, 12 Dec 2026: pictures one under another, each in its own row, «disorganised together in pages»): single pictures
    that follow one another become one figure, side by side (a), (b), (c), at most 3 in a row; a picture between two parts of one table
    goes after the table, so the table stays one"""
    def single(f):
        return is_fig(f) and len(f.select('.fp')) == 1 and f.select_one('.fk') is None and f.find('img') is not None
    for f in list(root.find_all('figure')):
        a, b = f.find_previous_sibling(), f.find_next_sibling()
        if a is not None and b is not None and a.name == 'table' and b.name == 'table' and ncols(a) == ncols(b):
            b.insert_after(f.extract())
    for sec in root.find_all('section'):
        kids = [k for k in sec.children if isinstance(k, Tag)]
        runs, cur = [], []
        for k in kids:
            if single(k): cur.append(k)
            else:
                if len(cur) > 1: runs.append(cur)
                cur = []
        if len(cur) > 1: runs.append(cur)
        for run in runs:
            n = len(run)
            sizes = [n] if n <= 3 else ([2, 2] if n == 4 else [3] * (n // 3) + ([n % 3] if n % 3 else []))
            if n > 4 and n % 3 == 1: sizes[-2:] = [2, 2]
            k = 0
            for sz in sizes:
                grp = run[k:k + sz]; k += sz
                if len(grp) == 1: continue
                first = grp[0]
                fps, caps = first.select_one('.fps'), []
                for j, f in enumerate(grp):
                    fp = f.select_one('.fp')
                    tag = root.new_tag('span', attrs={'class': 'fk'}); tag.string = 'abcdefgh'[j]
                    fp.append(tag)
                    cap = f.find('figcaption')
                    txt = ''.join(str(c) for c in cap.contents if not (isinstance(c, Tag) and 'fn' in c.get('class', []))).strip() if cap else ''
                    caps.append('(%s) %s' % ('abcdefgh'[j], txt))
                    if j: fps.append(fp.extract()); f.decompose()
                cap = first.find('figcaption')
                cap.clear()
                fn = root.new_tag('span', attrs={'class': 'fn'}); fn.string = 'Figure'
                cap.append(fn); cap.append(BeautifulSoup(' ' + ' '.join(caps), 'html.parser'))


def topic_blocks(tid):
    """the topic's sections, joined across the old pages: [(title or None, [elements])], and its Key numbers rows"""
    short = os.path.join(CONTENT, 'print', 'short', tid + '.html')     # print-only short text (owner, 12 Dec 2026: print ≤ 250 pages)
    src = open(short if PRINT and os.path.exists(short) else os.path.join(CONTENT, 'topics', tid + '.html'), encoding='utf-8').read()
    if XREF:
        src = xref(src, tid)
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
    for sec in secs:
        sec[1] = pair_lone(sec[1])
    return secs, numbers


def cols2(root):
    """print: a list of 4 or more short items is set in two columns (owner, 12 Dec 2026: ≤ 250 pages; nothing is cut)"""
    for ul in root.select('ul.b'):
        lis = ul.find_all('li', recursive=False)
        if len(lis) < 4 or any(li.find(['ul', 'ol', 'table', 'img']) for li in lis): continue
        td = ul.find_parent('td')
        if td is not None:
            tr = td.find_parent('tr')
            if tr is None: continue
            if len(tr.find_all(['td', 'th'], recursive=False)) > 2:       # narrow cell: short items run on in one line, joined by ·
                if all(len(li.get_text(' ', strip=True)) <= 32 for li in lis):
                    span = root.new_tag('span', attrs={'class': 'run'})
                    for k, li in enumerate(lis):
                        if k: span.append(' · ')
                        for c in list(li.contents): span.append(c)
                    ul.replace_with(span)
                continue
            lim = 38
        else:
            if ul.find_parent(class_='two') is not None: lim = 0
            else: lim = 54
        if all(len(li.get_text(' ', strip=True)) <= lim for li in lis):
            ul['class'] = ul.get('class', []) + ['c2']


def pair_lone(els):
    """a single picture standing alone between blocks goes beside the text before it (or after it), as in the old book; a row of
    several pictures and a wide picture keep the full width"""
    out = list(els)
    k = 0
    while k < len(out):
        f = out[k]
        if is_fig(f) and len(f.select('.fp')) == 1 and f.find('img') is not None and img_ratio(f.find('img').get('src', '')) < 1.9:
            if k > 0 and textlike(out[k - 1]) and pairable([out[k - 1]]):
                out[k - 1:k + 1] = [make_pair([out[k - 1]], [f])]
                continue
            if k + 1 < len(out) and textlike(out[k + 1]) and pairable([out[k + 1]]):
                out[k:k + 2] = [make_pair([out[k + 1]], [f])]
        k += 1
    return out


PW, PH, PH2 = 60.0, 74.0, 52.0      # the picture column of a pair: at most 60 mm wide, a picture at most 74 mm high (52 mm when two)


def size_pairs(root):
    """pictures of a pair fill their column (size_pictures sized them for a full-width row)"""
    for pr in root.select('div.pr'):
        boxes = [b for b in pr.select('.prp .fp, .prp .lbw') if b.find_parent(class_='lbw') is None and (b.find('img', recursive=False) is not None or 'lbw' in b.get('class', []))]
        if not boxes:
            continue
        for f in pr.select('.prp figure'):
            f['class'] = [c for c in f.get('class', []) if c != 'fside']
        hmax = PH if len(boxes) == 1 else PH2
        wmax = 0
        for b in boxes:
            m = re.search(r'width:([\d.]+)mm;height:([\d.]+)mm', b.get('style', ''))
            ar = float(m.group(1)) / float(m.group(2)) if m else 1.4
            w = min(PW, hmax * ar)
            b['style'] = 'width:%.1fmm;height:%.1fmm' % (w, w / ar)
            wmax = max(wmax, w)
        pr['style'] = '--pw:%.1fmm' % max(wmax, 46)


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
    if PRINT:
        group_figures(root)
    join_tables(root)
    tidy_labels(root)
    tidy_boxes(root)
    size_pictures(root)
    size_pairs(root)
    for n, fn in enumerate(root.select('figure figcaption .fn'), 1):
        fn.string = 'Figure %s.%d' % (t['no'], n)
    return root


def build(chs):
    book = json.load(open(os.path.join(CONTENT, 'book.json'), encoding='utf-8'))
    out, fl = [], 0
    logo = IMG + 'v2_logo.webp'
    part, parts = None, {}
    for c in book['chapters']:
        if c.get('part'):
            part = c['part']
        parts[c['no']] = part
    chapters = book['chapters']
    if PRINT and PART != 'osce':
        byno = {c['no']: c for c in book['chapters']}
        chapters = []
        for n, (title, olds) in enumerate(PRINT_PLAN, 1):
            tps = [t for o in olds for t in byno[o]['topics']]
            new = []
            for k, t in enumerate(tps, 1):
                XREF[t['no']] = '%d.%d' % (n, k)
                new.append(dict(t, no='%d.%d' % (n, k)))
            chapters.append(dict(byno[olds[0]], no=n, title=title, topics=new, cover=olds[0], part=None, poster=None))
    for ch in chapters:
        if ch.get('edition', 1) != 1 or (chs and ch['no'] not in chs):
            continue
        if (PART == 'main' and ch['no'] in OSCE_CH) or (PART == 'osce' and ch['no'] not in OSCE_CH):
            continue
        if PART == 'osce' and OSCE_NO:            # the topics are numbered as a chapter of the OSCE book
            ch = dict(ch, no=OSCE_NO, title='Pediatrics', topics=[dict(t, no='%d.%s' % (OSCE_NO, t['no'].split('.', 1)[1])) for t in ch['topics']])
        tps = [t for t in ch['topics'] if os.path.exists(os.path.join(CONTENT, 'topics', t['id'] + '.html'))]
        if not tps:
            continue
        name = re.sub(r'<[^>]+>', '', ch['title'])
        h = ['<section class="chap c%d" style="%s" data-head="Chapter %d · %s">' % (ch['no'], palette(ch['color']), ch['no'], html.escape(name))]
        pic = 'chcover_%d.jpg' % ch.get('cover', ch['no'])
        many = len(tps) > 5
        poster = ch.get('poster') and os.path.exists(os.path.join(CONTENT, 'img', ch['poster']))   # the owner's poster opens the chapter (build.py)
        cpic = ('<div class="cpic"><img src="%s%s" alt=""></div>' % (IMG, pic) if os.path.exists(os.path.join(CONTENT, 'img', pic))
                else '<div class="cpic cnum"><b>%d</b></div>' % ch['no'])
        if PRINT and (PART == 'osce' or poster):     # owner, 12 Dec 2026: the main print book keeps the app's chapter covers
            h.append('<section class="cov slim"><div class="chb"><span class="cno">Chapter %d</span><h1>%s</h1><span class="cpt">%s</span></div></section>' % (
                ch['no'], html.escape(name), html.escape('From Pediatric Master Review' if PART == 'osce' else (parts.get(ch['no']) or ''))))
        elif not poster:
          h.append('<section class="cov"%s><div class="ctop"><img src="%s" alt=""><div><b>%s Master Review</b><span>%s · %s</span></div></div>'
                 '<div class="cno">Chapter %d</div><h1>%s</h1>%s<div class="cin"><h3>In this chapter</h3><ol>%s</ol></div>'
                 '<div class="cbot"><span>%s Master Review</span><span>Chapter %d</span></div></section>' % (
                     ' style="--cc:2"' if many else '', logo, book['subject'], ('Student Master Review Series' if PRINT else book['series']), book['edition'], ch['no'], html.escape(name), cpic,
                     ''.join('<li data-t="%s"><i>%s</i><span>%s<small>%s</small></span><em data-pg="%s"></em></li>' % (
                         t['no'], t['no'], re.sub(r'<[^>]+>', '', t['title']), '' if many else html.escape(re.sub(r'<[^>]+>', '', t.get('sub', ''))), t['no'])
                         for t in tps), book['subject'], ch['no']))
        for t in tps:
            root = topic_html(t, ch['no'])
            fl = mark_floats(root, fl)
            if PRINT: cols2(root)
            title = re.sub(r'<[^>]+>', '', t['title'])
            h.append('<article class="topic" data-id="%s"><div class="tt"><span>%s</span><b>%s</b></div><div class="tsub">%s</div>%s</article>' % (
                t['id'], t['no'], html.escape(title), html.escape(re.sub(r'<[^>]+>', '', t.get('sub', ''))), root.decode_contents()))
        h.append('</section>')
        if PRINT and PART != 'osce':   # abbreviations written in full at their first use in each chapter (tools/nd/abbr.py)
            sp = BeautifulSoup(''.join(h), 'html.parser')
            abbr.expand_first(sp)
            ABTEXT.append(' '.join(a.get_text(' ') for a in sp.select('article.topic')))
            out.append(str(sp))
        else:
            out.append(''.join(h))
    doc = ('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Pediatric Master Review · pages</title><style>%s\n%s</style></head>'
           '<body>%s</body></html>' % (CSS, EXTRA_CSS + '\n' + (SLIM_CSS + '\n' + LOOK_CSS if PRINT else MED_CSS), ''.join(out)))
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, ('pd_print%s.html' % ('_osce' if PART == 'osce' else '')) if PRINT else 'pd.html')
    open(p, 'w', encoding='utf-8').write(doc)
    if ABTEXT:
        json.dump(abbr.used('\n'.join(ABTEXT)), open(os.path.join(OUT, 'abbr.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    if XLOG:
        json.dump(XLOG, open(os.path.join(OUT, 'xref.json'), 'w'), indent=0, ensure_ascii=False)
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
/* a table inside a box keeps the box's side margins (it ran 3 mm past the box and the page) */
.box>table.t{width:calc(100% - 6.4mm)}
/* a picture beside its text (make_pair): text on the left at the page's text size, the picture with its caption in a column on the right */
.pr{display:grid;grid-template-columns:minmax(0,1fr) var(--pw,56mm);gap:5.5mm;align-items:center;margin:3.4mm 0 4.6mm}
.pr>.prt{min-width:0}
.pr>.prt table.t{width:100%}
.pr>.prt table.t th.nw{white-space:normal}
.pr>.prp{display:flex;flex-direction:column;gap:3.5mm;align-items:stretch}
.pr>.prp>figure{margin:0!important}
.pr>.prp figure .fps{flex-direction:column;align-items:center;gap:2.5mm}
.pr>.prp figure figcaption{margin:2mm 0 0;max-width:none;text-align:left;font-size:8.7pt;line-height:1.4}
.pg>.pr>.prt>p{font-size:calc(10.8pt*(1 + .022*var(--lx,0)))!important;line-height:calc(1.52 + .03*var(--lx,0) + .04*var(--px,0))!important;margin:0 0 calc(5.5pt + .6pt*var(--lx,0) + .8pt*var(--px,0))!important}
.pg>.pr>.prt>ul,.pg>.pr>.prt>ol{font-size:calc(10.8pt*(1 + .022*var(--lx,0)));line-height:calc(1.52 + .03*var(--lx,0) + .04*var(--px,0));margin:0 0 5.5pt}
.pg>.pr>.prt>ul>li,.pg>.pr>.prt>ol>li{margin-bottom:calc(2pt + .4pt*var(--lx,0) + .6pt*var(--px,0))!important}
.pg>.pr>.prt>table.t{font-size:calc(9.7pt*(1 + .022*var(--lx,0)))!important;line-height:calc(1.45 + .03*var(--lx,0) + .04*var(--px,0))!important;margin:2.4mm 0 4mm!important}
.pg>.pr>.prt>table.t td{padding:calc(1.6mm + .2mm*var(--lx,0) + .3mm*var(--px,0)) 2.4mm!important}
.pg>.pr>.prt>table.t th{padding:calc(1.7mm + .15mm*var(--lx,0) + .2mm*var(--px,0)) 2.4mm!important}
.pg>.pr>.prt>.box{font-size:calc(10.3pt*(1 + .022*var(--lx,0)))!important;line-height:calc(1.5 + .03*var(--lx,0) + .04*var(--px,0))!important;margin:3.4mm 0 4mm!important}
.pg>.pr>.prt>.box>p,.pg>.pr>.prt>.box>ul>li,.pg>.pr>.prt>.box>ol>li{margin-bottom:calc(1.6mm + .2mm*var(--lx,0) + .3mm*var(--px,0))}
.pg>.pr>.prt>.fig{margin:0!important}
.pg>.pr>.prt>:first-child{margin-top:0!important}
.pg>.pr>.prt>:last-child{margin-bottom:0!important}
.pg>.pr{margin:3.4mm 0 4.6mm!important}
/* a pair whose text goes on under it at the full width (tools/nd/paginate.js fitPair): the two parts join, the text ends at the pair's foot */
.pg>.pr.prc{margin-bottom:0!important}
.pg>.pr>.prt>table.t:last-child,.pg>.pr>.prt>.box:last-child{margin-bottom:0!important}
.pg>.pr>.prt>table.t:first-child,.pg>.pr>.prt>.box:first-child{margin-top:0!important}
.pr.prc>.prt{align-self:end}
.pg>.pr.prc+ul,.pg>.pr.prc+ol{margin-top:calc(2pt + .6pt*var(--px,0))!important}
.pg>.pr.prc+p,.pg>.pr.prc+.box{margin-top:2.4mm!important}
.pg>.pr.prc+table.t.wrapB{margin-top:0!important;border-top:0!important}
table.t.wrapA tr:last-child td{border-bottom:.55pt solid #a9bccf!important}
table.t.wrapB tr:first-child td{border-top:0!important}
table.t.wrapB{table-layout:auto}
/* two pictures of a pair side by side (when the text is short for them one under the other) */
.pr.prow>.prp{flex-direction:row;align-items:flex-start;gap:4mm}
.pr.prow>.prp>figure{flex:none}
.pr.prow>.prp figure .fps{flex-direction:row}
"""

if __name__ == '__main__':
    build([int(x) for x in sys.argv[1:]])
