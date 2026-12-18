"""Abbreviations in the print book, as in the Surgery and Obstetrics print books (owner, 18 Dec 2026: «make the Pediatrics print book the
same way»): each abbreviation is written in full the first time it appears in a chapter («VSD (ventricular septal defect)»), and the book
opens with one alphabetical list of every abbreviation the printed text uses (tools/nd/print.js lays the list out after the Contents).
Same rules as surgery-rapid-review tools/print/build.py expand_first: not in titles, box titles, drawings, captions or wide table cells, not
inside brackets, and not when the meaning is already written in the same block."""
import html, os, re
from bs4 import BeautifulSoup, NavigableString, Tag

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# abbreviations that are names in their own right or would read badly when spelled out
NO_EXPAND = {'QRS', 'QT', 'PR', 'TORCH', 'WAGR', 'ABO', 'DNA', 'RNA', 'HIV', 'AIDS', 'pH', 'IgA', 'IgE', 'IgG', 'IgM', 'BCG', 'MMR', 'DTP', 'OPV', 'IPV', 'TAPVR', 'TOF',
             'mmHg', 'kg', 'mg', 'mL', 'g', 'L', 'h', 'X', 'C', 'S', 'T', 'A', 'B', 'D', 'E', 'K', 'O', 'P', 'Q', 'R', 'U', 'V', 'W'}
AB, AB_RE = None, None
# one clear meaning where the line of abbreviations.txt names several things or adds an explanation
FIX = {'ACE': 'Angiotensin-converting enzyme', 'ALT': 'Alanine aminotransferase', 'AST': 'Aspartate aminotransferase',
       'ASO': 'Antistreptolysin O', 'CT': 'Computed tomography', 'CTA': 'CT angiography', 'GAS': 'Group A streptococcus',
       'HACEK': 'Haemophilus, Aggregatibacter, Cardiobacterium, Eikenella, Kingella (slow-growing Gram-negative bacteria)',
       'HBV': 'Hepatitis B virus', 'HCV': 'Hepatitis C virus', 'MR': 'Measles–rubella vaccine', 'NF1': 'Neurofibromatosis type 1',
       'NF2': 'Neurofibromatosis type 2', 'NG': 'Nasogastric', 'NJ': 'Nasojejunal', 'PCV': 'Pneumococcal conjugate vaccine',
       'PEG': 'Polyethylene glycol', 'PGE1': 'Prostaglandin E1', 'PGE₁': 'Prostaglandin E₁', 'PGE': 'Prostaglandin E',
       'WPW': 'Wolff–Parkinson–White syndrome', 'ANCA': 'Antineutrophil cytoplasmic antibody', 'MEFV': 'Familial Mediterranean fever gene',
       'DAT': 'Direct antiglobulin (Coombs) test; in kala-azar: direct agglutination test', 'MRSA': 'meticillin-resistant Staphylococcus aureus',
       'Hib': 'Haemophilus influenzae type b', 'TORCH': 'Toxoplasma, Others, Rubella, CMV, Herpes simplex'}


def ab_table():
    ab = {}
    for line in open(os.path.join(ROOT, 'content', 'abbreviations.txt'), encoding='utf-8'):
        if line.startswith('#') or '|' not in line:
            continue
        k, v = [x.strip() for x in line.split('|', 1)]
        ks = [x.strip() for x in k.split(' / ') if x.strip()]
        if len(ks) > 1:            # «ABC / ABCDE | Airway, Breathing, Circulation (Disability, Exposure)»: one meaning for the forms
            v = re.sub(r'\s*\([^()]*\)\s*$', '', v) if ks[0] != ks[-1] else v
        for kk in ks:
            if v and v.lower() not in (y.lower() for y in ab.get(kk, [])):
                ab.setdefault(kk, []).append(v)
    for k, v in FIX.items():
        if k in ab:
            ab[k] = [v]
    return ab


def init():
    global AB, AB_RE
    AB = ab_table()
    keys = sorted(AB, key=len, reverse=True)
    AB_RE = re.compile(r'(?<![\w\-–])(%s)(s?)(?![\w])(?!-[A-Z](?![a-z]))' % '|'.join(re.escape(k) for k in keys))


