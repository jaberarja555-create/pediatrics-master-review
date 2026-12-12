"""Owner, 12 Dec 2026: «remove unpopular topics such as poison and scorpions bites … even in pediatric»; «Yes both app and pdf and yes
move to related chapters». Run ONCE (already run):
- 14.3 Poisoning (`poisoning`) and 14.4 Snake & Scorpion Envenomation (`bites`) leave the book: topic, flashcards, questions, Rapid Review
  card and print text go to archive/removed-topics/ (way back in its README);
- 14.1 ETAT (`etat`) becomes 5.2, after 5.1 (the febrile and seriously ill child); 14.2 Status epilepticus (`status`) becomes 11.3, after Epilepsy;
- chapter 14 (Emergencies & Poisoning) goes: OSCE 15 -> 14, Drugs 16 -> 15 (topic numbers, chapter pictures chcover_<no>, print OSCE_CH)."""
import json, re, os, shutil, glob
A = 'archive/removed-topics'
b = json.load(open('content/book.json'))
chs = {c['no']: c for c in b['chapters']}
em = chs[14]; t = {x['id']: x for x in em['topics']}
def renum(c):
    for i, x in enumerate(c['topics']): x['no'] = f"{c['no']}.{i + 1}"
c5 = chs[5]; old5 = {x['id']: x['no'] for x in c5['topics']}; c5['topics'].insert(1, t['etat']); renum(c5)
c11 = chs[11]; old11 = {x['id']: x['no'] for x in c11['topics']}
c11['topics'].insert([x['id'] for x in c11['topics']].index('epilepsy') + 1, t['status']); renum(c11)
chs[15]['no'] = 14; renum(chs[15]); chs[16]['no'] = 15; renum(chs[16])
if em.get('part') and not chs[15].get('part'): pass
b['chapters'] = [c for c in b['chapters'] if c is not em]
gone = ['poisoning', 'bites']
b['access']['free_topics'] = [x for x in b['access']['free_topics'] if x not in gone + ['etat']]
json.dump(b, open('content/book.json', 'w'), ensure_ascii=False, indent=1)
json.dump({'removed': [t[g] for g in gone], 'chapter14': {k: v for k, v in em.items() if k != 'topics'}},
          open(f'{A}/chapter14.json', 'w'), ensure_ascii=False, indent=1)
for g in gone:
    for d in ['content/topics', 'content/decks', 'content/qbank', 'content/rr', 'content/print/short']:
        for f in glob.glob(f'{d}/{g}.*'):
            os.makedirs(f'{A}/{d}', exist_ok=True); shutil.move(f, f'{A}/{f}')
L = json.load(open('content/links.json'))
if any(g in L for g in gone):
    json.dump({g: L.pop(g) for g in gone if g in L}, open(f'{A}/links.json', 'w'), ensure_ascii=False, indent=1)
    json.dump(L, open('content/links.json', 'w'), ensure_ascii=False, indent=1)
os.makedirs(f'{A}/content/img', exist_ok=True)
shutil.move('content/img/chcover_14.jpg', f'{A}/content/img/chcover_14.jpg')
os.rename('content/img/chcover_15.jpg', 'content/img/chcover_14.jpg')
# references written as numbers ("see 5.5"), only those whose topic moved
MAP = {}
for c, old in ((c5, old5), (c11, old11)):
    for x in c['topics']:
        if x['id'] in old and old[x['id']] != x['no']: MAP[old[x['id']]] = x['no']
for i in range(1, 13): MAP[f'15.{i}'] = f'14.{i}'
MAP['16.1'] = '15.1'
def sub(m):
    return re.sub(r'\b(\d{1,2}\.\d{1,2})\b', lambda k: MAP.get(k.group(1), k.group(1)), m.group(0))
for f in glob.glob('content/topics/*.html') + glob.glob('content/rr/*.json') + glob.glob('content/print/short/*.html'):
    s = open(f).read()
    o = re.sub(r'\bsee\s+\d{1,2}\.\d{1,2}(?:\s*(?:,|and)\s*\d{1,2}\.\d{1,2})*', sub, s)
    if o != s: open(f, 'w').write(o); print('changed', f)
s = open('tools/nd/build.py').read().replace('OSCE_CH = [15]', 'OSCE_CH = [14]'); open('tools/nd/build.py', 'w').write(s)
print('map', MAP)
