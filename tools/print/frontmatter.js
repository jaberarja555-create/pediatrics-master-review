// Print book front pages in the design of the print Contents (owner, 12 Dec 2026: «make the authors, references, about this edition and
// reviewers pages like the Obstetrics ones … information about the app, not the book, such as the flashcards, has no place there …
// in About this edition say that the book is also an app on every device, with its link … reviewers like Obstetrics, no head or deputy
// … references as source + short description, with a nice design in both books: I really liked the Surgery Contents»).
// The SAME file is in obstetrics-master-review, surgery-rapid-review and medicine-master-review (a book with no reviewers yet has no Reviewers page); each book gives its texts in content/print/front.json.
//   const fm = require('./frontmatter'); const { css, html, count } = fm.build(data, { root: ROOT });
//   … put css in the front page's <style> and html after the cover; after loading: await page.evaluate(fm.fit)
// Each page: the Contents header (English title in the book's serif, the book line in small capitals, the Arabic title and the SMRA
// mark on the right, a 1.2 pt rule), section titles as the Contents chapter bars (a solid tab in the book's light blue and a light bar
// fading out), the footer band; the text is real text (Cairo for Arabic, Source Serif and Inter for English). fit() scales each page's
// text to end above the footer and shares any room left between its blocks.
const fs = require('fs'), path = require('path');
const esc = s => String(s).replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&amp;').replace(/</g, '&lt;');

