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
  let n = 0;
  const lv = {}, base = {}, done = new Set(), tried = new Set();
  for (let pass = 0; pass < 9; pass++) {
    if (pass) { await p.reload({ waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); }
    const tight = Object.keys(lv).filter(t => lv[t] < 0), loose = {};
    Object.keys(lv).forEach(t => { if (lv[t] > 0) loose[t] = lv[t]; });
    await p.evaluate(([t, l, d]) => { window.__tight = t; window.__loose = l; if (d) window.__dbg = []; }, [tight, loose, !!process.env.DBG]);
    await p.evaluate(fitSvgs);
    await p.addScriptTag({ path: path.join(__dirname, 'paginate.js') });
    n = await p.evaluate(() => window.paginate());
    if (process.env.DBG) fs.writeFileSync(path.join(OUT, 'dbg.txt'), JSON.stringify({ tight, loose }) + '\n' + (await p.evaluate(() => window.__dbg)).join('\n'));
    const ends = await p.evaluate(() => window.__topicEnds || []);
    console.log('pass', pass, 'pages', n);
    let changed = false;
    ends.forEach(e => {
      const t = e.tp, l = lv[t] || 0;
      if (!(t in base)) base[t] = e.pages;
      if (done.has(t)) return;
      if (l < 0) { if (e.pages < base[t]) { base[t] = e.pages; done.add(t); } else { lv[t] = 1; changed = true; } return; }
      if (l > 0 && e.pages > base[t]) { lv[t] = l - 1; done.add(t); changed = true; return; }
      if (l === 0 && e.pages > 1 && e.fill < 35 && !tried.has(t)) { tried.add(t); lv[t] = -1; changed = true; return; }
      if (e.fill < 85 && l < 5) { lv[t] = l + 1; changed = true; return; }
      done.add(t);
    });
    if (!changed) break;
    if (pass === 8) {
      Object.keys(lv).forEach(t => { if (!done.has(t) && lv[t] > 0) lv[t] -= 1; if (!done.has(t) && lv[t] < 0) lv[t] = 0; });
      await p.reload({ waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
      const t2 = Object.keys(lv).filter(t => lv[t] < 0), l2 = {}; Object.keys(lv).forEach(t => { if (lv[t] > 0) l2[t] = lv[t]; });
      await p.evaluate(([t, l, d]) => { window.__tight = t; window.__loose = l; if (d) window.__dbg = []; }, [t2, l2, !!process.env.DBG]);
      await p.evaluate(fitSvgs);
      await p.addScriptTag({ path: path.join(__dirname, 'paginate.js') });
      n = await p.evaluate(() => window.paginate());
      if (process.env.DBG) fs.writeFileSync(path.join(OUT, 'dbg.txt'), JSON.stringify({ tight: t2, loose: l2 }) + '\n' + (await p.evaluate(() => window.__dbg)).join('\n'));
    }
  }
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
