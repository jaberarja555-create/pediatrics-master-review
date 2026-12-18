// Pediatric Master Review, the A4 print book (owner, 12 Dec 2026: «pdf print for obstetric, surgery, pediatric and medicine without OSCE,
// about 200 pages, 250 the maximum, and a small OSCE book»). Usage:
//   PRINT=1 PART=main python3 tools/nd/build.py && node tools/nd/print.js            → build/nd/Pediatric_Master_Review.pdf
//   PRINT=1 PART=osce OSCE_NO=3 python3 tools/nd/build.py && PART=osce START=… node tools/nd/print.js   → build/nd/pd_osce.pdf + pd_osce.json
// The pages are laid out by tools/nd/paginate.js on the A4 text area (176 × 262.6 mm) with the same per-topic search as tools/nd/pages.js
// (the app pages); each page gets the running head and its number; front pages = the cover, About the authors, About this edition,
// Reviewers, References (tools/print/frontmatter.js, texts in content/print/front.json) and a Contents in the style of a printed textbook.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'build/nd');
const MM = 96 / 25.4, HMAX = Math.floor(262.6 * MM);
const RUNON = !process.env.NORUNON, PW = +(process.env.PW || 2000);
const PART = process.env.PART || '', START = +(process.env.START || 1);
const SRC = PART === 'osce' ? 'pd_print_osce.html' : 'pd_print.html';
const BOOK = 'Pediatric Master Review', ED = '1st edition', YEAR = '2026';
const BOOKHEAD = PART === 'osce' ? '<b>OSCE Master Review</b> · 1st edition' : '<b>' + BOOK + '</b> · ' + ED;
const fm = require('../print/frontmatter');
function fitSvgs() {          // drawings sized so their usual label reads at about 10 px on A4, never taller than 360 px
  const W = 665, HM = 360, WANT = 10;
  for (const svg of document.querySelectorAll('.fig svg, figure .dr svg')) {
    const vb = svg.viewBox && svg.viewBox.baseVal; if (!vb || !vb.width) continue;
    const box = svg.closest('.prt,.prp,.box') ? svg.parentElement.getBoundingClientRect().width : W;
    const now = svg.getBoundingClientRect().width; if (!now) continue;
    const fz = [...svg.querySelectorAll('text,tspan')].filter(t => (t.textContent || '').trim()).map(t => parseFloat(getComputedStyle(t).fontSize)).filter(x => x > 0).sort((a, b) => a - b);
    if (!fz.length) continue;
    let w = vb.width * WANT / fz[Math.floor(fz.length / 2)];
    w = Math.min(w, box, HM * vb.width / vb.height);
    if (w > now + 4) { svg.style.width = Math.round(w) + 'px'; svg.style.maxWidth = '100%'; }
  }
}
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 800, height: 1000 } });
  await p.goto('file://' + path.join(OUT, SRC), { waitUntil: 'load' });
  const lay = async (hall, tightAll, hlim, tight, cutx) => {
    await p.reload({ waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    await p.evaluate(([a, t, h, tl, cx, hm]) => { window.__hmax = hm; window.__hall = a; window.__hlim = h || {}; window.__tight = tl || []; window.__loose = {};
      window.__cutx = cx || {}; window.__tightAll = t; }, [hall, tightAll, hlim, tight, cutx, HMAX]);
    await p.evaluate(r => { window.__runon = r; }, RUNON);
    if (tightAll) await p.evaluate(() => { window.__tight = [...document.querySelectorAll('article.topic .tt span')].map(s => s.textContent.trim()); });
    await p.evaluate(fitSvgs);
    await p.addScriptTag({ path: path.join(__dirname, 'paginate.js') });
    const n = await p.evaluate(() => window.paginate());
    return { n, ends: await p.evaluate(() => window.__topicEnds || []) };
  };
  const cost = e => {
    let c = e.pages * PW * PW;      // PW (env): the weight of one page against gaps and short tails (owner, 12 Dec 2026: ≤ 250 pages)
    e.gaps.forEach(g => { if (g > 60) c += (g - 60) ** 2; });
    if (e.fill < 40) c += ((40 - e.fill) * 10) ** 2;
    e.tails.forEach(h => { c += ((200 - h) * 3) ** 2; });
    e.low.forEach(y => { c += ((y - 0.6) * 2000) ** 2; });
    return c;
  };
  const CUTS = (process.env.CUTS || '1,0.96,0.92,0.88').split(',').map(Number);
  const best = {};
  const take = (ends, f, tg) => ends.forEach(e => { const c = cost(e); if (!best[e.tp] || c < best[e.tp].c) best[e.tp] = { c, f, tg, e }; });
  const QUICK = !!process.env.QUICK;
  let n1 = 1e9;
  for (const f of (QUICK ? [1] : CUTS)) { const r = await lay(f, false); take(r.ends, f, false); console.log('cut', f, 'pages', r.n); if (f === 1) n1 = r.n; }
  if (QUICK) {
    const fr = await p.evaluate(() => [...document.querySelectorAll('.pg')].map(pg => { const t = pg.getBoundingClientRect().top; let m = 0;
      for (const c of pg.children) m = Math.max(m, c.getBoundingClientRect().bottom - t); const h = pg.getBoundingClientRect().height;
      const tt = [...pg.querySelectorAll('.tt b')].map(x => x.textContent.slice(0, 18)).join('/');
      return [Math.round(h - m), pg.querySelector('.cov') ? 'COVER' : tt]; }));
    if (process.env.STATS) console.log(JSON.stringify(await p.evaluate(() => { const o = {};
      document.querySelectorAll('.pg>*').forEach(e => { const k = e.tagName + '.' + (e.className || '').split(' ').filter(c => !/split/.test(c)).slice(0, 2).join('.');
        const r = e.getBoundingClientRect(); o[k] = (o[k] || 0) + Math.round(r.height); }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 25); })));
    if (process.env.FREE) fr.forEach((x, i) => console.log(i + 1, x[0], x[1]));
    console.log('free px total', fr.filter(x => x[1] !== 'COVER').reduce((a, x) => a + x[0], 0), '· pages over 150 px free', fr.filter(x => x[0] > 150 && x[1] !== 'COVER').length);
    await b.close(); return; }
  { const r = await lay(1, true); take(r.ends, 1, true); console.log('tighter, pages', r.n); }
  const hlim = {}, tight = [];
  Object.values(best).forEach(x => { if (x.f !== 1) hlim[x.e.tp] = x.f; if (x.tg) tight.push(x.e.tp); });
  let r = await lay(1, false, hlim, tight);
  const cutx = {};
  let cur = {}; r.ends.forEach(e => { cur[e.tp] = e; });
  for (let round = 0; round < 2; round++) {
    const tryx = Object.assign({}, cutx); let any = false;
    r.ends.forEach(e => e.tails.forEach((h, k) => { const id = e.tbid[k]; if (id) { tryx[id] = (tryx[id] || 0) + Math.max(40, 230 - h); any = true; } }));
    if (!any) break;
    const r2 = await lay(1, false, hlim, tight, tryx);
    let kept = 0;
    r2.ends.forEach(e => { if (cost(e) < cost(cur[e.tp]) - 1) { Object.keys(tryx).filter(id => id.split(':')[0] === e.tp).forEach(id => { cutx[id] = tryx[id]; }); cur[e.tp] = e; kept++; } });
    console.log('moved page breaks, round', round + 1, '· topics better', kept);
    if (!kept) break;
    r = await lay(1, false, hlim, tight, cutx);
    r.ends.forEach(e => { cur[e.tp] = e; });
  }
  if (r.n > n1 && !process.env.EVENFIRST) { r = await lay(1, false); console.log('the plain layout is shorter: pages', r.n); }   // fewer pages first (≤ 250)
  console.log('chosen: pages', r.n);
  {  // free room at the foot of every page of the chosen layout (build/nd/free.json): page, px free, the topics on it, what opens the next page
    const fr = await p.evaluate(() => { const pgs = [...document.querySelectorAll('.pg')]; return pgs.map((pg, i) => { const t = pg.getBoundingClientRect().top; let m = 0;
      for (const c of pg.children) m = Math.max(m, c.getBoundingClientRect().bottom - t); const h = pg.getBoundingClientRect().height;
      const tt = [...pg.querySelectorAll('.tt span')].map(x => x.textContent.trim()).join('/');
      const nx = pgs[i + 1] && pgs[i + 1].firstElementChild; const nt = nx ? (nx.matches('.topic') ? (nx.querySelector('.tt') ? 'TOPIC ' : '') + ((nx.querySelector('h2,.tt,.box .bh,p,table,figure,.fig,ul') || nx).textContent || '').trim().slice(0, 50) : (nx.textContent || '').trim().slice(0, 50)) : '';
      return [i + 1, Math.round(h - m), pg.querySelector('.cov') ? 'COVER' : tt, nt]; }); });
    fs.writeFileSync(path.join(OUT, 'free.json'), JSON.stringify(fr));
  }
  // sheets: running head (the book · the page's chapter) and the page number; the chapter's first page has no running head
  const toc = await p.evaluate(([BOOKHEAD, START]) => {
    let k = 0; const out = [];
    document.querySelectorAll('.pg').forEach(pg => {
      k++;
      const sh = document.createElement('div'); sh.className = 'sheet'; sh.setAttribute('style', pg.getAttribute('style') || ''); pg.before(sh); sh.appendChild(pg);
      const cov = pg.querySelector('.cov');
      if (cov) out.push({ n: (cov.querySelector('.cno').textContent.match(/\d+/) || [''])[0], name: cov.querySelector('h1').textContent, style: pg.getAttribute('style') || '', page: k + START - 1, topics: [] });
      const c = out[out.length - 1];
      if (c) pg.querySelectorAll('.tt:not(.bm)').forEach(t => c.topics.push({ no: t.querySelector('span').textContent.trim(), title: t.querySelector('b').textContent.trim(), page: k + START - 1 }));
      if (c) c.last = k + START - 1;
      if (!cov) { sh.insertAdjacentHTML('afterbegin', '<div class="rh"><span>' + BOOKHEAD + '</span><span></span></div>'); sh.querySelector('.rh span:last-child').textContent = pg.dataset.head || ''; }
      if (!cov || cov.matches('.slim')) sh.insertAdjacentHTML('beforeend', '<div class="rf"><span>Student Master Review Series</span><b>' + (k + START - 1) + '</b></div>');   // a chapter cover has no foot
    });
    const tp = {}; out.forEach(c => c.topics.forEach(t => { tp[t.no] = t.page; }));
    document.querySelectorAll('.cov li[data-t] em').forEach(em => { em.textContent = tp[em.closest('li').dataset.t] || ''; });   // the cover's topic pages
    return { chapters: out, pages: k };
  }, [BOOKHEAD, START]);
  const wide = await p.evaluate(() => { const W = document.querySelector('.sheet').getBoundingClientRect().width, out = [];
    document.querySelectorAll('.sheet *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.right > W + 2 && out.length < 8) out.push((e.getAttribute('src') || e.className || e.tagName) + ' ' + Math.round(r.right)); });
    document.documentElement.style.cssText += ';width:210mm;overflow:hidden'; document.body.style.cssText += ';width:210mm;overflow:hidden;margin:0'; return out; });
  if (wide.length) { console.error('STOP: wider than the page:', wide.join(' · ')); process.exit(1); }
  const over = await p.evaluate(() => [...document.querySelectorAll('.pg')].map((pg, i) => { const t = pg.getBoundingClientRect().top; let m = 0;
    for (const c of pg.children) m = Math.max(m, c.getBoundingClientRect().bottom - t); return m > pg.getBoundingClientRect().height + 2 ? i + 1 : 0; }).filter(Boolean));
  if (over.length) console.log('WARNING: text past the foot on pages', over.join(' '));
  await p.pdf({ path: path.join(OUT, 'body.pdf'), preferCSSPageSize: true, format: 'A4', scale: 1, printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
  console.log('body pages', toc.pages);
  if (PART === 'osce') {
    fs.copyFileSync(path.join(OUT, 'body.pdf'), path.join(OUT, 'pd_osce.pdf'));
    fs.writeFileSync(path.join(OUT, 'pd_osce.json'), JSON.stringify({ subject: 'Pediatrics', pages: toc.pages, start: START, chapters: toc.chapters }));
    console.log('pd_osce.pdf: pages', START, '–', toc.pages + START - 1); await b.close(); return;
  }
  // ---- front pages: the cover, the pages of tools/print/frontmatter.js, a textbook Contents on one page ----
  require('child_process').execFileSync('python3', ['-c', `
from PIL import Image
import os
os.makedirs('${OUT}/flat', exist_ok=True)
im = Image.open('${ROOT}/content/print/smra-mark.webp').convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); bg.convert('RGB').save('${OUT}/flat/smra-mark.png')`]);
  const css = fs.readFileSync(path.join(OUT, SRC), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1];
  const FM = fm.build(JSON.parse(fs.readFileSync(path.join(ROOT, 'content/print/front.json'), 'utf8')), { root: ROOT });
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const chs = toc.chapters, ntop = chs.reduce((a, c) => a + c.topics.length, 0);
  const row = (no, title, pg, cls) => `<div class="cl ${cls || ''}">${no ? `<i>${esc(no)}</i>` : ''}<b>${esc(title)}</b><span class="ld"></span><em>${pg}</em></div>`;
  const chapBlock = c => `<div class="cc" style="${c.style}"><div class="ch"><span class="cn">${c.n}</span><div class="ct"><small>Chapter ${c.n}</small><b>${esc(c.name)}</b></div><em>${c.page}</em></div>` +
    c.topics.map(t => row(t.no, t.title, t.page)).join('') + '</div>';
  const lines = c => 2.2 + c.topics.length;
  const tot = chs.reduce((a, c) => a + lines(c), 0);
  // Contents on 2 pages (owner: readable text) unless CT1 is set: chapters shared by lines, each page in two columns
  const groups = []; { const NP = process.env.CT1 ? 1 : 2; let acc = 0, g = []; chs.forEach(c => { if (g.length && acc + lines(c) / 2 > tot * (groups.length + 1) / NP && groups.length < NP - 1) { groups.push(g); g = []; } g.push(c); acc += lines(c); }); groups.push(g); }
  const cols = cs => { const t = cs.reduce((a, c) => a + lines(c), 0), L = [], R = []; let acc = 0;
    cs.forEach(c => { if (!R.length && (acc + lines(c) / 2 <= t / 2 || !L.length)) { L.push(c); acc += lines(c); } else R.push(c); }); return [L, R]; };
  // the book's abbreviations (tools/nd/abbr.py → build/nd/abbr.json), laid out after the Contents in two columns (as the Surgery print book)
  const abSrc = () => { const L = JSON.parse(fs.readFileSync(path.join(OUT, 'abbr.json'), 'utf8')); let cur = '', h = '';
    L.forEach(([k, v]) => { const f = (k.replace(/[αβγδμµ]/g, c => ({ α: 'a', β: 'b', γ: 'g', δ: 'd', μ: 'm', µ: 'm' })[c]).replace(/[^A-Za-z0-9]/g, '')[0] || '#').toUpperCase(); const lt = /[A-Z]/.test(f) ? f : '#';
      if (lt !== cur) { h += `<div class="lt">${lt}</div>`; cur = lt; } h += `<div class="ge"><b>${esc(k)}</b><span>${esc(v)}</span></div>`; });
    return `<div id="abSrc" style="display:none">${h}</div>`; };
  const front = `<!doctype html><html><head><meta charset="utf-8"><style>${css}
    .fp{width:210mm;height:297mm;break-after:page;overflow:hidden}.fp img{width:100%;height:100%;object-fit:cover;display:block}
    .ctc{position:relative;width:210mm;height:297mm;padding:11mm 14mm 0;break-after:page;overflow:hidden;background:#fff}
    .ctc:last-child{break-after:auto}
    .ctc-h{position:relative;display:flex;align-items:flex-end;justify-content:space-between;padding-bottom:3mm;border-bottom:1.2pt solid #1c2b4a}
    .ctc-h b{display:block;font:700 30pt/1 'Src',serif;color:#1c2b4a;letter-spacing:.01em}
    .ctc-h span{display:block;margin-top:2mm;font:700 7.2pt Inter,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#6b7280}
    .ctc-h img{height:15mm}
    .ctc-l{margin-top:5mm;transform-origin:0 0}
    .ctc-c{display:grid;grid-template-columns:1fr 1fr;column-gap:9mm}
    .ctc-c>div{display:flex;flex-direction:column;gap:4.2mm}
    .cl{display:flex;align-items:baseline;gap:2mm;font:400 9pt/1.38 'Src',serif;color:#1c1917;padding:.55mm 0}
    .cl i{flex:none;width:8.5mm;font:700 7.8pt Inter,sans-serif;font-style:normal;color:#374151}
    .cl b{font-weight:400;flex:0 1 auto}
    .cl .ld{flex:1 1 4mm;min-width:4mm;border-bottom:1pt dotted #9aa3ad;transform:translateY(-.8mm)}
    .cl em{flex:none;font:700 8.4pt Inter,sans-serif;font-style:normal;color:#1c1917;min-width:6mm;text-align:right}
    .cc .ch{display:flex;align-items:center;gap:3mm;padding:1.6mm 0;margin-bottom:1.4mm;background:linear-gradient(90deg,var(--tbl) 0,var(--tbl) 55%,#fff 100%);border-radius:1.4mm 0 0 1.4mm}
    .cc .cn{flex:none;width:9mm;align-self:stretch;display:flex;align-items:center;justify-content:center;background:var(--tb);color:#fff;font:800 13pt/1 Inter,sans-serif;border-radius:1.4mm 0 0 1.4mm;margin:-1.6mm 0}
    .cc .ct{flex:1;min-width:0}
    .cc .ct small{display:block;font:800 6.6pt Inter,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#4b5563}
    .cc .ct b{display:block;font:700 11.6pt/1.2 'Src',serif;color:#1c1917}
    .cc .ch em{flex:none;font:800 9pt Inter,sans-serif;font-style:normal;color:#1c1917;padding-right:1mm}
    .cc .cl{padding-left:1.2mm}
    .cc .cl i{color:color-mix(in srgb,var(--tb) 72%,#000)}
    .ctc-f{position:absolute;left:14mm;right:14mm;bottom:8mm;display:flex;justify-content:space-between;border-top:.5pt solid #d6dce5;padding-top:2mm;font:700 6.8pt Inter,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#6b7280}
    .abp{position:relative;width:210mm;height:297mm;padding:11mm 14mm 0;break-after:page;overflow:hidden;background:#fff}
    .abp .abh{display:flex;align-items:flex-end;justify-content:space-between;padding-bottom:3mm;border-bottom:1.2pt solid #1c2b4a}
    .abp .abh b{display:block;font:700 30pt/1 'Src',serif;color:#1c2b4a}
    .abp .abh span{display:block;margin-top:2mm;font:700 7.2pt Inter,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#6b7280}
    .abp .abh img{height:15mm}
    .abp .abn{margin:2.6mm 0 0;font:400 8.6pt/1.4 Inter,sans-serif;color:#4b5563}
    .abp .abc{display:grid;grid-template-columns:1fr 1fr;column-gap:8mm;margin-top:3.4mm}
    .abp .abc>div{height:var(--abh,236mm);overflow:hidden}
    .abp .abc>div+div{border-left:.5pt solid #c9d5e4;padding-left:4mm}
    .abl2 .ge{display:grid;grid-template-columns:19mm minmax(0,1fr);column-gap:2mm;padding:.55mm 1mm;border-bottom:.35pt solid #e2e8ef;font:400 8.6pt/1.32 Inter,'Cairo',sans-serif;color:#1c1917}
    .abl2 .ge b{font-weight:800}
    .abl2 .lt{display:block;font:800 9.4pt/1 Inter,sans-serif;color:#1c1917;background:#e6eff9;border-left:1.2mm solid #5b8fc7;padding:1.1mm 2.2mm;margin:2.4mm 0 .8mm}
    .abl2 .lt:first-child{margin-top:0}
    .abl2.t1 .ge{font-size:8.3pt;line-height:1.25;padding:.3mm 1mm}
    .abl2.t2 .ge{font-size:8pt;line-height:1.18;padding:.12mm 1mm}
    ${FM.css}</style></head><body><div class="fp"><img src="file://${ROOT}/content/img/cover5.jpg"></div>` + FM.html +
    groups.map((gc, gi) => { const [L, R] = cols(gc); return `<section class="ctc"><div class="ctc-h"><div><b>Contents</b><span>${BOOK} · ${chs.length} chapters · ${ntop} topics${gi ? ' · continued' : ''}</span></div><img src="flat/smra-mark.png" alt=""></div>` +
    `<div class="ctc-l"><div class="ctc-c"><div>${L.map(chapBlock).join('')}</div><div>${R.map(chapBlock).join('')}</div></div></div>` +
    `<div class="ctc-f"><span>${BOOK} · ${ED} · ${YEAR}</span><span>Student Master Review Series</span></div></section>`; }).join('') + abSrc() + `</body></html>`;
  fs.writeFileSync(path.join(OUT, 'front.html'), front);
  const g = await b.newPage();
  await g.goto('file://' + path.join(OUT, 'front.html'), { waitUntil: 'load' }); await g.evaluate(() => document.fonts.ready);
  console.log('front pages (scale, mm over the foot):', (await g.evaluate(fm.fit)).map(x => x.k + (x.over > 0 ? ' OVER ' + x.over : '')).join(' · '));
  const z = await g.evaluate(() => [...document.querySelectorAll('.ctc')].map(sec => { const l = sec.querySelector('.ctc-l'), ft = sec.querySelector('.ctc-f');
    const W = l.getBoundingClientRect().width, lim = ft.getBoundingClientRect().top - 3 * 96 / 25.4;
    const set = k => { l.style.transform = 'scale(' + k + ')'; l.style.width = (W / k) + 'px'; };
    const bot = () => Math.max(...[...l.querySelectorAll('.cl,.ch')].map(e => e.getBoundingClientRect().bottom));
    let lo = 0.5, hi = 1.1; for (let n = 0; n < 14; n++) { const m = (lo + hi) / 2; set(m); if (bot() <= lim) lo = m; else hi = m; }
    set(lo); return lo; }));
  { const m = Math.min(...z); await g.evaluate(m => document.querySelectorAll('.ctc-l').forEach(l => { const W = l.getBoundingClientRect().width / parseFloat((l.style.transform.match(/[\d.]+/) || [1])[0]); l.style.transform = 'scale(' + m + ')'; l.style.width = (W / m) + 'px'; }), m); }
  console.log('contents scale', z.map(x => x.toFixed(3)).join(' · '));
  const abInfo = await g.evaluate(([BOOK, ED, YEAR]) => {
    const src = document.getElementById('abSrc'); if (!src) return null;
    const items = [...src.children];
    const lay = t => {
      document.querySelectorAll('.abp').forEach(x => x.remove());
      const pages = [];
      const page = () => { const sec = document.createElement('section'); sec.className = 'abp';
        sec.innerHTML = `<div class="abh"><div><b>Abbreviations</b><span>${BOOK} · ${items.filter(x => x.matches('.ge')).length} abbreviations</span></div><img src="flat/smra-mark.png" alt=""></div>` +
          (pages.length ? '' : '<div class="abn">Each abbreviation is also written in full the first time it appears in a chapter.</div>') +
          `<div class="abc"><div class="abl2 ${t}"></div><div class="abl2 ${t}"></div></div>` +
          `<div class="ctc-f"><span>${BOOK} · ${ED} · ${YEAR}</span><span>Student Master Review Series</span></div>`;
        src.before(sec); const ft = sec.querySelector('.ctc-f').getBoundingClientRect().top, c = sec.querySelector('.abc');
        const H = ft - c.getBoundingClientRect().top - 4 * 96 / 25.4; c.querySelectorAll(':scope>div').forEach(d => d.style.height = H + 'px');
        pages.push(sec); return [...c.children]; };
      let cols = page(), ci = 0;
      for (const it of items) {
        const el = it.cloneNode(true); cols[ci].appendChild(el);
        if (cols[ci].scrollHeight > cols[ci].clientHeight + 1) {
          el.remove(); const carry = cols[ci].lastElementChild && cols[ci].lastElementChild.matches('.lt') ? cols[ci].lastElementChild : null;
          ci++; if (ci > 1) { cols = page(); ci = 0; } if (carry) cols[ci].appendChild(carry); cols[ci].appendChild(el);
        }
      }
      // the last page: its entries shared evenly between its two columns
      const last = pages[pages.length - 1], [A, B] = last.querySelectorAll('.abc>div'); const all = [...A.children, ...B.children];
      const hs = all.map(e => { const cs = getComputedStyle(e); return e.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom); });
      const tot = hs.reduce((a, x) => a + x, 0); let acc = 0, toB = false; A.innerHTML = ''; B.innerHTML = '';
      all.forEach((e, i) => { if (!toB && (acc + hs[i] / 2 > tot / 2 || (e.matches('.lt') && acc + hs[i] + (hs[i + 1] || 0) > tot / 2))) toB = true;
        (toB ? B : A).appendChild(e); if (!toB) acc += hs[i]; });
      const used = d => d.lastElementChild ? d.lastElementChild.getBoundingClientRect().bottom - d.getBoundingClientRect().top : 0;
      return { pages: pages.length, fill: Math.max(used(A), used(B)) / A.clientHeight };
    };
    // no last page with only a few rows (owner): set the list a little closer when that saves the page
    let r = lay(''); if (r.pages > 1 && r.fill < 0.5) { const r1 = lay('t1'); if (r1.pages < r.pages) r = r1; else { const r2 = lay('t2'); r = r2.pages < r.pages ? r2 : lay(''); } }
    src.remove(); return r; }, [BOOK, ED, YEAR]);
  if (abInfo) console.log('abbreviations: pages', abInfo.pages, '· last page filled', Math.round(abInfo.fill * 100) + '%');
  await g.pdf({ path: path.join(OUT, 'front.pdf'), format: 'A4', preferCSSPageSize: true, scale: 1, printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
  require('child_process').execFileSync('python3', ['-c', `
from pypdf import PdfWriter
w = PdfWriter()
for f in ('front.pdf', 'body.pdf'):
    w.append('${OUT}/' + f)
w.write('${OUT}/Pediatric_Master_Review.pdf'); print('Pediatric_Master_Review.pdf:', len(w.pages), 'pages')`], { stdio: 'inherit' });
  await b.close();
})();
