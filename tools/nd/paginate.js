// Print book: our own page maker (owner, 29 Nov 2026: «a main title starts at the end of a page, some information starts on a new page as
// one line»; Chrome's own page breaking ignored «keep this sentence with the table», and every rule moved the blank space elsewhere).
// Runs inside the page (render.js). Every chapter becomes .pg sheets of exactly one A4 text area. Blocks are placed in order:
//  · a paragraph that does not fit is cut between lines (at least 2 lines on each side), a list between items, a table between rows
//    (header repeated), a long box between its parts (its title and at least 2 rows / lines stay together);
//  · topic bands, section titles and a short sentence that introduces a table or list go with the start of what follows; a topic band
//    needs MINTOPIC of room under it, otherwise it opens the next page;
//  · a picture, drawing, short box or box pair that does not fit lets the following paragraphs fill the page first and opens the next page
//    (never past a section title); a picture a little too tall is made up to 25 % smaller instead; two paired boxes may come apart;
//  · what is still left at the foot of a page is shared out between the blocks of that page (at most SPREAD each), so pages end level.
window.paginate = function () {
  const MM = 96 / 25.4, HMAX = window.__hmax || 1046, MINTOPIC = (window.__runon ? 105 : 70) * MM, SPREAD = 16, LXPAGE = 4;
  // H = where the current topic's pages are cut: HMAX, or less when pages.js shares a topic out more evenly (window.__hlim per topic,
  // window.__hall for every topic) so that no section ends with a few lines at the top of a page; the page fill still goes to HMAX
  const HLIM = window.__hlim || {}, HALL = window.__hall || 1, CUTX = window.__cutx || {};
  let H = HMAX, HT = HMAX;     // HT = the current topic's cut height; one block may be placed with a lower one (CUTX: pages.js moves a
                               // page break up so that a section does not end with a few lines at the top of the next page)
  // owner, 10 Dec 2026 («some titles start at the end of a page and some topics end at the beginning of pages»): a title never starts
  // below HEADMAX unless its whole section fits under it on the same page, and below HEADSOFT only when its section fills the page to
  // within SECGAP of the foot (at least three lines, items or rows after it). A paragraph, list or table cut by the page foot keeps at least
  // three lines, items or rows on each side (two for a table of tall rows), so no section ends with a stub at the top of a page.
  const HEADSOFT = 0.45 * HMAX, HEADMAX = 0.68 * HMAX, SECGAP = +(window.__secgap || 190);
  // a picture and the text that explains it (the paragraphs and lists after it in its section, up to EXPLMAX px) stay on one page
  const EXPLMAX = 420;
  const sheets = [];
  const holder = document.createElement('div'); holder.id = 'sheets'; document.body.appendChild(holder);
  const newPage = (chap) => { const p = document.createElement('div'); p.className = 'pg ' + chap.className; p.setAttribute('style', chap.getAttribute('style') || ''); p.dataset.head = chap.dataset.head || ''; holder.appendChild(p); sheets.push(p); return p; };
  const used = (pg) => { const l = pg.lastElementChild; if (!l) return 0; return l.getBoundingClientRect().bottom + parseFloat(getComputedStyle(l).marginBottom || 0) - pg.getBoundingClientRect().top; };
  // the last block's own bottom margin may fall below the foot (it is space, not ink)
  const fits = (pg) => { const top = pg.getBoundingClientRect().top; let m = 0; for (const c of pg.children) m = Math.max(m, c.getBoundingClientRect().bottom - top); return m <= H + 1; };
  const isHead = (b) => b.matches('.tt,.tsub,h2,h3,h4');
  // table.osce = the app's OSCE step tables (the app's full text, owner 5 Dec 2026); the print text has none
  const isText = (b) => !isHead(b) && b.matches('p,ul,ol,table.t,table.osce,.box.brk,.abl,.gll');
  const keepNext = (b, nx) => isHead(b) || (!!nx && b.matches('p') && nx.matches('table,ul,ol,.ladder,.pr') && b.textContent.length < 260);

  // ---- splitting: returns the part that goes to the next page, or null (nothing is changed then) -------------------------
  function lines(el) {
    const r = document.createRange(); r.selectNodeContents(el);
    const out = [];
    [...r.getClientRects()].forEach(q => { if (q.height < 2) return; const l = out.find(x => Math.abs(x.top - q.top) < 3); if (l) l.bottom = Math.max(l.bottom, q.bottom); else out.push({ top: q.top, bottom: q.bottom }); });
    return out.sort((a, b) => a.top - b.top);
  }
  function splitText(el, pg) {
    let ls = lines(el); if (ls.length < 4) return null;
    const lim = pg.getBoundingClientRect().top + H, m = ls.length >= 6 ? 3 : 2;
    let n = ls.filter(l => l.bottom <= lim).length;
    if (n > ls.length - m) n = ls.length - m;
    if (n < m) return null;
    window.scrollBy(0, ls[n].top - 300);              // the line must be on the screen for caretRangeFromPoint
    ls = lines(el);
    const c = document.caretRangeFromPoint(el.getBoundingClientRect().left + 1, ls[n].top + 2);
    if (!c || !el.contains(c.startContainer)) return null;
    const r = document.createRange(); r.setStart(c.startContainer, c.startOffset); r.setEnd(el, el.childNodes.length);
    const b = el.cloneNode(false); b.appendChild(r.extractContents());
    el.classList.add('splitA'); b.classList.add('splitB');
    if (!fits(pg)) { join(el, b); return null; }
    return b;
  }
  // rows taller than 14 mm on average (Pediatrics tables hold lists in their cells): one row on each side is enough
  const tallRows = rows => rows.length > 1 && (rows[rows.length - 1].getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top) / rows.length > 14 * MM;
  function splitRows(rows, pg, make) {
    const m = tallRows(rows) ? (rows.length >= 4 ? 2 : 1) : (rows.length >= 6 ? 3 : 2);
    if (rows.length < 2 * m) return null;
    const lim = pg.getBoundingClientRect().top + H;
    let k = rows.length;
    while (k > 0 && rows[k - 1].getBoundingClientRect().bottom > lim) k--;
    if (rows.length - k < m) k = rows.length - m;
    if (k < m) return null;
    return make(rows.slice(k));
  }
  function split(b, pg) {
    let out = null;
    if (b.matches('p')) return splitText(b, pg);
    if (b.matches('.abl,.gll')) return null;      // laid out by columns()
    if (b.matches('ul,ol')) {
      const items = [...b.children];
      out = splitRows(items, pg, rest => { const c = b.cloneNode(false); rest.forEach(x => c.appendChild(x)); if (b.matches('ol')) { const st = (+b.getAttribute('start') || 1) + items.length - rest.length; c.setAttribute('start', st); c.style.counterReset = 'o ' + (st - 1); } c.classList.add('splitB'); return c; });
    } else if (b.matches('table')) {
      const body = b.tBodies[0]; if (!body) return null;
      // both parts keep the same column widths (a continued table must look like the same table)
      if (!b.querySelector(':scope>colgroup')) {
        const cells = [...(b.tHead ? b.tHead.rows[0] : body.rows[0]).cells];
        if (cells.every(c => (c.colSpan || 1) === 1)) {
          const W = b.getBoundingClientRect().width, cg = document.createElement('colgroup');
          cells.forEach(c => { const col = document.createElement('col'); col.style.width = (100 * c.getBoundingClientRect().width / W).toFixed(2) + '%'; cg.appendChild(col); });
          b.prepend(cg); b.style.tableLayout = 'fixed';
        }
      }
      out = splitRows([...body.rows], pg, rest => { const c = b.cloneNode(false); c._head = b._head; const cg = b.querySelector(':scope>colgroup'); if (cg) c.appendChild(cg.cloneNode(true)); if (b.tHead) c.appendChild(b.tHead.cloneNode(true)); const tb = document.createElement('tbody'); rest.forEach(x => tb.appendChild(x)); c.appendChild(tb); c.removeAttribute('data-fl'); return c; });
    } else if (b.matches('.box')) {
      const kids = [...b.children], lim = pg.getBoundingClientRect().top + H;
      let k = kids.length;
      while (k > 0 && kids[k - 1].getBoundingClientRect().bottom > lim) k--;
      const c = b.cloneNode(false); c.classList.add('boxcont'); c.classList.remove('brk'); c.removeAttribute('data-fl');
      // the part cut by the page foot may itself be cut between its rows, items or lines
      let inner = null;
      const part = kids[k];
      if (part && part.getBoundingClientRect().top < lim - 10 * MM) {
        if (part.matches('.rs')) inner = splitRows([...part.children], pg, rest => { const d = part.cloneNode(false); rest.forEach(x => d.appendChild(x)); return d; });
        else if (part.matches('p,ul,ol,table')) inner = split(part, pg);
      }
      const content = k + (inner ? 1 : 0) - (kids[0] && kids[0].matches('.bh') ? 1 : 0);
      if (content < 1 || (!inner && k >= kids.length)) { if (inner) join(part, inner); return null; }
      if (inner) c.appendChild(inner);
      kids.slice(k + (inner ? 1 : 0)).forEach(x => c.appendChild(x));
      if (!c.children.length) return null;
      out = c;
    }
    if (out && !fits(pg)) { join(b, out); return null; }
    return out;
  }
  // a picture beside its text (.pr: .prt text | .prp picture): the picture stays on this page with the part of the text that fits;
  // the rest of the text continues on the next page at the full width (returns those blocks, or null when nothing is changed)
  function splitPair(b, pg) {
    const tc = b.querySelector(':scope>.prt'), pc = b.querySelector(':scope>.prp');
    if (!tc || !pc) return null;
    const lim = pg.getBoundingClientRect().top + H;
    if (b.getBoundingClientRect().top + pc.getBoundingClientRect().height > lim - 2) return null;
    const kids = [...tc.children];
    const k = kids.findIndex(x => x.getBoundingClientRect().bottom > lim - 1);
    if (k < 0) return null;
    const moved = kids.slice(k + 1); moved.forEach(x => x.remove());
    const restore = () => moved.forEach(x => tc.appendChild(x));
    const x = kids[k];
    let part = (x.matches('p,ul,ol,table,.box') && x.getBoundingClientRect().top < lim - 12 * MM) ? split(x, pg) : null;
    let out;
    if (part) out = [part, ...moved];
    else {
      if (k === 0) { restore(); return null; }
      x.remove();
      if (!fits(pg)) { tc.appendChild(x); restore(); return null; }
      out = [x, ...moved];
    }
    // the text left beside the picture must be worth it: at least half the picture's height or 30 mm
    if (tc.getBoundingClientRect().height < Math.min(30 * MM, pc.getBoundingClientRect().height / 2)) {
      if (part) join(x, part); else tc.appendChild(x);
      restore(); return null;
    }
    out.forEach(o => o.classList.remove('splitB'));
    return out;
  }
  function join(a, b) {     // undo a split
    if (a.matches('table')) { const tb = a.tBodies[0]; [...b.tBodies[0].rows].forEach(r => tb.appendChild(r)); }
    else if (a.matches('.box')) {
      const first = b.firstElementChild, last = a.lastElementChild;
      if (first && last && first !== last && first.tagName === last.tagName && first.className.replace('splitB', '').trim() === last.className.replace('splitA', '').trim() && first.matches('.rs,ul,ol,p,table')) { join(last, first); }
      while (b.firstChild) a.appendChild(b.firstChild);
    } else { while (b.firstChild) a.appendChild(b.firstChild); a.normalize(); a.classList.remove('splitA'); }
    b.remove();
  }
  // the book's Abbreviations and Glossary (two columns each): columns laid out here, entry by entry (owner, 2 Dec 2026). CSS columns
  // lost entries when Chrome printed them inside a fixed page. A page that is not the list's last fills its columns to the foot one after
  // the other; a letter heading never ends a column; the list's last page uses the lowest column height that still holds its entries,
  // so its columns end about level.
  function columns(b, room) {
    const kids = [...b.children]; kids.forEach(k => k.remove());
    const wrap = document.createElement('div'); wrap.className = 'lcs';
    const cols = [...Array(2)].map(() => { const c = document.createElement('div'); c.className = 'lc'; wrap.appendChild(c); return c; });
    b.appendChild(wrap);
    // the height of a column's entries (the columns are stretched to the tallest one for their dividing lines)
    const h = c => { const l = c.lastElementChild; return l ? l.getBoundingClientRect().bottom - c.getBoundingClientRect().top : 0; };
    const fill = T => {
      cols.forEach(c => c.replaceChildren());
      let i = 0;
      for (const col of cols) {
        while (i < kids.length) { col.appendChild(kids[i]); if (h(col) > T) { kids[i].remove(); break; } i++; }
        while (col.lastElementChild && col.lastElementChild.matches('.lt')) { col.lastElementChild.remove(); i--; }
      }
      return i;
    };
    const i = fill(room);
    if (i < kids.length) { const rest = b.cloneNode(false); kids.slice(i).forEach(k => rest.appendChild(k)); return rest; }
    let lo = 0, hi = room;
    for (let n = 0; n < 16; n++) { const m = (lo + hi) / 2; if (fill(m) >= kids.length) hi = m; else lo = m; }
    fill(hi);
    return null;
  }
  // a pair can start here: its picture fits and so does the start of its text (the rest of the text may continue on the next page)
  function pairStarts(b, pg) {
    if (!b.matches('.pr')) return false;
    const tc = b.querySelector(':scope>.prt'), pc = b.querySelector(':scope>.prp'), f = tc && tc.firstElementChild;
    if (!pc || !f) return false;
    const room = pg.getBoundingClientRect().top + H - b.getBoundingClientRect().top;
    return pc.getBoundingClientRect().height <= room - 2 && minStart(f) <= room - 2 && room > 40 * MM;
  }
  // the least of a block that must come right after a title
  function minStart(b, loose) {
    const t = b.getBoundingClientRect().top, n = 3;
    let h = b.getBoundingClientRect().height;
    if (b.matches('p')) { const ls = lines(b); if (ls.length >= n + 2) h = ls[n - 1].bottom - t; }
    else if (b.matches('ul,ol') && b.children.length >= 4 && tallRows([...b.children])) h = b.children[1].getBoundingClientRect().bottom - t;
    else if (b.matches('ul,ol') && b.children.length >= n + 2) h = b.children[n - 1].getBoundingClientRect().bottom - t;
    else if (b.matches('table') && b.tBodies[0] && b.tBodies[0].rows.length >= 4 && tallRows([...b.tBodies[0].rows])) h = b.tBodies[0].rows[1].getBoundingClientRect().bottom - t;
    else if (b.matches('table') && b.tBodies[0] && b.tBodies[0].rows.length >= n + 3) h = b.tBodies[0].rows[n - 1].getBoundingClientRect().bottom - t;
    else if (b.matches('.abl,.gll')) h = Math.min(h, 30 * MM);
    else if (b.matches('.box') && b.children.length >= 3) h = b.children[Math.min(2, b.children.length - 1)].getBoundingClientRect().bottom - t;
    return h;
  }
  function blocksOf(chap) {
    const out = [], tight = window.__tight || [], loose = window.__loose || {};
    let sec = 0, nb = 0;
    const walk = (el, tp) => [...el.children].forEach(c => {
      let t2 = tp;
      if (c.matches('section.sec')) sec++;
      if (c.matches('article.topic')) nb = 0;
      if (c.matches('article.topic')) { const s = c.querySelector('.tt span'); t2 = s ? s.textContent.trim() : tp; }
      if (c.matches('article.topic,section.sec,.fwrap,div.xsec,div.xrow,div.two,.unpair,.tb,.endm')) walk(c, t2);
      else { c.dataset.sec = sec; c.dataset.bid = (t2 || '') + ':' + (nb++); if (t2) { c.dataset.tp = t2; if (tight.includes(t2)) c.classList.add('tg'); if (loose[t2]) c.style.setProperty('--lx', loose[t2]); } out.push(c); }
    });
    // the book's Abbreviations and Glossary are not topics (they are never set tighter or looser)
    walk(chap, '');
    return out;
  }
  function spread(pg) {
    const kids = [...pg.children]; if (kids.length < 3) return;
    const left = H - used(pg); if (left <= 2) return;
    const each = Math.min(SPREAD, left / (kids.length - 1));
    const base = kids.map(k => parseFloat(getComputedStyle(k).marginTop) || 0);
    const set = d => kids.slice(1).forEach((k, i) => k.style.setProperty('margin-top', (base[i + 1] + d) + 'px', 'important'));
    let d = each; set(d);
    for (let n = 0; n < 60 && !fits(pg); n++) { d -= 0.5; set(d); }
  }
  // a picture drawn at a share of its own size (k = 1: as made); the first sizes are kept on the elements
  function figScale(f, k) {
    const sv = f.matches('.fig') && f.querySelector(':scope>svg');
    if (sv) { if (!sv.dataset.fw0) sv.dataset.fw0 = sv.getBoundingClientRect().width; sv.style.width = (sv.dataset.fw0 * k) + 'px'; }
    f.querySelectorAll('.lbw, .fp').forEach(x => { if (!/mm/.test(x.style.width || '') || (x.parentElement && x.parentElement.closest('.lbw'))) return;
      if (!x.dataset.fw0) { x.dataset.fw0 = parseFloat(x.style.width); x.dataset.fh0 = parseFloat(x.style.height); }
      x.style.width = (x.dataset.fw0 * k) + 'mm'; x.style.height = (x.dataset.fh0 * k) + 'mm'; });
  }
  function shrink(b, room) {
    if (b.matches('.pr')) {        // a pair is as tall as its picture: the picture is made up to 25 % smaller
      const pc = b.querySelector(':scope>.prp'), tc = b.querySelector(':scope>.prt');
      if (!pc || !tc || pc.getBoundingClientRect().height <= tc.getBoundingClientRect().height + 1) return false;
      const k2 = Math.max(room - 1, tc.getBoundingClientRect().height) / pc.getBoundingClientRect().height; if (k2 < 0.75 || k2 >= 1) return false;
      picScale(b, (+b.dataset.s || 1) * k2);
      return true;
    }
    const h = b.getBoundingClientRect().height; if (h <= room) return true;
    const k = room / h; if (k < 0.75) return false;
    b.querySelectorAll('.lbw, .fp').forEach(x => { if (!/mm/.test(x.style.width || '') || (x.parentElement && x.parentElement.closest('.lbw'))) return; x.style.width = (parseFloat(x.style.width) * k) + 'mm'; x.style.height = (parseFloat(x.style.height) * k) + 'mm'; });
    const sv = b.matches('.fig') && b.querySelector(':scope>svg'); if (sv) sv.style.width = (sv.getBoundingClientRect().width * k) + 'px';
    return true;
  }


  // ---- a picture beside its text, matched to it (owner, 8 Dec 2026: «Please don't do such bad placing of images»: a picture stood beside
  // a table twice its height, with an empty column under it). Every pair is measured on a page before the pages are made:
  //  · the picture is made up to 20 % smaller or 35 % larger (at most 72 × 100 mm), so that picture and text end level;
  //  · text much taller than the picture is cut where it is as tall as the picture (between blocks, list items or the rows of a
  //    two-column table); the rest goes on under the pair at the full width (a table goes on with its first column as wide);
  //  · text much shorter takes the next paragraphs, lists, small tables or boxes of its section beside the picture;
  //  · a picture that still cannot be matched (beside a wide comparison table) goes under its text, its caption beside it.
  const PMAXW = 72 * MM, PMAXH = 100 * MM, LEVEL = 6 * MM;
  const picBoxes = pr => [...pr.querySelectorAll('.prp .fp, .prp .lbw')].filter(x => /mm/.test(x.style.width || '') && !(x.parentElement && x.parentElement.closest('.lbw')));
  const ncols = t => { const r = t.rows[0]; return r ? [...r.cells].reduce((a, c) => a + (c.colSpan || 1), 0) : 0; };
  function picScale(pr, s) {
    const bx = picBoxes(pr); let w = 0;
    bx.forEach(x => { if (!x.dataset.w0) { x.dataset.w0 = parseFloat(x.style.width); x.dataset.h0 = parseFloat(x.style.height); }
      x.style.width = (x.dataset.w0 * s).toFixed(2) + 'mm'; x.style.height = (x.dataset.h0 * s).toFixed(2) + 'mm'; w = Math.max(w, x.dataset.w0 * s); });
    if (pr.classList.contains('prow')) w = bx.reduce((a, x) => a + x.dataset.w0 * s, 0) + 4 * (bx.length - 1);   // pictures side by side
    pr.style.setProperty('--pw', Math.max(46, w).toFixed(2) + 'mm'); pr.dataset.s = s;
  }
  // picture and text of a pair end level: the picture's scale moves within its limits (returns text height − picture height)
  function level(pr) {
    const tc = pr.querySelector(':scope>.prt'), pc = pr.querySelector(':scope>.prp');
    const bx = picBoxes(pr); if (!bx[0].dataset.w0) picScale(pr, 1);
    const imgH = pr.classList.contains('prow') ? Math.max(...bx.map(x => x.dataset.h0 * MM)) : bx.reduce((a, x) => a + x.dataset.h0 * MM, 0), lo = +pr.dataset.smin, hi = +pr.dataset.smax;
    let s = +pr.dataset.s || 1;
    for (let n = 0; n < 6; n++) {
      picScale(pr, s); const d = tc.getBoundingClientRect().height - pc.getBoundingClientRect().height;
      if (Math.abs(d) < 0.8 * MM) break;
      const s2 = Math.min(hi, Math.max(lo, s + d / imgH)); if (Math.abs(s2 - s) < 0.004) break; s = s2;
    }
    picScale(pr, s);
    return tc.getBoundingClientRect().height - pc.getBoundingClientRect().height;
  }
  // the places where the text beside a picture can be cut, from the most text kept beside it to the least
  function cutsOf(tc) {
    const kids = [...tc.children], out = [];
    for (let j = kids.length - 1; j >= 0; j--) {
      const e = kids[j];
      if (e.matches('ul,ol') && e.children.length >= 2) for (let m = e.children.length - 2; m >= 0; m--) out.push({ el: e, m, j, kind: 'li' });
      if (e.matches('table.t') && e.tBodies.length === 1 && ncols(e) <= 3 && !e.querySelector('[rowspan]') && e.tBodies[0].rows.length >= 2)
        for (let m = e.tBodies[0].rows.length - 2; m >= 0; m--) out.push({ el: e, m, j, kind: 'tr' });
      // never right after a short sentence that introduces the next list or table
      if (j >= 1 && !(kids[j - 1].matches('p,h3,h4') && (kids[j - 1].matches('h3,h4') || (e.matches('table,ul,ol') && kids[j - 1].textContent.length < 260)))) out.push({ j, kind: 'blk' });
    }
    return out;
  }
  // applies a cut: the text after it leaves the pair (returned in order); undo() puts it back
  function applyCut(tc, c) {
    const kids = [...tc.children];
    if (c.kind === 'blk') { const rest = kids.slice(c.j); rest.forEach(x => x.remove()); return { rest, undo: () => rest.forEach(x => tc.appendChild(x)) }; }
    const after = kids.slice(c.j + 1); after.forEach(x => x.remove());
    const e = c.el, two = e.cloneNode(false);
    if (c.kind === 'li') {
      [...e.children].slice(c.m + 1).forEach(x => two.appendChild(x));
      if (e.matches('ol')) two.setAttribute('start', (parseInt(e.getAttribute('start') || '1', 10) + c.m + 1));
      return { rest: [two, ...after], undo: () => { [...two.children].forEach(x => e.appendChild(x)); after.forEach(x => tc.appendChild(x)); } };
    }
    const tb = document.createElement('tbody'); two.appendChild(tb);
    [...e.tBodies[0].rows].slice(c.m + 1).forEach(r => tb.appendChild(r));
    e.classList.add('wrapA'); two.classList.add('wrapB'); if (e.tHead) two._head = e.tHead;   // shown again if the rest opens a page
    return { rest: [two, ...after], table: [e, two],
      undo: () => { [...tb.rows].forEach(r => e.tBodies[0].appendChild(r)); e.classList.remove('wrapA'); after.forEach(x => tc.appendChild(x)); } };
  }
  function fitPairs() {
    const tight = window.__tight || [], loose = window.__loose || {};
    document.querySelectorAll('section.chap').forEach(chap => {
      const sc = document.createElement('div'); sc.className = 'pg ' + chap.className; sc.setAttribute('style', chap.getAttribute('style') || '');
      document.body.appendChild(sc);
      [...chap.querySelectorAll('.pr')].forEach(pr => fitPair(pr, sc, tight, loose));
      sc.remove();
    });
  }
  function fitPair(pr, sc, tight, loose) {
    const tc = pr.querySelector(':scope>.prt'), pc = pr.querySelector(':scope>.prp'), bx = picBoxes(pr);
    if (!tc || !pc || !bx.length || !tc.children.length) return;
    const art = pr.closest('article.topic'), ts = art && art.querySelector('.tt span'), tp = ts ? ts.textContent.trim() : '';
    const mark = document.createComment('pr'); pr.before(mark);
    if (loose[tp]) pr.style.setProperty('--lx', loose[tp]);
    if (tight.includes(tp)) pr.classList.add('tg');
    sc.appendChild(pr);
    picScale(pr, 1);
    const w0 = Math.max(...bx.map(x => +x.dataset.w0)), h0 = Math.max(...bx.map(x => +x.dataset.h0));
    pr.dataset.smax = Math.max(1, Math.min(1.35, PMAXW / (w0 * MM), PMAXH / (h0 * MM)));
    pr.dataset.smin = Math.min(1, Math.max(0.75, 30 / h0));
    let gap = level(pr), rest = [], table = null;
    // too little text: the next blocks of the section come beside the picture
    const pullable = e => e && e.matches('p,ul,ol,.box,table.t') && !e.matches('.tt,.tsub') && !e.querySelector('figure,.fig,img,svg') &&
      !(e.matches('table.t') && ncols(e) > 3) && !(e.matches('.box') && e.querySelector('table.t') && [...e.querySelectorAll('table.t')].some(t => ncols(t) > 3));
    while (gap < -LEVEL && pullable(mark.nextElementSibling)) {
      const e = mark.nextElementSibling; tc.appendChild(e); gap = level(pr);
      if (gap > LEVEL) break;
    }
    // two pictures under each other beside too little text: side by side
    if (gap < -LEVEL && bx.length >= 2) { pr.classList.add('prow'); const g2 = level(pr); if (Math.abs(g2) < Math.abs(gap)) gap = g2; else { pr.classList.remove('prow'); gap = level(pr); } }
    if (gap > 10 * MM) {             // too much text: cut it where text and picture end most nearly level (blank under the text counts more)
      let bestC = null, bestCost = Infinity;
      for (const c of cutsOf(tc)) {
        const r = applyCut(tc, c), g = level(pr); r.undo();
        const cost = g >= 0 ? g : -1.4 * g;
        if (cost < bestCost - 0.5 * MM) { bestCost = cost; bestC = c; }
        if (g < -2 * LEVEL) break;  // the next cuts keep even less text
      }
      if (bestC && bestCost <= 15 * MM) { const r = applyCut(tc, bestC); rest = r.rest; table = r.table; }
      gap = level(pr);
    }
    if (table) {                    // the table goes on under the pair with its first columns as wide as beside the picture
      const n = ncols(table[0]), row = [...table[0].rows].find(r => r.cells.length === n);
      if (row && n > 1) { const cg = document.createElement('colgroup');
        cg.innerHTML = [...row.cells].slice(0, -1).map(c => '<col style="width:' + (c.getBoundingClientRect().width / MM).toFixed(1) + 'mm">').join('') + '<col>';
        table[1].prepend(cg); }
    }
    const far = Math.abs(gap) > 15 * MM && !(gap < 0 && tc.getBoundingClientRect().height >= 0.55 * pc.getBoundingClientRect().height);
    if (window.__dbg) window.__dbg.push(['FIT', tp, (pc.querySelector('figcaption') || pc).textContent.trim().slice(0, 40), 'gap', Math.round(gap / MM), 'T', Math.round(tc.getBoundingClientRect().height / MM), 'P', Math.round(pc.getBoundingClientRect().height / MM), 's', (+pr.dataset.s).toFixed(2), 'rest', rest.length, far ? 'FROW' : '', pr.classList.contains('prow') ? 'ROW' : ''].join(' '));
    mark.replaceWith(pr);
    let at = pr;
    rest.forEach(x => { at.after(x); at = x; });
    if (rest.length) pr.classList.add('prc');
    if (far) {
      // still far from level: the text keeps the full width, the picture follows, larger, with its caption beside it
      picScale(pr, Math.max(1, Math.min(1.7, 100 / w0, 72 / h0)));
      [...tc.children].forEach(x => pr.before(x));
      [...pc.children].forEach(f => { f.classList.add('fside'); at.after(f); at = f; });
      pr.remove();
    }
  }

  fitPairs();
  document.querySelectorAll('section.chap').forEach(chap => {
    H = HT = HMAX;
    const cov = chap.querySelector('.cov');
    const slim = cov && cov.matches('.slim');      // print book: a slim band at the top of the chapter's first page, no cover page
    if (cov && !slim) newPage(chap).appendChild(cov);
    let pg0 = null; if (slim) { pg0 = newPage(chap); pg0.appendChild(cov); }
    const bl = blocksOf(chap);
    let pg = pg0 || newPage(chap);
    const D = window.__dbg ? (...a) => window.__dbg.push(a.join(' ')) : () => {};
    const nm = b => (b.tagName + '.' + b.className + ' ' + (b.textContent || '').trim().slice(0, 40)).replace(/\s+/g, ' ');
    const turn = (why) => { D('TURN', sheets.length, why || '', 'used', Math.round(used(pg))); pg.dataset.mid = '1'; pg = newPage(chap); };     // filled and spread when every page is made
    // the block that opens the next page takes along the titles (and introducing sentence) left at the foot of this one
    const turnFor = () => {
      const tail = []; let l = pg.lastElementChild;
      while (l && l.dataset.keep === '1') { tail.unshift(l); l = l.previousElementSibling; }
      if (tail.length && tail.length < pg.children.length) { tail.forEach(x => x.remove()); turn(); tail.forEach(x => pg.appendChild(x)); }
      else turn();
    };
    let i = 0, guard = 0;
    while (i < bl.length && guard++ < 5000) {
      const b = bl[i];
      H = HT;
      if (CUTX[b.dataset.bid] && !b.dataset.cutdone) { H = HT - CUTX[b.dataset.bid]; b.dataset.cutdone = '1'; }
      if (!pg.children.length && b.matches('table.wrapB') && b._head && !b.tHead) b.insertBefore(b._head.cloneNode(true), b.tBodies[0]);
      if (keepNext(b, bl[i + 1])) {
        let j = i; while (j < bl.length && keepNext(bl[j], bl[j + 1])) j++;
        if (b.matches('.tt')) H = HT = Math.round(HMAX * (HLIM[b.dataset.tp] || HALL));
        if (b.matches('.tt') && !window.__runon && pg.children.length && !(pg.children.length === 1 && pg.firstElementChild.matches('.cov.slim'))) pg = newPage(chap);
        // print book (owner, 12 Dec 2026: ≤ 250 pages): a topic follows on the same page when MINTOPIC is left under its title (window.__runon)     // every topic starts on a new page (owner, 29 Nov 2026)
        const chain = bl.slice(i, j), next = bl[j], before = pg.children.length;
        chain.forEach(c => pg.appendChild(c));
        let ok = fits(pg);
        if (ok && b.matches('.tt') && before && H - used(pg) < MINTOPIC) ok = false;
        // a title low on the page (owner, 10 Dec 2026): allowed when its whole section fits under it; otherwise never below HEADMAX, and
        // below HEADSOFT only when its section fills the rest of the page (a title with a few lines and then an empty foot, or a foot that
        // the page fill opens up, reads as «a title at the end of the page»)
        const loose = false;
        if (ok && before && !b.matches('.tt')) {
          const top = pg.getBoundingClientRect().top, y = b.getBoundingClientRect().top - top;
          if (y > HEADSOFT) {
            const sid = next && next.dataset.sec, add = []; let k = j, foot = used(pg), whole = false;
            while (k < bl.length && sid && bl[k].dataset.sec === sid && !bl[k].matches('.tt')) {
              const x = bl[k]; pg.appendChild(x); add.push(x);
              if (fits(pg)) { foot = used(pg); k++; if (k >= bl.length || bl[k].dataset.sec !== sid || bl[k].matches('.tt')) whole = true; continue; }
              const room = H - (x.getBoundingClientRect().top - top) - (parseFloat(getComputedStyle(x).marginTop) || 0);
              if ((x.matches('p,ul,ol,table') && minStart(x) <= room) || (x.matches('.box') && room > 30 * MM)) foot = H - 40;
              break;
            }
            add.forEach(x => x.remove());
            if (!whole && (y > HEADMAX || H - foot > SECGAP)) ok = false;
            D('HEAD', nm(b), 'y', Math.round(y), 'foot', Math.round(foot), 'whole', whole, ok ? 'ok' : 'TURN');
          }
        }
        if (ok && next && next.matches('.pair')) {       // a box pair after a title: the two boxes go one under the other when the pair does not fit
          pg.appendChild(next); const fitsPair = fits(pg); next.remove();
          if (!fitsPair) { chain.forEach(c => c.remove()); const kids = [...next.children]; kids.forEach(k => k.classList.add('brk')); bl.splice(j, 1, ...kids); continue; }
        }
        if (ok && next) {                                // the next block fits whole, or at least its first part (2 lines, rows or items)
          const u0 = used(pg); pg.appendChild(next);
          ok = fits(pg) || (isText(next) && u0 + parseFloat(getComputedStyle(next).marginTop || 0) + minStart(next, loose) <= H - 2) || pairStarts(next, pg);
          next.remove();
        }
        if (!ok && before) { chain.forEach(c => c.remove()); turn('chain ' + nm(b) + ' next ' + (next ? nm(next) : '')); chain.forEach(c => pg.appendChild(c)); }
        chain.forEach(c => { c.dataset.keep = '1'; });
        i = j; continue;
      }
      if (b.matches('.abl,.gll')) {
        pg.appendChild(b);
        const room = H - (b.getBoundingClientRect().top - pg.getBoundingClientRect().top) - 2;
        if (room < 25 * MM && pg.children.length > 1) { b.remove(); turnFor(); continue; }
        const rest = columns(b, room);
        if (rest) { turn(); bl[i] = rest; continue; }
        i++; continue;
      }
      pg.appendChild(b);
      if (fits(pg)) { i++; continue; }
      if (b.matches('.pr')) {
        const rest = splitPair(b, pg);
        if (rest) {
          rest.forEach(x => { if (b.dataset.tp) x.dataset.tp = b.dataset.tp; if (b.classList.contains('tg')) x.classList.add('tg'); const lx = b.style.getPropertyValue('--lx'); if (lx) x.style.setProperty('--lx', lx); });
          bl.splice(i + 1, 0, ...rest); turn('pair'); i++; continue;
        }
      }
      if (pg.children.length === 1) { i++; continue; }                 // taller than a page by itself
      // (owner, 10 Dec 2026, on «Reading the chart» in 1.1: «the text speaks about the chart, how can it be on another page»): the
      // paragraphs and lists that follow a picture in its section, up to the next box, table or title, are not cut from it. The page is
      // first set a little closer (--px below 0) and then the picture made up to 15 % smaller; if that is not enough, the picture (with
      // its title) opens the next page together with its text.
      if (b.matches('p,ul,ol')) {
        let f = b.previousElementSibling; while (f && f.matches('p,ul,ol')) f = f.previousElementSibling;
        if (f && f.matches('.fig,figure') && f.dataset.sec === b.dataset.sec) {
          let e = i + 1; while (e < bl.length && bl[e].matches('p,ul,ol') && bl[e].dataset.sec === b.dataset.sec) e++;
          const more = bl.slice(i + 1, e); more.forEach(x => pg.appendChild(x));
          const expl = used(pg) - (f.getBoundingClientRect().bottom - pg.getBoundingClientRect().top);
          D('FIGTEXT', nm(f), 'text', Math.round(expl), 'over', Math.round(used(pg) - H));
          if (expl <= EXPLMAX) {
            const h0 = H; H = HMAX; const kids = [...pg.children]; let v0 = null;
            for (const k of [1, 0.92, 0.85]) {
              figScale(f, k);
              for (const v of [0, -1, -2, -2.5]) { kids.forEach(x => x.style.setProperty('--px', v)); if (fits(pg)) { v0 = v; break; } }
              if (v0 !== null) break;
            }
            H = h0;
            if (v0 !== null) { if (v0 < 0) pg.dataset.sq = v0; else kids.forEach(x => x.style.removeProperty('--px')); i = e; continue; }
            kids.forEach(x => x.style.removeProperty('--px')); figScale(f, 1);
            more.forEach(x => x.remove()); b.remove();
            // the picture opens the next page with the titles kept before it and the text already under it
            const grp = [];
            for (let x = pg.lastElementChild; x && x !== f; x = x.previousElementSibling) grp.unshift(x);
            grp.unshift(f); for (let x = f.previousElementSibling; x && x.dataset.keep === '1'; x = x.previousElementSibling) grp.unshift(x);
            if (grp[0] !== pg.firstElementChild) { grp.forEach(x => x.remove()); turn('picture with its text'); grp.forEach(x => pg.appendChild(x)); continue; }
            pg.appendChild(b);
          } else more.forEach(x => x.remove());
        }
      }
      if (isText(b)) { const rest = split(b, pg); if (rest) { turn(); bl[i] = rest; continue; } }
      b.remove();
      const room = H - used(pg);
      if (b.matches('.pair')) { const kids = [...b.children]; kids.forEach(k => k.classList.add('brk')); bl.splice(i, 1, ...kids); continue; }
      if (b.matches('figure,.fig') && shrink(b, room - 3 * MM)) { pg.appendChild(b); if (fits(pg)) { i++; continue; } b.remove(); }
      if (b.matches('.pr')) { pg.appendChild(b); const s0 = +b.dataset.s || 1;
        if (shrink(b, room - 3 * MM) && fits(pg)) { i++; continue; }
        picScale(b, s0); b.remove(); }
      // following paragraphs fill this page first; the piece opens the next page
      // (not past a picture: the text after a picture explains it, owner, 10 Dec 2026)
      if (!isText(b) && !b.matches('.fig,figure') && room > 20 * MM) {   // only paragraphs, lists and tables move up past a short box
        let k = i + 1, done = false;
        while (k < bl.length && bl[k].matches('p,ul,ol,table.t,table.osce') && !keepNext(bl[k], bl[k + 1])) {
          pg.appendChild(bl[k]);
          if (fits(pg)) { k++; continue; }
          const rest = split(bl[k], pg);
          if (rest) { const moved = bl.slice(i + 1, k + 1); bl.splice(i, k - i + 1, ...moved, b, rest); i += moved.length; done = true; break; }
          bl[k].remove(); break;
        }
        if (!done && k > i + 1) { const moved = bl.slice(i + 1, k); bl.splice(i, k - i, ...moved, b); i += moved.length; done = true; }
        if (done) { turn(); continue; }
      }
      // a box may continue on the next page when a good part of it fits here
      if (b.matches('.box') && room > 28 * MM) { pg.appendChild(b); const rest = split(b, pg); if (rest) { turn(); bl[i] = rest; continue; } b.remove(); }
      D('turnFor', nm(b), 'room', Math.round(room));
      turnFor();
    }
  });
  document.querySelectorAll('section.chap').forEach(c => c.remove());
  H = HMAX;
  // what pages.js weighs for each topic (before the page fill): pages, the last page's fill, the room left at the foot of the other pages,
  // section tails (the end of a section that runs on to the next page, when it is short there: height in px) and titles low on a page
  // whose section runs on to the next page (position as a fraction of the page)
  const isT = c => c.matches('h2,h3,h4,.tt,.tsub');
  const T = {};
  sheets.forEach((s, i) => {
    const kids = [...s.children], f0 = kids.find(c => c.dataset.tp), tp = f0 && f0.dataset.tp;
    if (!tp) return;
    const t = T[tp] || (T[tp] = { tp, pages: 0, gaps: [], tails: [], tbid: [], low: [], last: 0 });
    t.pages++; const u = used(s); t.last = Math.round(100 * u / HMAX); t.gaps.push(HMAX - u);
    const nx = sheets[i + 1], nk = nx ? [...nx.children] : [];
    const same = nx && nk.length && !nk.some(c => c.matches('.tt,.cov')) && nk.some(c => c.dataset.tp === tp);
    if (!same) { t.gaps.pop(); return; }
    let k = 0; while (k < nk.length && !isT(nk[k])) k++;
    const nlast = !sheets[i + 2] || [...sheets[i + 2].children].some(c => c.matches('.tt,.cov')) || ![...sheets[i + 2].children].some(c => c.dataset.tp === tp);
    if (k > 0 && (k < nk.length || nlast)) { const h = nk[k - 1].getBoundingClientRect().bottom - nx.getBoundingClientRect().top;
      if (h < 200) { t.tails.push(Math.round(h)); t.tbid.push(kids[kids.length - 1].dataset.bid); } }
    const top = s.getBoundingClientRect().top, secs = new Set(nk.slice(0, Math.max(k, 1)).map(c => c.dataset.sec));
    kids.filter(c => c.matches('h2')).forEach(h2 => { const y = (h2.getBoundingClientRect().top - top) / HMAX; if (y > 0.6 && secs.has(h2.dataset.sec)) t.low.push(+y.toFixed(3)); });
  });
  window.__topicEnds = Object.values(T).map(t => ({ tp: t.tp, pages: t.pages, fill: t.last, gaps: t.gaps.map(Math.round), tails: t.tails, tbid: t.tbid, low: t.low }));
  // the room left on a page goes into the text first (line spacing, a little paragraph, list and table-row spacing: --px, owner, 1 Dec 2026:
  // «why is the text forced up there, small and congested, while there is empty space»), then a little between the blocks (at most
  // SPREAD each: the owner finds big gaps between boxes and under titles annoying)
  sheets.forEach(pg => {
    if (!pg.querySelector('.cov:not(.slim),.gll,.abl') && pg.children.length) {
      const kids = [...pg.children];
      const set = d => kids.forEach(k => k.style.setProperty('--px', d));
      let lo = pg.dataset.sq ? +pg.dataset.sq : 0, hi = LXPAGE;      // a page set closer keeps at least that
      set(hi); if (!fits(pg)) { for (let n = 0; n < 8; n++) { const m = (lo + hi) / 2; set(m); if (fits(pg)) lo = m; else hi = m; } set(lo); }
    }
    if (pg.dataset.mid) spread(pg);
    // the page's text spacing has grown: each picture is matched to its text again (never past the foot)
    pg.querySelectorAll(':scope>.pr').forEach(pr => { if (!pr.dataset.smin) return; const s0 = +pr.dataset.s || 1; level(pr); if (!fits(pg)) picScale(pr, s0); });
  });
  return sheets.length;
};