const css = `
.fm{position:relative;width:210mm;height:297mm;padding:11mm 14mm 0;break-after:page;overflow:hidden;background:#fff;color:#1c1917}
.fm *{box-sizing:border-box}
.fm-h{position:relative;display:flex;align-items:flex-end;justify-content:space-between;padding-bottom:3mm;border-bottom:1.2pt solid #1c2b4a}
.fm-h b{display:block;font:700 30pt/1 'Src',serif;color:#1c2b4a;letter-spacing:.01em}
.fm-h span{display:block;margin-top:2mm;font:700 7.2pt Inter,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#6b7280}
.fm-hr{display:flex;align-items:flex-end;gap:4mm}
.fm-hr em{font:700 15pt/1.2 'Cairo',sans-serif;font-style:normal;color:#1c2b4a;padding-bottom:1mm}
.fm-hr img{height:15mm}
.fm-l{margin-top:6mm;transform-origin:0 0}
.fm-f{position:absolute;left:14mm;right:14mm;bottom:8mm;display:flex;justify-content:space-between;border-top:.5pt solid #d6dce5;padding-top:2mm;
  font:700 6.8pt Inter,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#6b7280}
.fm .en{font-family:Inter,sans-serif;unicode-bidi:isolate;direction:ltr;white-space:nowrap}
.fm [dir=rtl]{font:400 10.4pt/1.85 'Cairo',Inter,sans-serif;text-align:justify}
.fm [dir=rtl] b{font-weight:700}
.fm .fm-fs+.fm-fs{margin-top:5mm}
/* section title = the Contents chapter bar (mirrored in Arabic) */
.fm .fm-ft{display:flex;align-items:center;gap:3mm;margin:0 0 2.2mm;padding:1.3mm 0;background:linear-gradient(90deg,var(--tbl) 0,var(--tbl) 55%,#fff 100%);border-radius:1.4mm 0 0 1.4mm;
  font:700 12.4pt/1.3 'Cairo','Src',sans-serif;color:#1c1917}
.fm [dir=rtl] .fm-ft{background:linear-gradient(270deg,var(--tbl) 0,var(--tbl) 55%,#fff 100%);border-radius:0 1.4mm 1.4mm 0}
.fm .fm-ft::before{content:'';flex:none;width:5mm;align-self:stretch;margin:-1.3mm 0;background:var(--tb);border-radius:1.4mm 0 0 1.4mm}
.fm [dir=rtl] .fm-ft::before{border-radius:0 1.4mm 1.4mm 0}
.fm .fm-fp{margin:0;text-align:inherit;text-indent:0}
.fm .fm-fp+.fm-fp{margin-top:1.8mm}
.fm .fm-fl{display:flex;flex-direction:column;gap:1.2mm}
.fm .fm-fi{position:relative;padding-inline-start:5.5mm}
.fm .fm-fi::before{content:'';position:absolute;inset-inline-start:.6mm;top:.78em;width:2mm;height:2mm;background:var(--tb);transform:rotate(45deg)}
/* the authors */
.fm .fm-fh{display:flex;gap:7mm;align-items:stretch;padding:4mm;background:linear-gradient(270deg,var(--tbl),#f7fafd);border-radius:2.4mm;border-inline-start:1.6mm solid var(--tb)}
.fm .fm-fh img{flex:none;width:46mm;height:52mm;object-fit:cover;object-position:50% 18%;border-radius:2mm;border:.6pt solid #c9d5e4}
.fm .fm-fh .fm-nm{flex:1;display:flex;flex-direction:column;justify-content:center;gap:4mm}
.fm .fm-fh .fm-n b{display:block;font:700 17pt/1.35 'Cairo',sans-serif;color:#1c2b4a}
.fm .fm-fh .fm-n i{display:block;font:600 9.6pt/1.3 Inter,sans-serif;font-style:normal;color:#4b5563;direction:ltr;text-align:right}
.fm .fm-fh .fm-ln{margin-top:1mm;padding-top:3mm;border-top:.6pt solid #c9d5e4;font:400 10.4pt/1.7 'Cairo',Inter,sans-serif;color:#374151;text-align:right;text-align-last:right}
.fm .fm-fc{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}
.fm .fm-fc>div{padding:3mm 3.4mm;border:.6pt solid #c9d5e4;border-top:1.4pt solid var(--tb);border-radius:0 0 1.6mm 1.6mm;font-size:9.8pt;line-height:1.75;text-align:right}
.fm .fm-fc b{display:block;margin-bottom:1mm;font:700 11pt/1.4 'Cairo',sans-serif;color:#1c2b4a}
.fm .fm-fq{padding:3mm 4mm;background:#f3f6fa;border-inline-start:1.2mm solid var(--tb);border-radius:1.4mm}
.fm .fm-fq .fm-ft{background:none;padding:0;margin-bottom:1.2mm}
.fm .fm-fq .fm-ft::before{display:none}
.fm .fm-fw{padding:3.6mm 5mm;border-top:1.2pt solid #1c2b4a;border-bottom:1.2pt solid #1c2b4a;text-align:center}
.fm .fm-fw .fm-ft{justify-content:center;background:none;padding:0;margin-bottom:1.4mm;font-size:12pt}
.fm .fm-fw .fm-ft::before{display:none}
.fm .fm-fw .fm-fp{text-align:justify;text-align-last:center}
/* the other books of the series on a shelf (owner, 12 Dec 2026) */
.fm .fm-sh{padding:3.6mm 5mm 4mm;border:1pt solid var(--tb);border-radius:2.4mm;background:#f7fafd}
.fm .fm-sh .fm-sw{width:fit-content;margin:2.4mm auto 0}
.fm .fm-sh .fm-sb{display:flex;align-items:flex-end;gap:8mm;padding:0 7mm}
.fm .fm-sh figure{margin:0;width:28mm}
.fm .fm-sh figure img{display:block;width:28mm;height:39.5mm;object-fit:cover;object-position:50% 0;border:.6pt solid #9aa9bd;border-radius:.8mm .8mm 0 0}
.fm .fm-sh .fm-sl{height:2.8mm;background:#1c2b4a;border-top:1.2pt solid #c9a227;border-radius:0 0 1mm 1mm}
.fm .fm-sh .fm-sn{display:flex;gap:8mm;padding:0 7mm;margin-top:1.4mm}
.fm .fm-sh .fm-sn span{width:28mm;text-align:center;font:700 8pt/1.25 Inter,sans-serif;color:#1c2b4a;direction:ltr}
.fm .fm-sh .fm-fp{margin-top:3mm}
/* the book as an app and the other books of the series in one panel (owner, 13 Dec 2026: «merge the app box and the other books in one
   area in About this edition; the books, the QR code and the app link together in line; the words about the apps and how to get the
   other books together»): the shelf picture (tools/print/shelf.py), then the QR code and link, then the text */
.fm .fm-se{padding:3.4mm 5mm 4mm;border:1pt solid var(--tb);border-radius:3mm;background:#eaf2fb}
.fm .fm-se .fm-sr{display:flex;align-items:stretch;height:53mm;justify-content:center;gap:5mm;margin:1.4mm 0 2.4mm;direction:ltr}
.fm .fm-se .fm-sr>.fm-qr{justify-content:center}
.fm .fm-se .fm-sr>img{flex:none;box-sizing:border-box;height:100%;width:auto;aspect-ratio:129/60.7;max-height:none;display:block;object-fit:contain;padding:1.6mm 3mm 0;background:#fff;border:.8pt solid #c9d5e4;border-top:2pt solid #c9a227;border-radius:2.4mm}
.fm .fm-se .fm-fl{display:grid;grid-template-columns:1fr 1fr;gap:.6mm 6mm}
/* the QR card (owner, 13 Dec 2026: «this barcode and app link look disorganised»): title, code, the link in a navy band, a short hint;
   every line centred and kept inside the card */
.fm .fm-se .fm-qr{flex:none;width:46mm;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;padding:2.6mm 2.4mm 2.4mm;
  background:#fff;border:.8pt solid #c9d5e4;border-top:2pt solid #c9a227;border-radius:2.4mm;text-align:center}
.fm .fm-se .fm-qr b{display:block;font:700 10pt/1.3 'Cairo',sans-serif;color:#1c2b4a;direction:rtl;margin-bottom:1.6mm}
.fm .fm-se .fm-qr svg{display:block;width:28mm;height:28mm;margin:0 0 2mm}
.fm .fm-se .fm-qr a{display:block;width:100%;box-sizing:border-box;padding:1.3mm 0;background:#1c2b4a;color:#fff;border-radius:1.2mm;
  font:700 7.6pt/1.2 Inter,sans-serif;letter-spacing:0;white-space:nowrap;text-decoration:none;direction:ltr}
.fm .fm-se .fm-qr small{display:block;margin-top:1.2mm;font:400 8pt/1.4 'Cairo',sans-serif;color:#4b5563;direction:rtl}
.fm .fm-se .fm-ord{margin-top:2mm;padding:2mm 3mm;background:#fff;border-inline-start:1.2mm solid #c9a227;border-radius:1.4mm}
/* the ban list inside the copyright box (owner, 13 Dec 2026: the page had grown with the series panel) */
.fm .fm-f2 .fm-bn{margin-top:2.4mm;padding:2.4mm 3mm;background:#f3f6fa;border-radius:1.4mm}
.fm .fm-f2 .fm-bn>b{display:block;margin-bottom:1mm;font:700 10.4pt/1.5 'Cairo',sans-serif;color:#1c2b4a}
.fm .fm-f2 .fm-bn .fm-af{margin-top:1.4mm;font-weight:700;color:#1c2b4a}
/* about this edition */
.fm .fm-chl{display:grid;grid-template-columns:1fr 1fr;gap:1.2mm 8mm;margin:2mm 0 1mm;padding:2.4mm 4mm;background:#f7fafd;border-radius:1.6mm;direction:ltr}
.fm .fm-chl span{font:600 9.8pt/1.45 Inter,sans-serif;color:#1c1917;text-align:left}
.fm .fm-chl span b{display:inline-block;min-width:5.5mm;color:var(--tb);font-weight:800}
/* a long chapter list (Surgery, 18 chapters) in three columns so the page keeps a readable size */
.fm .fm-chl.c3{grid-template-columns:1fr 1fr 1fr;gap:.8mm 5mm;padding:2mm 3mm}
.fm .fm-chl.c3 span{font-size:8.8pt}
.fm .fm-chl.c3 span b{min-width:5mm}
.fm .fm-fa{display:flex;gap:6mm;align-items:center;padding:4mm 5mm;border:1pt solid var(--tb);border-radius:2.4mm;background:#f7fafd}
.fm .fm-fa .fm-tx{flex:1;min-width:0}
.fm .fm-fa .fm-qr{flex:none;width:34mm;text-align:center}
.fm .fm-fa .fm-qr svg{display:block;width:30mm;height:30mm;margin:0 auto 1.6mm}
.fm .fm-fa .fm-qr a{display:block;font:700 8.6pt/1.3 Inter,sans-serif;color:#1c2b4a;text-decoration:none;direction:ltr}
.fm .fm-fa .fm-qr small{display:block;margin-top:.6mm;font:400 8pt/1.4 'Cairo',sans-serif;color:#4b5563}
.fm .fm-f2{display:grid;grid-template-columns:1fr 1fr;gap:6mm}
.fm .fm-f2>div{padding:3mm 3.6mm;border:.6pt solid #c9d5e4;border-radius:1.6mm;font-size:9.8pt;line-height:1.75;text-align:right}
.fm .fm-f2 .fm-ft{font-size:11.2pt;margin-inline:-3.6mm;margin-top:-3mm;padding-block:1.6mm;border-radius:1.6mm 1.6mm 0 0;margin-bottom:2mm}
.fm .fm-f2 .fm-ft::before{margin:-1.6mm 0;border-radius:0 1.6mm 0 0}
.fm .fm-cr{direction:ltr;text-align:left;font:600 8.6pt/1.5 Inter,sans-serif;color:#1c2b4a;margin-bottom:1.4mm}
.fm .fm-ban{padding:3mm 4mm;background:#f3f6fa;border-radius:1.6mm}
.fm .fm-ban .fm-ft{background:none;padding:0;font-size:11.6pt}
.fm .fm-ban .fm-ft::before{width:2.6mm;height:2.6mm;align-self:center;margin:0 .6mm;transform:rotate(45deg);border-radius:0}
.fm .fm-ban .fm-af{margin-top:1.8mm;font-weight:700;color:#1c2b4a}
/* reviewers */
.fm .fm-ri{font-size:11pt;line-height:1.9}
.fm .fm-rg{display:grid;grid-template-columns:1fr 1fr;gap:5mm 7mm}
.fm .fm-rv{display:flex;align-items:center;gap:4mm;padding:4.2mm 4.6mm;border:.6pt solid #c9d5e4;border-inline-start:1.6mm solid var(--tb);border-radius:1.8mm;background:#fff}
.fm .fm-rv .fm-av{flex:none;width:17mm;height:17mm;display:block}
.fm .fm-rv .fm-t{flex:1;min-width:0}
.fm .fm-rv b{display:block;font:700 13.2pt/1.45 'Cairo',sans-serif;color:#1c1917}
.fm .fm-rv .fm-r{display:block;font:400 8.6pt/1.5 'Cairo',sans-serif;color:#6b7280}
.fm .fm-rv .fm-u{display:block;margin-top:1mm;font:700 9.6pt/1.5 'Cairo',sans-serif;color:#1c2b4a}
.fm .fm-rv .fm-ue{display:block;font:500 8.2pt/1.4 Inter,sans-serif;color:#4b5563;direction:ltr;text-align:right}
/* references (English) */
.fm [dir=ltr].fm-l{font:400 9.4pt/1.42 'Src',serif;color:#1c1917}
.fm .fm-rintro{font:400 10.6pt/1.5 'Src',serif;color:#374151;font-style:italic;margin-bottom:5mm}
.fm .fm-rc{display:grid;grid-template-columns:1fr 1fr;column-gap:9mm}
.fm .fm-rc>div{display:flex;flex-direction:column;gap:5mm}
.fm .fm-rgp .fm-gh{display:flex;align-items:center;gap:3mm;padding:1.6mm 0;margin-bottom:2mm;background:linear-gradient(90deg,var(--tbl) 0,var(--tbl) 55%,#fff 100%);border-radius:1.4mm 0 0 1.4mm}
.fm .fm-rgp .fm-gn{flex:none;width:9mm;align-self:stretch;display:flex;align-items:center;justify-content:center;background:var(--tb);color:#fff;
  font:800 13pt/1 Inter,sans-serif;border-radius:1.4mm 0 0 1.4mm;margin:-1.6mm 0}
.fm .fm-rgp .fm-gt{flex:1;min-width:0}
.fm .fm-rgp .fm-gt small{display:block;font:800 6.6pt Inter,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#4b5563}
.fm .fm-rgp .fm-gt b{display:block;font:700 11.6pt/1.2 'Src',serif;color:#1c1917}
.fm .fm-rit{padding:1.4mm 0 1.6mm 1.2mm;border-bottom:.5pt dotted #b6bfca}
.fm .fm-rit:last-child{border-bottom:0}
.fm .fm-rit b{font:700 9.8pt/1.35 'Src',serif;color:#1c1917}
.fm .fm-rit i{font:600 7.6pt Inter,sans-serif;font-style:normal;letter-spacing:.06em;color:#4b5563;margin-left:1.6mm;white-space:nowrap}
.fm .fm-rit i.fm-blk{display:block;margin:.3mm 0 0}
.fm .fm-rit p{margin:.5mm 0 0;color:#374151;text-align:left}
.fm .fm-rfoot{margin-top:6mm;padding-top:2.4mm;border-top:.5pt solid #d6dce5;font:400 9pt/1.5 'Src',serif;font-style:italic;color:#4b5563;text-align:center}
`;

