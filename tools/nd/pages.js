// Lays out build/nd/pd.html (tools/nd/build.py) on A4 pages exactly as the Obstetrics book does (obstetrics-master-review/tools/print/
// app_pages.js: the same passes of tools/nd/paginate.js, topics set a little tighter or looser so none ends on a nearly empty page), then
// saves every page with its running head and foot in build/nd/pages.json. The page number is left as {{PNO}} and a chapter cover's topic
// pages as <em data-pg="1.2">: build.py knows where each page lands in the app and fills them.
// Usage: node tools/nd/pages.js
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'build/nd');
// drawings sized so that their usual label reads at about 12.5 px, as in the Medicine book (owner, 10 Dec 2026: the text was small):
// the median label size of a drawing (in its own units) sets its width, never wider than the text column, never taller than 470 px,
// never smaller than build.py made it
function fitSvgs() {
  const W = 718, HMAX = 470, WANT = 12.5;
  for (const svg of document.querySelectorAll('.fig svg, figure .dr svg')) {
    const vb = svg.viewBox && svg.viewBox.baseVal; if (!vb || !vb.width) continue;
    const box = svg.closest('.prt,.prp,.box') ? svg.parentElement.getBoundingClientRect().width : W;
    const now = svg.getBoundingClientRect().width; if (!now) continue;
    const fs = [...svg.querySelectorAll('text,tspan')].filter(t => (t.textContent || '').trim()).map(t => parseFloat(getComputedStyle(t).fontSize)).filter(x => x > 0).sort((a, b) => a - b);
    if (!fs.length) continue;
    const med = fs[Math.floor(fs.length / 2)];                 // in the drawing's own units
    let w = vb.width * WANT / med;
    w = Math.min(w, box, HMAX * vb.width / vb.height);
    if (w > now + 4) { svg.style.width = Math.round(w) + 'px'; svg.style.maxWidth = '100%'; }
  }
}
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 800, height: 1000 } });
  await p.goto('file://' + path.join(OUT, 'pd.html'), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  // Every topic opens a new page, so each topic can be laid out on its own. The book is laid out several ways (topics cut at the full
  // page height or a little lower, so more of a topic goes on to its later pages; topics set a little tighter) and each topic keeps the
  // way that costs least (owner, 10 Dec 2026: «some titles start at the end of a page and some topics end at the beginning of pages»):
  //   room left at the foot of a page (over 60 px), a nearly empty last page, every page, a section's end of less than 200 px carried to
  //   the top of the next page, and a title low on a page whose section runs on.
  const lay = async (hall, tightAll, hlim, tight, cutx) => {
    await p.reload({ waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    await p.evaluate(([a, t, h, tl, cx, d]) => { window.__hall = a; window.__hlim = h || {}; window.__tight = tl || []; window.__loose = {};
      window.__cutx = cx || {}; window.__tightAll = t; if (d) window.__dbg = []; }, [hall, tightAll, hlim, tight, cutx, !!process.env.DBG]);
    if (tightAll) await p.evaluate(() => { window.__tight = [...document.querySelectorAll('article.topic .tt span')].map(s => s.textContent.trim()); });
    await p.evaluate(fitSvgs);
    await p.addScriptTag({ path: path.join(__dirname, 'paginate.js') });
    const n = await p.evaluate(() => window.paginate());
    if (process.env.DBG) fs.writeFileSync(path.join(OUT, 'dbg.txt'), (await p.evaluate(() => window.__dbg)).join('\n'));
    return { n, ends: await p.evaluate(() => window.__topicEnds || []) };
  };
  const cost = e => {
    let c = e.pages * 250 * 250;
    e.gaps.forEach(g => { if (g > 60) c += (g - 60) ** 2; });
    if (e.fill < 40) c += ((40 - e.fill) * 10) ** 2;
    e.tails.forEach(h => { c += ((200 - h) * 3) ** 2; });
    e.low.forEach(y => { c += ((y - 0.6) * 2000) ** 2; });
    return c;
  };
  const CUTS = (process.env.CUTS || '1,0.96,0.92,0.88,0.84').split(',').map(Number);
  const best = {};
  const take = (ends, f, tg) => ends.forEach(e => { const c = cost(e); if (!best[e.tp] || c < best[e.tp].c) best[e.tp] = { c, f, tg, e }; });
  for (const f of CUTS) { const r = await lay(f, false); take(r.ends, f, false); console.log('cut', f, 'pages', r.n); }
  { const r = await lay(1, true); take(r.ends, 1, true); console.log('tighter, pages', r.n); }
  const hlim = {}, tight = [];
  Object.values(best).forEach(b => { if (b.f !== 1) hlim[b.e.tp] = b.f; if (b.tg) tight.push(b.e.tp); });
  // then, topic by topic, a page break that leaves a short section end at the top of the next page is moved up (kept only when the topic
  // costs less that way)
  let r = await lay(1, false, hlim, tight);
  const cutx = {};
  let cur = {}; r.ends.forEach(e => { cur[e.tp] = e; });
  for (let round = 0; round < 3; round++) {
    const tryx = Object.assign({}, cutx);
    let any = false;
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
  let n = r.n;
  const tails = r.ends.reduce((a, e) => a + e.tails.length, 0), low = r.ends.reduce((a, e) => a + e.low.length, 0);
  console.log('chosen: pages', n, '· section tails', tails, '· low titles', low, '· topics cut lower', Object.keys(hlim).length, '· tighter', tight.length);
  fs.writeFileSync(path.join(OUT, 'plan.json'), JSON.stringify({ hlim, tight, cutx, ends: r.ends }));
  const pages = await p.evaluate(() => [...document.querySelectorAll('.pg')].map(pg => {
    const s = document.createElement('div'); s.className = 'sheet'; pg.before(s); s.appendChild(pg);
    const cov = !!pg.querySelector('.cov');
    if (cov) pg.querySelectorAll('.cov li[data-t]').forEach(li => { li.dataset.p = '{{T:' + li.dataset.t + '}}'; });
    if (!cov) {
      s.insertAdjacentHTML('afterbegin', '<div class="rh"><span><b>Pediatric Master Review</b> · 1st edition</span><span></span></div>');
      s.querySelector('.rh span:last-child').textContent = pg.dataset.head || '';
      s.insertAdjacentHTML('beforeend', '<div class="rf"><span>Student Master Note Series</span><b>{{PNO}}</b></div>');
    }
    const top = s.getBoundingClientRect().top, kids = [...pg.children];
    const ch = +((pg.className.match(/\bc(\d+)\b/) || [])[1] || 0);
    return {
      ch, cov, head: pg.dataset.head || '', style: pg.getAttribute('style') || '',
      tps: [...new Set(kids.map(c => c.dataset.tp).filter(Boolean))],
      tt: [...pg.querySelectorAll('.tt span')].map(x => x.textContent.trim()),
      h2: (pg.querySelector('h2') ? pg.querySelector('h2').textContent.replace(/^\s*[\d.]+\s*/, '').trim() : ''),
      bottom: kids.length ? Math.round(Math.max(...kids.map(c => c.getBoundingClientRect().bottom - top))) : 0,
      html: s.outerHTML
    };
  }));
  const css = await p.evaluate(() => document.querySelector('style').textContent);
  fs.writeFileSync(path.join(OUT, 'pages.json'), JSON.stringify({ css, pages }));
  console.log('pages', pages.length, '· saved build/nd/pages.json');
  await b.close();
})();
