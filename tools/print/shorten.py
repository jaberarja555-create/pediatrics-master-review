"""print-only short texts: helpers used while writing content/print/short/<id>.html (the app text is never changed)
  load(id)            the short text if it exists, else the app topic
  rep(s, pairs)       exact old → new replacements (each old must be found once)
  dropfig(s, imgs)    removes the figures showing these picture files and numbers the remaining figures again
  save(id, s)"""
import os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'content')
def load(tid):
    p = os.path.join(ROOT, 'print', 'short', tid + '.html')
    return open(p if os.path.exists(p) else os.path.join(ROOT, 'topics', tid + '.html'), encoding='utf-8').read()
def rep(s, pairs):
    for a, b in pairs:
        n = s.count(a)
        if n != 1: print('SKIPPED, found %d times: %s' % (n, a[:90])); continue
        s = s.replace(a, b)
    return s
def dropfig(s, imgs):
    for im in imgs:
        s, n = re.subn(r'<figure class="nbfig[^"]*"><img src="img/%s"[^>]*>.*?</figure>' % re.escape(im), '', s, flags=re.S)
        if n != 1: raise SystemExit('figure not found once: ' + im)
    nums = re.findall(r'<b>Figure (\d+\.\d+)\.(\d+)</b>', s)
    old = ['%s.%s' % x for x in nums]
    for k, o in enumerate(old):
        s = s.replace('Figure %s<' % o, 'Figure @%s.%d<' % (o.rsplit('.', 1)[0], k + 1), 1)
        s = s.replace('Figure %s ' % o, 'Figure @%s.%d ' % (o.rsplit('.', 1)[0], k + 1))
    return s.replace('Figure @', 'Figure ')
def save(tid, s):
    p = os.path.join(ROOT, 'print', 'short', tid + '.html'); open(p, 'w', encoding='utf-8').write(s)


def dropel(s, starts):
    """removes whole elements (balanced tags) that begin with each of these exact opening strings (one match each)"""
    for st in starts:
        i = s.find(st)
        if i < 0 or s.find(st, i + 1) >= 0: print('SKIPPED (not found once):', st[:80]); continue
        tag = re.match(r'<(\w+)', st).group(1)
        depth, j = 0, i
        for m in re.finditer(r'<(/?)%s\b[^>]*>' % tag, s[i:]):
            depth += -1 if m.group(1) else 1
            if depth == 0: j = i + m.end(); break
        s = s[:i] + s[j:]
    return s


def unwrap_twos(s):
    """side-by-side blocks (div.two) left with one child after a picture was removed: the child takes the full width"""
    while True:
        done = True
        for m in re.finditer(r'<div class="two"[^>]*>', s):
            i = m.start(); depth = 0; j = None; kids = []; pos = m.end()
            for t in re.finditer(r'<(/?)(div|ul|table|p|ol)\b[^>]*>', s[m.end():]):
                a = m.end() + t.start()
                if not t.group(1):
                    if depth == 0: kids.append(a)
                    depth += 1
                else:
                    if depth == 0 and t.group(2) == 'div': j = m.end() + t.end(); break
                    depth -= 1
            if j and len(kids) == 1:
                inner = s[m.end():j - 6].strip()
                im = re.match(r'<div>(.*)</div>$', inner, re.S)
                s = s[:i] + (im.group(1) if im else inner) + s[j:]; done = False; break
        if done: return s


def dropphoto(s, names):
    """removes the div.photo showing each picture file (img/<name>), then unwraps side-by-side blocks left with one child"""
    for nm in names:
        m = re.search(r'<div class="photo"[^>]*>\s*<img src="img/%s"' % re.escape(nm), s)
        if not m: print('SKIPPED photo', nm); continue
        s = dropel(s, [m.group(0)])
    s = re.sub(r'<div class="photos"[^>]*>\s*</div>', '', s)
    return unwrap_twos(s)


def droptraps(s):
    """removes every Exam trap box (use only when numcheck shows their facts are kept elsewhere)"""
    while True:
        i = s.find('<div class="box trap">')
        if i < 0: return s
        depth = 0
        for m in re.finditer(r'<(/?)div\b[^>]*>', s[i:]):
            depth += -1 if m.group(1) else 1
            if depth == 0: s = s[:i] + s[i + m.end():]; break


def prunetraps(s, verbose=False, kind='trap'):
    """keeps only the Exam trap bullets that hold a fact not found elsewhere in the topic: a bullet goes when every bold
    phrase and every number in it also appears outside the trap boxes; a box left empty goes"""
    def plain(x): return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', x)).lower()
    out, pos = [], 0
    boxes = []
    for m in re.finditer(r'<div class="box %s">' % kind, s):
        i = m.start(); depth = 0
        for t in re.finditer(r'<(/?)div\b[^>]*>', s[i:]):
            depth += -1 if t.group(1) else 1
            if depth == 0: boxes.append((i, i + t.end())); break
    rest = s
    for a, b in reversed(boxes): rest = rest[:a] + rest[b:]
    rest = plain(re.sub(r'<aside>.*?</aside>', '', rest, flags=re.S))
    for a, b in reversed(boxes):
        box = s[a:b]; keep = []
        if '<li>' not in box or '<p' in box.replace('<p class="bh','').split('</div>',1)[-1]: continue
        for li in re.findall(r'<li>.*?</li>', box, re.S):
            keys = [plain(x).strip() for x in re.findall(r'<b>(.*?)</b>', li, re.S)] + re.findall(r'\d+(?:[.,]\d+)?', plain(li))
            keys = [k for k in keys if k and k not in ('not', 'no', 'all', 'never', 'only', 'except')]
            if not keys or any((not re.search(r'(?<![\d.])%s(?![\d.])' % re.escape(k), rest)) if k[0].isdigit() else k not in rest for k in keys): keep.append(li)
            elif verbose: print('  drop:', plain(li)[:100])
        if keep:
            box = re.sub(r'<ul class="b"[^>]*>.*</ul>', lambda m: re.match(r'<ul class="b"[^>]*>', m.group(0)).group(0) + '\n' + '\n'.join(keep) + '</ul>', box, flags=re.S)
            s = s[:a] + box + s[b:]
        elif len(re.sub(r'<[^>]+>', '', (re.search(r'<div class="bh">(.*?)</div>', box, re.S) or [None, ''])[1]).split()) <= 4: s = s[:a] + s[b:]
    return s


LONGRX = r'<(p|li|td)\b[^>]*>(?:(?!<(?:p|li|td|ul|ol|table|div)\b)(?!</(?:p|li|td)>).)*</\1>'
def longs(s, n=170):
    """the long paragraphs, list items and table cells (no nested blocks) of a topic: [(start, end, html)]"""
    out = []
    for m in re.finditer(LONGRX, re.sub(r'<aside>.*?</aside>', lambda a: ' ' * len(a.group(0)), s, flags=re.S), re.S):
        if len(re.sub(r'<[^>]+>', '', m.group(0))) >= n: out.append((m.start(), m.end(), s[m.start():m.end()]))
    return out
def setlong(s, new, n=170):
    """new = {index in longs(s): replacement html}"""
    L = longs(s, n)
    for k in sorted(new, reverse=True):
        a, b, _ = L[k]; s = s[:a] + new[k] + s[b:]
    return s
if __name__ == '__main__':
    import sys
    for tid in sys.argv[1:]:
        print('=====', tid)
        for k, (a, b, h) in enumerate(longs(load(tid))): print(k, h)