def short(m):
    """the meaning written into the text at the first use: the name only (no explanation, nothing in brackets)"""
    for _ in range(3):
        m = re.sub(r'\s*\([^()]*\)', '', m).strip()
    m = re.split(r':\s|;\s', m)[0].strip()
    words = m.split()
    if len(m) > 1 and m[0].isupper() and m[1].islower() and not any(w[:1].isupper() for w in words[1:]):
        m = m[0].lower() + m[1:]
    return m


SKIP = ('h1', 'h2', 'h3', 'h4', 'h5', 'th', 'svg', 'figcaption')
SKIP_CLS = {'tt', 'tsub', 'bh', 'pb', 'flow', 'fig', 'cap', 'cov', 'mnem', 'mnl', 'fsl', 'ladder'}


def expand_first(root):
    if AB is None:
        init()
    seen = set()
    for node in list(root.find_all(string=True)):
        if not node.strip():
            continue
        skip = node.find_parent(SKIP) is not None or any(set(x.get('class') or []) & SKIP_CLS for x in node.parents if isinstance(x, Tag))
        td = node.find_parent('td')
        if td is not None:
            tr = td.find_parent('tr')
            if tr is not None and len(tr.find_all(['td', 'th'], recursive=False)) > 3:
                skip = True
        if skip:
            hold = node.find_parent(['h2', 'h3', 'h4', 'h5', 'th', 'td', 'figcaption']) or node.parent
            ctx = hold.get_text(' ').lower() if hold is not None else ''
            for m in AB_RE.finditer(str(node)):
                tok = m.group(1)
                if tok in AB and short(AB[tok][0]).lower() in ctx:
                    seen.add(tok)
            continue
        block = node.find_parent(['p', 'li', 'td', 'div'])
        ctx = block.get_text(' ').lower() if block is not None else ''
        txt = str(node)
        out, last, changed = [], 0, False
        for m in AB_RE.finditer(txt):
            tok, pl = m.group(1), m.group(2)
            if pl and not tok[-1].isupper():
                continue
            if tok in seen or tok in NO_EXPAND:
                continue
            s = short(AB[tok][0])
            if not s or s.lower().startswith(tok.lower()) or s.lower() in ctx:
                seen.add(tok)
                continue
            before = ''
            for x in node.previous_elements:
                if x is block:
                    break
                if isinstance(x, NavigableString):
                    before = str(x) + before
            before += txt[:m.start()]
            if before.count('(') > before.count(')'):
                continue
            seen.add(tok)
            if pl and not s.endswith('s'):
                s += 's'
            out.append(html.escape(txt[last:m.end()], quote=False))
            out.append(' <span class="abx">(%s)</span>' % html.escape(s, quote=False))
            last = m.end()
            changed = True
        if changed:
            out.append(html.escape(txt[last:], quote=False))
            node.replace_with(BeautifulSoup(''.join(out), 'html.parser'))


GREEK = {'α': 'a', 'β': 'b', 'γ': 'g', 'δ': 'd', 'µ': 'm', 'μ': 'm'}


def sortkey(k):
    k = ''.join(GREEK.get(c, c) for c in k)
    return re.sub(r'[^a-z0-9 ]', '', k.lower())


def used(text):
    """[(abbreviation, meaning)] of every abbreviation the printed text uses, alphabetical; one entry for the forms of one abbreviation"""
    if AB is None:
        init()
    u = {}
    for m in AB_RE.finditer(text):
        tok, pl = m.group(1), m.group(2)
        if pl and not tok[-1].isupper():
            continue
        if len(tok) < 2:
            continue
        u[tok] = AB[tok]
    out, seen = [], set()
    for k in sorted(u, key=lambda k: (sortkey(k), k)):
        key = (re.sub(r'[^A-Za-z]', '', k.translate(str.maketrans('₀₁₂₃₄₅₆₇₈₉', '0123456789'))), u[k][0].lower())
        if key in seen:
            continue
        seen.add(key)
        v = u[k]
        mean = v[0] if len(v) == 1 else '; '.join('%d. %s' % (i, x) for i, x in enumerate(v, 1))
        out.append([k, mean[:1].upper() + mean[1:]])
    return out
