"""every number of the app topic (main column) must appear in its print-only short text"""
import re, sys, html
from bs4 import BeautifulSoup
from collections import Counter
def nums(path, aside=True):
    s = open(path, encoding='utf-8').read()
    soup = BeautifulSoup(s, 'html.parser')
    for a in soup.find_all('aside'): a.decompose()
    for c in soup.find_all(string=lambda t: isinstance(t, type(soup.new_string('')).__mro__[0]) and False): pass
    t = soup.get_text(' ')
    t = html.unescape(t).replace('−', '-')
    return Counter(re.findall(r'\d+(?:[.,]\d+)?', t)), t
import os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'content') + '/'
bad = 0
for tid in sys.argv[1:]:
    a, at = nums(root + 'topics/%s.html' % tid)
    b, bt = nums(root + 'print/short/%s.html' % tid)
    miss = sorted(k for k in a if k not in b)
    wa, wb = len(at.split()), len(bt.split())
    print('%s: words %d → %d (%.0f%%) · numbers missing: %s' % (tid, wa, wb, 100 * wb / wa, ' '.join(miss) or 'none'))
    bad += len(miss)
sys.exit(1 if bad else 0)