function build(D, o) {
  const root = o.root;
  const line = `${D.book} · ${D.edition} · ${D.year}`;
  const qr = fs.readFileSync(path.join(root, 'content/print/app-qr.svg'), 'utf8').replace(/<svg /, '<svg aria-hidden="true" ');
  const photo = 'file://' + path.join(root, D.photo);
  const head = (en, ar) => `<div class="fm-h"><div><b>${en}</b><span>${esc(line)}</span></div><div class="fm-hr"><em>${ar}</em><img src="flat/smra-mark.png" alt=""></div></div>`;
  const foot = `<div class="fm-f"><span>${esc(line)}</span><span>Student Master Review Series</span></div>`;
  const page = (cls, en, ar, dir, body) => `<section class="fm ${cls}">${head(en, ar)}<div class="fm-l" dir="${dir}"${dir === 'rtl' ? ' lang="ar"' : ' lang="en"'}>${body}</div>${foot}</section>`;
  const ps = a => (a || []).map(x => `<p class="fm-fp">${x}</p>`).join('');
  const ul = a => a ? `<div class="fm-fl">${a.map(x => `<div class="fm-fi">${x}</div>`).join('')}</div>` : '';
  const T = t => t ? `<div class="fm-ft">${t}</div>` : '';
  const app = () => `<div class="fm-fs fm-fa"><div class="fm-tx">${T('الكتاب تطبيقًا على كل أجهزتك')}` +
    ps(['هذا الكتاب متوفّر أيضًا تطبيقًا يعمل على الهاتف والجهاز اللوحي والحاسوب. يضمّ التطبيق نصّ الكتاب كاملًا بصوره وجداوله، ويضيف إليه:']) +
    ul(['<span class="en">Question bank</span>: أسئلة مع شرح لكل إجابة، واختبارات تختارها حسب الفصل والمستوى.', '<span class="en">Flashcards</span>: بطاقات مراجعة لكل موضوع.',
        '<span class="en">Rapid Review</span>: ملخّص لكل موضوع استعدادًا للامتحان.', 'تظليل النص وكتابة الملاحظات والرسم على الصفحات، وتُحفظ وتتزامن بين أجهزتك.']) +
    `</div><div class="fm-qr">${qr}<a href="https://studentmasterreview.com">studentmasterreview.com</a><small>امسح الرمز أو افتح الرابط</small></div></div>`;
  const sec = s => {
    if (s.app) return app();
    if (s.series) {
      const out = path.join(root, 'build/print/flat/shelf.png');
      fs.mkdirSync(path.dirname(out), { recursive: true });
      require('child_process').execFileSync('python3', [path.join(root, 'tools/print/shelf.py'), out, '#ffffff', ...s.shelf.map(([f]) => path.join(root, f))]);
      return `<div class="fm-fs fm-se">${T(s.t)}<div class="fm-sr"><img src="file://${out}" alt="">` +
        `<div class="fm-qr"><b>حمّل التطبيق</b>${qr}<a href="https://studentmasterreview.com">studentmasterreview.com</a><small>امسح الرمز بكاميرا الهاتف</small></div></div>` +
        `${ps(s.p)}${ul(s.ul)}<div class="fm-ord">${ps(s.p2)}</div></div>`;
    }
    if (s.shelf) return `<div class="fm-fs fm-sh">${T(s.t)}<div class="fm-sw"><div class="fm-sb">${s.shelf.map(([f]) => `<figure><img src="file://${path.join(root, f)}" alt=""></figure>`).join('')}</div>` +
      `<div class="fm-sl"></div><div class="fm-sn">${s.shelf.map(([, n]) => `<span>${n}</span>`).join('')}</div></div>${ps(s.p)}</div>`;
    if (s.cards) return `<div class="fm-fs fm-fc">${s.cards.map(([t, p]) => `<div><b>${t}</b>${p}</div>`).join('')}</div>`;
    if (s.two) return `<div class="fm-fs fm-f2">${s.two.map(x => `<div>${T(x.t)}${x.cr ? `<div class="fm-cr">© ${D.year} Dr. Abdaljalil Abdalkareem Arja &amp; Dr. Alabass Abdulrahman · Student Master Review Series</div>` : ''}${ps(x.p)}${x.ban ? `<div class="fm-bn"><b>${x.ban.t}</b>${ul(x.ban.ul)}<p class="fm-fp fm-af">${x.ban.after}</p></div>` : ''}</div>`).join('')}</div>`;
    const cls = s.quote ? ' fm-fq' : s.tribute ? ' fm-fw' : s.ban ? ' fm-ban' : '';
    const chl = s.chapters ? `<div class="fm-chl${s.chapters.length > 9 ? ' c3' : ''}">${s.chapters.map((c, k) => `<span><b>${k + 1}</b>${c}</span>`).join('')}</div>` : '';
    return `<div class="fm-fs${cls}">${T(s.t)}${ps(s.p)}${chl}${ps(s.p2)}${ul(s.ul)}${s.after ? `<p class="fm-fp fm-af">${s.after}</p>` : ''}</div>`;
  };
  const A = D.authors;
  const hero = `<div class="fm-fs fm-fh"><img src="${photo}" alt=""><div class="fm-nm">${A.names.map(([ar, en]) => `<div class="fm-n"><b>${ar}</b><i>${en}</i></div>`).join('')}<div class="fm-ln">${A.line}</div></div></div>`;
  const out = [];
  out.push(page('fmp-au', 'About the authors', 'عن المؤلفين', 'rtl', hero + A.sections.map(sec).join('')));
  out.push(page('fmp-ed', 'About this edition', 'عن هذه الطبعة', 'rtl', D.about.sections.map(sec).join('')));
  const R = D.reviewers;
  // a person drawn in navy and gold in a round frame, as on the app's reviewers page (owner, 12 Dec 2026: «instead of the letter,
  // something nicer, like pictures»); the fourth field of a reviewer is 'f' or 'm'
  const SIL = {
    m: '<path d="M45.2 60h9.6v12h-9.6z" fill="#4a6a92"/><g transform="translate(50 46) scale(1.1) translate(-50 -40)"><ellipse cx="50" cy="40" rx="13" ry="15.5" fill="#4a6a92"/><path d="M36.6 39c-.6-10 5.6-16.5 13.4-16.5s14 6.5 13.4 16.5c-1.5-5-4-8-7-9.2-4 1.5-10 1.8-15 .8-2.6 1.6-4.2 4.4-4.8 8.4z" fill="#1f3a5f"/></g><path d="M13 100C14 85 26 75 43 72h14c17 3 29 13 30 28z" fill="#1f3a5f"/><path d="M43.5 72.2 50 86l6.5-13.8z" fill="#fff"/><path d="M48.3 73.5h3.4l.9 2.4-1.3 1.2 1.7 9.5L50 89.6l-3-3 1.7-9.5-1.3-1.2z" fill="#c9a24a"/><path d="M43 72l7 15-3.5 2.5L38 74z" fill="#14263f"/><path d="M57 72l-7 15 3.5 2.5L62 74z" fill="#14263f"/>',
    f: '<path d="M50 23c-12 0-19.5 9-19.5 21 0 9 3 16 7 21-11 3-20 12-21.5 35h68c-1.5-23-10.5-32-21.5-35 4-5 7-12 7-21 0-12-7.5-21-19.5-21z" fill="#1f3a5f"/><ellipse cx="50" cy="45" rx="11" ry="13.5" fill="#4a6a92"/><circle cx="50" cy="67" r="1.8" fill="#c9a24a"/>',
  };
  const avatar = (g, k) => `<svg class="fm-av" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="fmav${k}"><circle cx="50" cy="50" r="42"/></clipPath></defs>` +
    `<circle cx="50" cy="50" r="49" fill="#c9a24a"/><circle cx="50" cy="50" r="46" fill="#fff"/><circle cx="50" cy="50" r="43.5" fill="#1f3a5f"/>` +
    `<circle cx="50" cy="50" r="42" fill="#e4ecf5"/><g clip-path="url(#fmav${k})">${SIL[g === 'm' ? 'm' : 'f']}</g></svg>`;
  if (R && R.list && R.list.length) out.push(page('fmp-rv', 'Reviewers', 'فريق المراجعة', 'rtl', `<div class="fm-fs fm-ri fm-fp">${R.intro}</div>` +
    `<div class="fm-fs fm-rg">${R.list.map(([n, ua, ue, g], k) => `<div class="fm-rv">${avatar(g, k)}<div class="fm-t"><b>${n}</b><span class="fm-r">عضو فريق المراجعة · ${D.edition_ar}</span><span class="fm-u">${ua}</span><span class="fm-ue">${ue}</span></div></div>`).join('')}</div>` +
    `<div class="fm-fs fm-fq">${T('شكر وتقدير')}${ps([R.thanks])}</div>`));
  // references: groups in two columns, divided by their number of lines
  const F = D.refs, G = F.groups;
  const w = g => 2.4 + g.items.reduce((a, x) => a + 1 + Math.ceil((x[2].length + 30) / 62), 0);
  const tot = G.reduce((a, g) => a + w(g), 0); const L = [], Rr = []; let acc = 0;
  G.forEach(g => { if (!Rr.length && (acc + w(g) / 2 <= tot / 2 || !L.length)) { L.push(g); acc += w(g); } else Rr.push(g); });
  const grp = g => `<div class="fm-rgp"><div class="fm-gh"><span class="fm-gn">${G.indexOf(g) + 1}</span><div class="fm-gt"><small>${g.items.length} sources</small><b>${g.t}</b></div></div>` +
    g.items.map(([t, n, d]) => `<div class="fm-rit"><b>${t}</b>${n ? `<i${n.length > 16 ? ' class="fm-blk"' : ''}>${n}</i>` : ''}<p>${d}</p></div>`).join('') + '</div>';
  out.push(page('fmp-rf', 'References', 'مراجع الكتاب', 'ltr', `<div class="fm-fs fm-rintro">${F.intro}</div><div class="fm-fs fm-rc"><div>${L.map(grp).join('')}</div><div>${Rr.map(grp).join('')}</div></div>` +
    (F.foot ? `<div class="fm-fs fm-rfoot">${F.foot}</div>` : '')));
  return { css, html: out.join(''), count: out.length };
}

// in the page: each front page's text is scaled (at most 1.12, at least 0.7) to end 4 mm above the footer; room still left is shared
// between its blocks (at most 9 mm each)
function fit() {
  return [...document.querySelectorAll('.fm')].map(sec => {
    const l = sec.querySelector('.fm-l'), ft = sec.querySelector('.fm-f');
    const W = l.getBoundingClientRect().width, lim = ft.getBoundingClientRect().top - 4 * 96 / 25.4;
    const set = k => { l.style.transform = 'scale(' + k + ')'; l.style.width = (W / k) + 'px'; };
    let lo = 0.7, hi = 1.12;
    for (let n = 0; n < 14; n++) { const m = (lo + hi) / 2; set(m); if (l.getBoundingClientRect().bottom <= lim) lo = m; else hi = m; }
    set(lo);
    const bl = [...l.children].filter(x => x.classList.contains('fm-fs'));
    const free = lim - l.getBoundingClientRect().bottom;
    if (free > 2 && bl.length > 1) {
      const add = Math.min(free / (bl.length - 1) / lo, 9 * 96 / 25.4);
      bl.slice(1).forEach(x => { x.style.marginTop = (parseFloat(getComputedStyle(x).marginTop) + add) + 'px'; });
    }
    return { k: +lo.toFixed(3), over: Math.round(l.getBoundingClientRect().bottom - lim) };
  });
}

module.exports = { build, fit, css };
