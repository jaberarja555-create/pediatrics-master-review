# Pediatrics Master Review

**Goal:** a pediatrics book app for **Shendi University** and other Sudanese medical students, 1st edition 2026,
Student Master Note series. Authors: **Dr. Abdaljalil Abdalkareem Arja** and **Dr. Alabass Abdulrahman** (Arabic
"About the authors" page right after the cover). Third book after Obstetrics Master Review and Surgery Master Review.
This project was made from the surgery app's build system (repo jaberarja555-create/surgery-rapid-review),
with the owner's obstetrics app as a second reference. Theme: the cover's dark teal-navy with gold.

## Owner's workflow
- The owner sends resources (PDFs, notes, MCQs) chapter by chapter; they go in `resources/`.
- **Deploys by itself (owner, 6 Nov 2026, as in Surgery/Obstetrics):** Cloudflare Workers Builds deploys every push to `main` (server/DEPLOY.md).
  So after every change: rebuild, commit `docs/`, push to `main` and to `claude/confident-turing-evm4gu` (from either account). If the
  Cloudflare connection is not there (live book unchanged a few minutes after a push), fall back to the line below.
- When the owner writes **"deployment"**: rebuild and put the live book online with `bash server/deploy.sh`
  (needs CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and PMR_ADMIN_PASSWORD — or SMR_ADMIN_PASSWORD — in the
  environment), then commit and push to GitHub.
- Show each finished chapter in the preview artifact before starting the next.

## Content rules (from the owner, same as his obstetrics and surgery books)
- Student level, exam first (MCQs, cases, OSCE): short, dense, one-flow notes; a topic readable in a few pages.
- Follow what Sudan guidelines and teaching hospitals agree on (national protocols, IMCI, ETAT, SAM); doses that
  are used in our hospitals, per kg, with frequency and duration. Do not show many competing guidelines.
  For unsure facts: owner's resources first, then Sudan guidelines, then universal guidelines — decide, don't ask.
- Formal, clear, standard textbook headings; no catchy titles, no gimmick mnemonics, no meta text
  (how to use, who it is for), no build-status text anywhere in the book. Only common abbreviations.
- Picture requests (owner): give them as ready-to-copy prompts, ONE prompt per 2 × 2 collage of 4 pictures (panels named by position); I cut the panels and place them.
- Real clinical pictures where they help understanding or are exam-important (owner makes or finds them; list
  the pictures needed for each chapter with exact search specs). No credits/licence text on the pages.
- Never delete or shorten content just to make a page fit. Each chapter has its own colour (book.json).
- Flashcards ("how it is asked" Q&A) live in the Cards decks, not in the chapter. OSCE (history and examination,
  English and Arabic) is its own chapter (15). Drugs & doses is chapter 16 (use, mechanism, dose per kg,
  frequency, duration, side effects, contraindications).
- The chapter list in book.json is a draft made before the resources arrived: adjust it to the resources.
- Contents lists every planned topic; a topic without `content/topics/<id>.html` shows without a page number
  (book) and as "Soon" (home). The book contents is ONE page (owner): chapters flow down three columns, each part
  heading kept with its first chapter (build.py contents_pages); `contents_split` stays empty.

## Owner's writing rules for this book (Oct 2026, stricter than the obstetrics book)
- **Latest guidelines, named only (owner):** follow the newest WHO guideline (search the web for the current version before writing a topic) and the national programmes
  (e.g. malnutrition: only SAM and MAM, as malnutrition units do; the forms are "SAM without oedema" and
  "SAM with oedema", old names marasmus / kwashiorkor only in brackets for the MCQs; no Wellcome or Gomez tables),
  but in the book never write "Sudan protocol", "in Sudan we..." or what older/other guidelines said: only the guideline's
  name (WHO 2023, CMAM, IMCI, EPI, ETAT). Geographic clinical clues (kala-azar in Sudan) are fine.
- **Clear and formal**: standard textbook wording, standard abbreviations only (each added to abbreviations.txt);
  nothing casual or funny like the obstetrics book had.
- **Sudan protocols first, local resources preferred** (Asma Hadida, Kibreet, Aljazeera, Shendi cases, Osman,
  MED 06 MCQs); Baby Nelson and Case Files check facts. Where resources disagree, use the value the MCQ keys and
  Sudan/WHO protocols agree with.
- **Not a textbook**: everything the student needs, short and simple; every line exam-important; no background.
- **Read every resource that covers the topic** before writing it (owner checks this): list them in the reply.
- Pages clear and pleasant to read, normal text size, pictures only where they matter.
- Topic 1.1 (growth.html) is the model for later topics.
- **Exam boxes inside the pages (owner):** each topic has coloured boxes at the end of the section they belong to:
  `box trap` **Exam trap** (MCQ favourites, "all EXCEPT" traps), `box next` **Best next step**, `box guide`
  headed with the guideline's name only (**CMAM · …**, **IMCI · …**, **EPI · …**). A fact in a box is not repeated in the side column.
- **Never vague (owner):** write complete, plain sentences a student understands without knowing the exam wording:
  state the fact first, then (if useful) how the MCQ asks it. No shorthand such as '"All are live EXCEPT": …'.
- **Correct and checked (owner):** the whole book must contain no vague or wrong information. Before publishing a topic,
  re-read its pages, side column (Rapid Review lines), flashcards and QBank as plain text and fix anything unclear,
  uncertain or wrong; where a Sudan detail is not in the resources, do not state it as Sudan fact.
- **App, not print (owner):** every page has the same layout (no left/right mirrored headers or print-only
  conventions); the topic title is shown once, the small header names chapter · topic and the page's section.
- **Tap meanings checked (owner):** abbreviations.txt and glossary.txt are for pediatrics only (the surgery list was
  pruned; conflicting meanings fixed). After each topic run `node tools/terms.js artifact/index.html` and check every
  word shows the right meaning in its context (e.g. PO in PO₄, CHD = congenital heart disease, MMR = vaccine).
- **No empty space unless necessary (owner):** paginate.js fills a page gap with the next box of the same topic that
  fits (3 boxes ahead); in the Rapid Review each topic is ONE block, never split across pages; short blocks share a page when the whole block fits (owner: no big gaps); if a block is too long for a page,
  remove the least important lines; `node tools/gaps.js` lists the space left
  at the bottom of every page: check it after each topic (gaps remain only at a topic's end or before a box taller than the gap).
- **Never crowded (owner):** boxes and cells stay short and airy: one idea per line, a small table or list instead of
  a dense paragraph; split long content rather than packing it.
- **Marked pictures (owner):** label a picture only where it helps: a small yellow label/arrow on a sign that is not obvious (defect in a heart drawing, X-ray/ultrasound sign, subtle skin or eye sign); no label when the sign is plain or the caption already says it, or the source already has an arrow. Labels small (about 20 px on a 480 px picture, never covering the sign), few per picture (tools/annotate.py, w=3); inside the visible crop; check the side (patient right = image left).
- **Pictures placed well (owner):** small to medium, never big (about 140–160 px high; the picture column
  at most a third of the width, text gets the rest), sharp, whole subject visible (check the crop),
  beside a full-height text block or in a full-width row of 2–3, never squeezed under a short list in a narrow column;
  look at every page with a picture in the screenshots before publishing.

## App shape (copy from the reference)
- One-screen mobile-first web app: dark top bar (title + theme toggle), scrolling view, bottom tabs:
  **Home · Read · Cards · Search**.
- **Home**: cover hero, "Continue reading" button, topic tiles (number badge + title + subtopics), study tools.
- **Reader**: real "book pages" (fixed-width A4-like `<section class="page">`) scaled to screen width,
  page counter, tools in a side rail on the right (owner, like Xodo; Arabic labels; top button hides it, a small tab brings it back, state in `prr-rail`; while it shows, the pages shrink to the space left of it; when hidden, the pages use the full width and the show button sits in the top bar beside the night button, so nothing ever covers the text):
  **Undo / Redo** (bottom of the rail: every change to highlights, underlines, notes, page progress, drawings and text; state snapshots,
  restored as normal changes so they sync) · Contents · Night · Highlighter pen (colour + on/off in its panel; pen on = highlight at once: mouse selection, finger swipe along a line, or long-press a word; pen off = colour bar after selecting) · Underline **خط** (quick tool like the highlighter: 4 colours, 3 thicknesses, on/off; saved in the highlights list as c=ur/uk/ub/uo, uw=1–3;
  pen-off: the selection bar has **U خط**) · Pen **قلم** (red/black/blue/orange, sizes, on/off; while on, a tool bar: free pen · arrow · straight line · eraser ·
  undo · redo · close; one finger draws, two fingers scroll;
  sizes 1–5; strokes in `prr-ink` per page key as SVG points in 816×1152 page units, each with id + u; undo/clear
  leave tombstones in `prr-inkdel`; synced) · Text **نص** (own tool: colour + size; tap the page to write; tap a text → edit · move · delete;
  mouse can drag it; stored with the drawings as t='t') · Notes (same panel style: note pen on/off, with it on the selection opens the note box at once; "show all" opens the Notes sheet; one pen at a time) · Notes · Listen · page progress ·
  Page size panel (− / + by 10 %, fill screen width, whole page in view, normal; Ctrl + wheel / touchpad pinch; on phones: % of the screen width,
  ±25 % steps, ×1.5 ×2 ×3, two-finger pinch on the pages; saved in `prr-zoom`; the reader scrolls sideways when wider). Tapping a highlight lets the student change its colour.
- **Home** (owner): gold text (`.gold`) and a light sweeping across the cover and buttons (`.shine`); **Daily flashcards** card
  (10 cards a day, unknown first, same set all day, streak counter; `Today` deck in Cards).
- **Audio lectures** (owner, like the obstetrics book): one recording per book page. Add with `python3 tools/audio.py <page no.> <file> ...`
  (any audio/video; becomes `content/audio/<topic>-<n>.mp3`, mono 40 kbps, loudness evened, long pauses shortened; durations in
  `content/audio/index.json`), then `python3 build.py`. Home **Lectures** tile → Lectures screen (download for offline, Cache API `prr-audio`);
  player bar plays a topic page by page and turns the book page; reader pill **Listen/Playing**; free-trial devices hear free topics only.
- **Cards**: decks per topic (chips), card shows `TOPIC · SECTION` + question, tap to flip, **Again / Knew it**,
  known-count progress bar.
- **Search**: full-text across pages, quick chips.
- **Look** (owner): the app (Home, cards, QBank, search) is always the dark-blue theme; the book pages have **3 looks** from the top-bar button (shown in the reader; it opens a small menu): **day** (white, the default), **eye comfort** (warm sepia paper) and **night** (dark); saved in `prr-bmode`; no Night button in the side rail; state in `localStorage` (keys prefixed `prr-`; reference used `orr-`).
- New for surgery (owner asked): **highlighting** (select text → save, persists) and **progress**
  (pages read per topic, cards known per deck). The reference does not have these yet.
- **Page progress (owner):** set only by the student with the side-rail button: it opens a panel to choose **ما قريتها** Not read (red, falling tone),
  **قريتها** Done (blue, soft chime) or **أتقنتها** Mastered (green star, rising chime); each choice has its own sound.
  Home topic rows show each topic's own bar (blue done, green mastered) and "x/y done · z mastered" (not on locked topics). Stored in `prr-prog` (page key → 1/2); nothing is marked automatically.
- Avoid the reference bug: page labels were double-escaped (`&amp;` shows in the reader subtitle).

## Page anatomy (a topic is as many pages as it needs)
Header strip (chapter name · section label) → `kicker` (number + chapter) → `h1.t` title → `p.sub` page subtitle.
Two columns: **main** and **side**.

Main column building blocks:
- `h2.s` section headings: Definition · Aetiology & risk factors · Pathophysiology · Clinical features ·
  Investigations · Differential diagnosis · Complications · Management.
- `table.t` two-column definition tables (`td.hl` for highlighted row label).
- `div.two` side-by-side text/list; `ul.b` bullet lists; `ol.steps`.
- `div.fig` inline SVG flow diagrams (pathophysiology), colours via CSS vars so night mode works.
- `div.ladder` severity/step ladder (`.st`, `.st.gold`, `.st.dark`).
- Boxes: `box core` (core management), `box trap` (**Exam trap**), `box next` (**Best next step**).
- `span.dose` for drug doses. `div.photo` / `div.photos` clinical images with `.cap` captions (files in `img/`).

Side column (every topic page):
- **Formula**: `clue + clue + clue = ANSWER`.
- **Numbers**: `table.numt` key figures.
- **Clue switch · the detail that flips the answer**: rows `clue → answer`.
- **Try it · exam-style**: 2 short questions with answers.

**Rapid Review (owner):** one section at the end of each chapter with ONE title "Rapid Review" (no other labels: no
 numbers, formulas, exam traps, guidelines or test-yourself headings). Under it each topic is one block titled only with
 its number and name, holding one two-column list of "scenario → answer" lines: clinical pictures, special clues, best
 test, best treatment, drug of choice. Built from the side column (Clue switch rows, Formula strips and Try it
 questions all become lines), so every topic's side column must include best-test / best-treatment / of-choice rows.
 Key numbers stay as a box at the end of the topic. Listed in the contents per chapter.

## Writing style
**Clear, standard headings (owner):** use the terms students know from lectures and textbooks ("Blood investigations on admission", "Clinical features", "Indications for surgery"), never slang or riddles ("Bloods", "The plan", "One stone, many pictures").
Abbreviations used in the book are listed in `content/abbreviations.txt`: add any new one there (no list pages). Every abbreviation in the list, and every
word in `content/glossary.txt` (`term / forms | short definition`), shows its meaning on hover (computer) or tap (phone) in the book, flashcards
and QBank (app.js `termify`). Add new difficult words to the glossary. Topic mentions link to their topic via `content/links.json` (phrases per topic id).
Short, plain, exam-focused. Bold the keyword in each line. Use symbols (↑ ↓ → · ≥). Numbers and doses
that are used in practice. No padding, no long paragraphs.

## Flashcards
JSON decks: `{ deckId: { short: "Name", cards: [[section, question, answer], ...] } }`.
About 25–40 cards per topic, one fact per card, answers one or two lines.

## How the project is built (read this first in a new session)
- `content/book.json`: book details + chapter list (each chapter has a base `color`; tints are generated).
  Topic ids there decide which file is used. A topic with no file shows as "Coming soon".
- `content/topics/<id>.html`: one file per topic. Each page is `<page sub="Page subtitle"> main column … <aside> side column </aside></page>`.
  Write only the body: header, kicker, title, page numbers, footer, contents and Rapid Review pages are generated.
  The chapter Rapid Review is built automatically (build.py chapter_exam) from the exam boxes and the side column.
- `content/decks/<id>.json`: flashcards `[[section, question, answer], ...]`.
- `content/img/`: images (cover.webp, icon.png, clinical photos). Name photos `<topic>_<thing>.jpg`, ≤ 900 px wide.
  The owner may send photos in a Word file: unzip the .docx and take `word/media/*`; labels under each picture say where it goes.
  **Photo layout rule (owner):** no small centred photo strips in the middle of a page (owner: "bad").
  Fill the width: a photo beside its text/list/box (`div.two` with `div.photo`), or `div.photos` side by side
  across the full column (see appendicitis). Drop poor-quality pictures rather than squeeze them in.
  Captions credit the source. Keep ≥ 40 px free at the bottom of every page (check.js; owner sees less room on the phone).
- `src/`: app shell, CSS, JS, manifest, service worker. Change these only for app features.
- Build: `python3 build.py` → `docs/` (committed) and `artifact/index.html` (not committed). Review copy is published
  with the Artifact tool from `artifact/index.html` + every file in content/img as `img/<name>` to
  https://claude.ai/artifact/TCV2sVb8tfxrEzcET5D1jX (pass it as `url` from a new session). If only the claude-artifacts MCP tools are available, publish `artifact/review.html` = `<!DOCTYPE html><html><head><meta charset><meta viewport>` + artifact/index.html (publish_files needs a doctype; files must be inside the repo). The review copy is always fully unlocked
  (build.py patches LOCKED in artifact/index.html only); the live book keeps the free-trial lock.
- Workflow: one chapter at a time; show the owner each finished chapter (republish the artifact) before starting
  the next. The book must be illustrated: SVG diagrams/ECGs/flowcharts drawn in-page; clinical photos where they help.
- Check: `node check.js [screenshot-dir]` must print "All pages fit." If a column is too long, move or
  trim content (move a section to another page of the topic, or add a page). Never shrink fonts.
- Resources are in `resources/` (the owner sends them chapter by chapter; keep a `resources/README.md` saying what each
  file is for). For each topic read every resource that covers it; put extracted text in `resources/text/` (not committed).

## Subscription (free trial + activation codes)
- **Trial (owner, 6 Nov 2026, as in Surgery; changed the same day to 1 h, then the first topic of each chapter stays free; chooser has «متابعة بالنسخة المجانية»).** Older note: on opening, a device with no code chooses «النسخة التجريبية لمدة 24 ساعة» · «الاشتراك في النسخة المدفوعة» · «عندي كود تفعيل» (`openChoose`); the trial opens everything for `access.trial_hours` from that moment (`prr-trial`), then everything locks; Worker `POST /trial` keeps each device's first start. Price 15,000 SDG.
- **Bankak (owner, Nov 2026, all books):** account 4674587, name سعاد عبدالكريم (`access.bankak_account` / `bankak_name`).
- **Flashcards organised (owner, Nov 2026):** Today / All topics buttons, a horizontal chapter bar (short names, colour badge, known/total;
  `prr-fcch`), then the chosen chapter's topics plus «All of chapter N» (deck key `ch:N`). QBank chapter tiles use the short names on one line;
  a part heading selects all its chapters; single-chapter parts share one group.
- **Flashcards and QBank looks (owner, Nov 2026):** the top-bar colour button also shows on Cards and QBank: day / eye comfort / night
  (night = dark default), saved in `prr-smode`, separate from the reader's `prr-bmode` (classes `.sday`/`.seye` on #cards and #qbank).
- **Question bank screen (owner):** four numbered steps (Mode · Questions · Chapters by part in a two-column grid · Number with 10/20/40/All),
  gold selection, sticky gold Start bar showing count and mode; re-render keeps the scroll position.
- `book.json` → `access`: free topics (owner's model, from the obstetrics app: the first topic of each chapter; `free_label` is the short Arabic line shown instead of the topic list; the drugs chapter is not free) with ALL their flashcards / questions (`"all"`); a chapter whose topics are all free also has a free Rapid Review;
  one code opens up to 2 devices (student sends both device codes), WhatsApp, price, Bankak account. Empty fields are hidden. Subscription text is in clear Arabic (owner, Nov 2026: no English words that jumble the line; buttons say «اضغط هنا للاشتراك», «تفعيل»; numbered steps «طريقة الاشتراك»).
- Online: `server/` = one Cloudflare Worker serving the book (docs/) + `/admin` control page + `/check`; see server/DEPLOY.md.
- Codes work like Dr. Arja Master Note: the owner makes codes `PMR-XXXX-XXXX` on `/admin` (note = buyer's name/phone, Copy message for WhatsApp,
  Reset devices, Switch off/on, Delete). The student types the code in the app (or opens `<app url>#code=PMR-…`); the Worker's `/activate` binds the
  device (`prr-dev`, max 2 per code, stored in a SQLite Durable Object, class CodesDB in worker.js) and returns a token `DEV.sig` (ECDSA P-256 signature of `PMR|pediatrics|1|<DEV>`), checked with
  `access.public_key` so the book also opens offline. `/check` relocks a device whose code is off/reset/deleted. The PRIVATE key lives only in
  Cloudflare (secret PRIVATE_KEY): never commit it.
- **Sync (owner): everything the student saves** — highlights, notes, drawings (`ink`/`idel`, per stroke id), page progress, and (`sm`, app.js `SM`:
  key maps stamped in `prr-smu`, newest per key wins) flashcards known, QBank answers/marks, previous tests, daily streak and last page — (`prog` = page key → [state, time], newest wins) are shared by the devices of one code: `POST /sync` (device proves itself with its token; data in the
  `sync` table of CodesDB, versioned). app.js merges per highlight (id = page key + start + end, `u` = last change, deletions kept in `prr-hldel`);
  syncs on open, 4 s after a change, when back online, and from **Sync now** in the Notes sheet. Free-trial devices do not sync.
- Locked: pages of non-free topics, Rapid Reviews of non-free chapters, other decks and questions.

## Changes ported from Surgery Master Review (owner, Nov 2026)
The app and build now follow surgery-rapid-review (merged 5 Nov 2026; keep porting its later app changes here):
- **Front matter:** Cover · About the authors · About · (Reviewers: `content/reviewers.html`, when the owner sends the names) · two Arabic
  how-to pages (`content/howto-app.html`, `content/howto-tools.html`) · **References** (`content/references.html`) · **Contents** on 2 pages
  (build.py `contents_pages`: a colour band per chapter with a faded picture `CH_IMG`, topics as small boxes three to a row; planned topics
  not written yet are shown dimmed without a page number). **Every new app feature must be added to the how-to pages.**
- **Chapter covers:** a chapter opens with a cover page when `content/img/chcover_<no>.jpg` exists (owner's illustration).
- **Emblem:** `content/img/logo.webp` (round seal) and icons `icon.png`, `icon-192.png`, `apple-touch-icon.png`. The current Pediatrics seal
  is the owner's seal (7 Nov 2026), cut from his chapter mock-ups and recoloured teal-navy + gold to match this book. Chapter covers 7–11 (Respiratory, Cardiology, Haematology, Nephrology, Neurology) from his mock-ups: three panels recomposed (900×450; 9–10 at 900×360 with a shorter picture box, app.css `.chcov.c10/.c11`) with a light grade toward the chapter colour.
- **16 chapters (owner, 7 Nov 2026):** Genetics is its own chapter 4 at the end of Part I (topic 4.1); the systems chapters moved up one (5 Infectious … 12 Endocrinology); chapter 9 is "Haematology" and holds Immunodeficiency & Allergy as 9.7; chapter 13 is Rheumatology (13.1, free as the first topic); 14 Emergencies, 15 OSCE, 16 Drugs. Cover pictures were renamed with the chapters (chcover_<new no>.jpg).
- **Chapter 13 Rheumatology (owner, 7 Nov 2026: "add topics if something important is missing")** has 4 topics: 13.1 `limp` Joint Pain & the Limping Child (free), 13.2 `rheumatology` JIA, 13.3 `sle` SLE & Juvenile Dermatomyositis, 13.4 `kawasaki` Kawasaki Disease, Vasculitis & Periodic Fever (FMF, PFAPA). ARF/RHD stay in 8.5 and HSP in 10.2 (linked, not repeated). Covers 12–15 from the owner's mock-ups at 900×300/304 (picture box 235–240 px, app.css `.chcov.c12`–`.c15`).
- **Rapid Review = exam recap cards (owner, 7 Nov 2026; one flowing stream `rr`, chapters follow on the same page, cards cut into pieces that join so every page is full):** one card per topic from `content/rr/<topic>.json` ({"sc": [3 exam scenarios "picture → **answer**"], "f": [[label, html], ...] in the order Key symptoms · Key signs · Diagnosis · Investigations · Differential · Treatment · Complications · Key numbers (OSCE topics use their own labels), "trap": html}); build.py `rq_card` replaces the old clue table when the file exists; a Rapid Review cover page (`content/img/rrcover.jpg`) opens the section. All 87 topics written.
- **Home:** light design (series logo, cover card, Continue button, part photo banners, study tools, daily cards, progress tiles,
  day/night button). **Reader:** tools bar along the top; Contents and Listen in the bottom bar; blank note pages (صفحة); highlights re-anchor
  after a re-layout; tap the page number to go to a page; scrolling down hides the bars (a tap brings them back).
- **Rapid Review:** at the end of the book, per chapter a colour band and per topic a table (clue / question → answer, Key numbers,
  Test yourself with answers hidden until tapped).
- **Topic title shown once** (pediatrics owner): no repeated title on a topic's later pages; the running head names the topic.
  No "(continued)" headings either: a box split across pages just goes on at the top of the next page (app.css `.mb.mcont`, paginate.js CONT_TOP 18); Contents page 2 has no "continued".
- **Review copy:** `artifact/index.html` has meta `review: true` (whole book open).
- **Deploy:** `bash server/deploy.sh` on "deployment"; or connect Cloudflare Workers Builds to this branch (server/DEPLOY.md).

- **Second account's work (Nov 6 2026):** the owner's other account wrote chapters 1–15 on branch `chapters` and ported reader tools on
  `main`, both from the first upload. This branch took chapters 9–15 (topics, decks, qbank, pediatric abbreviations/glossary, resources/
  pictures-needed.md) from `chapters` and kept its own chapters 1–8; the app was brought to surgery-rapid-review 54e5033 by a three-way merge
  (welcome card, pressure pen, stylus mode, marker, highlighter styles, pictures on pages, blank pages in 3 kinds/colours, roomier boxes).

### Writing style for junior clinical students (owner, Nov 2026; apply chapter by chapter, owner reviews each)
- Each topic opens with a 2–3 sentence introduction (what it is, why it happens, why it matters), formal textbook register.
- Explain the **why** in a short clause after key facts; short complete sentences instead of fragments.
- No long inline lists joined by " · ": use bullet lists or small tables (keep " · " for 2–3 short items).
- **Monitoring the response** wherever treatment is given: first sign of improvement, targets, when to stop or step down, signs of failure.
- **Numbers sit in the text:** no Numbers box on rewritten topics; figures go in the sentence or table row; numbers wanted only in the
  Rapid Review go in `<table class="rvnums">` in the aside.
- **Mnemonics:** standard memory aids in a `box mnem` (`<div class="mnl"><span><i>A</i>word</span>…`).
- **No cramped half-width boxes**; give every page `h2.s` sections; photos ≤ ~200 px high.
- **No crowded lines (owner):** a line or cell of several items joined by " · " becomes separate bullet lines (helper used for ch 1–3:
  scratch split.py; label "X:" kept with a sub-list); a crowded two-column list becomes a full-width table (see ftt Management).
- **Rapid Review fills its pages (owner):** pieces of 3 rows (build.py chapter_exam), paginate.js fills each RR page and leaves space only at
  the chapter's end; joined pieces keep 0 gap (app.css vjs rules).
- **Every hard word has a tap meaning (owner):** glossary now covers eponyms, organisms, drugs and clinical terms (~1,800 entries); after
  writing a topic, list words with no meaning (wordfreq rarity scan) and add them.
- **Pages fill in order (owner, Nov 2026):** paginate.js is greedy (no "even pages" balancing): each page takes pieces until the next does
  not fit; then a later whole box of the topic that fits (≤ 3 ahead) moves up; a box splits between its blocks, table rows (1 per piece)
  or bullet-list groups of 3 (build.py split_box), never before a picture or after a short lead-in. `tools/gaps.js` marks gaps mid/end.
- **Packing tools:** run `node tools/pack.js` (not paginate.js alone) after content changes: it plans, measures the real pages and
  tightens any page left with < 42 px (content/capfix.json), up to 5 rounds. `node tools/blockers.js [px]` lists mid-topic gaps and the box
  that did not fit. split_box also: two-column bullet blocks → one list; two-column blocks without a picture → stacked; a list of
  "Label: sub-list" lines → two-column table; ol.steps continue with counter-reset. Remaining gaps: boxes that keep a picture or diagram whole.
- **Tables are never split (owner, Nov 2026):** a table stays whole on one page (split_box breaks a table only if its text > 2600
  characters, i.e. taller than a page); boxes may still break between blocks and inside lists.
- **Paragraph stays with its table/list (owner):** a box never breaks right after a `<p>`; the move-up looks 6 boxes ahead; spare
  space on a mid-topic page is spread between its boxes (vj up to 56 px), never on a topic's last page.
- **No repeated points in the Rapid Review (owner, Nov 2026):** a Key number (`numt` / `rvnums` row) that restates a Clue switch row, Formula or
  Try it answer of the same topic was removed (68 rows). Do not add a Key number for a fact the side column already gives.
- **Tap meanings in every box (owner, 7 Nov 2026):** a glossary word is explained once per box (`.box`, `.mb`, flashcard face, QBank), not once per page
  (app.js termPass `TSC`), so a word in a later box on the same page still has its meaning. A whole-book scan (unmarked words, wordfreq zipf < 2.6)
  added ~390 glossary entries; repeat the scan after new content. **Arabic** in book pages uses the shipped Cairo font (`content/img/fonts/cairo-arabic-*.woff2`,
  10.4 pt); Inter WOFFs are shipped there too. The OSCE chapter (15) will be rewritten for Sudan exams from the owner's coming resources.
- **Topic titles on one line (owner):** build.py gives titles over 32 characters a smaller font (min 16.5 pt) instead of wrapping.
- **Chapter 15 (was 14) OSCE rewritten (7 Nov 2026)** as 12 topics (history, osce-hx-newborn, osce-hx-child, osce-growth, osce-resp, osce-cvs, osce-abdomen (owner: each system its own topic), osce-neuro, osce-newborn, osce-dehydration, osce-counsel, osce-data) from resources/osce (Shendi checklists, Ebedya, lil); Arabic history questions in Sudanese colloquial with no label; old `examination`/`osce` topics removed.
- Done in this style: **chapters 1–3** (Nov 2026). Next: chapter 4 onward, one chapter at a time, owner reviews each.

## Name and cover (owner, 8 Nov 2026)
The book is **Pediatric Master Review** (book.json `subject` "Pediatric"; manifest, worker message, about pages). Cover `content/img/cover5.jpg`
(owner's green cover, badge changed to "1st Edition", "Hematology & Oncology" changed to "Hematology"; Urology/Orthopedics-type items on the
covers are future topics, kept). Flat seal `logo3.webp` + icons (green/gold, "PEDIATRIC · PD · 1ST EDITION"); app shell colours follow the green
cover. Home progress card: gold ring + four tiles (mastered, flashcards, topics, questions with % correct).

## Drug section (owner, 7 Nov 2026, as in the Obstetrics book)
Chapter 16 opens with the owner's poster `content/img/drcover.jpg` (book.json chapter key `poster`; build.py page kind 'poster', meta `dr`).
The drugs topic is built from `content/drugs.json` (intro + 11 groups of drugs: name, mechanism, use, dose, side effects; labels from the old
table heads) by build.py `drug_atoms`: one whole card (`.dk`) per drug under a coloured band (`.dgb`, kind 'gtitle'). paginate.js keeps a group on
one page when it fits, starts a bigger group on a new page and shares its cards evenly; build.py spreads spare height (`--vj`, `--rqx`).
Home study tools as in Obstetrics: Question bank, Flashcards, Lectures, Rapid review, Pediatric drugs (`drTool` → META.dr), My notes.

## Handover between the owner's two Claude accounts (Nov 6 2026)
The owner works from two Claude accounts (subscription limits). Both must continue from the SAME code:
- **Pediatrics:** the working branch is `claude/confident-turing-evm4gu`; `main` is kept equal to it (other account: start from `main`
  or that branch, pull first, and push back to both). Branches `chapters` and the old `main` were merged in (chapters 9–15, reader tools).
- **Surgery** (`surgery-rapid-review`): branch `claude/surgery-rapid-review-app-eoho37` (Cloudflare Workers Builds deploy on push).
- **Obstetrics** (`obstetrics-master-review`): branch `main` (GitHub Actions deploy on push).
- Before starting in a new session: `git pull`, read this file, then `git log --oneline -15` to see the last work.
- **Deploys:** all three books deploy by themselves on push (Pediatrics from `main` via Cloudflare Workers Builds). Only the fallback
  `bash server/deploy.sh` needs CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and PMR_ADMIN_PASSWORD in the session's environment.
- **Review artifact:** https://claude.ai/artifact/TCV2sVb8tfxrEzcET5D1jX belongs to the first account; the other account cannot
  update it, so it publishes its own review copy (write its address here) and the owner uses whichever is newer.
- **State at handover:** all 15 chapters are in the book; chapters 1–3 rewritten in the junior style with covers for 1–5;
  subscription texts in Arabic, Bankak, QBank in steps, flashcards by chapter, day/eye/night looks (ported to Surgery and Obstetrics).
  **Next:** junior-style rewrite of chapter 4 onward (one chapter at a time, owner reviews each), pictures for chapters 9–15
  (resources/pictures-needed.md), remaining mid-topic gaps (`node tools/blockers.js`).

## Inside the Student Master Review platform (owner, 11 Nov 2026)
The book also opens inside the Student Master Review platform (https://student-master-review.pages.dev, repo obstetrics-master-review/platform/),
in a frame under no bar. A small script at the end of `src/shell.html` (`#smrBack`) runs only when the book is in a frame whose parent is that
platform (ancestorOrigins / referrer, kept in sessionStorage `smr-parent`): it adds one small round button (back arrow + platform logo) on Home (top corner of the cover and title card, `.hm-top`)
that sends `postMessage({smr:"library"})` to the platform, which returns to its library. Opened on its own, nothing changes.
Progress for the platform (owner, 11 Nov 2026): `window.__smrStats` (end of src/app.js) returns pages read/mastered, questions answered/correct/wrong,
flashcards known, topics completed, streak and per-chapter figures; the end-of-shell script sends them to the platform (`{smr:"stats"}`) while the book
runs inside it. Deploy note: push to the LIVE branch first; Cloudflare builds a commit once, and a commit first pushed to another branch only gets a preview build.

## New app design (owner, 11 Nov 2026: "make them as the new Obstetrics design"; Pediatrics first, own green colours)
Preview only until the owner approves: `PRR_V2=1 SRR_OUT=build/v2 python3 build.py` lays `src/v2.css` (shell/Home/hub styles copied from
obstetrics-master-review/src/v2.css, palette `peds`), `src/v2.html` and `src/v2.js` (inside app.js's closure) over the old shell (build.py `v2_layer`);
a normal build (docs/, live) is unchanged. Stage 1 done: welcome screen, header, side menu (PC) / bottom bar (phone), Home, Chapters + chapter page,
Practice, Resources, Settings, profile, help, progress sheet; reader, cards, question bank, search and lectures are the old screens inside it.
Preview: https://claude.ai/artifact/K1L6WC1PFcDdjo9EthoCMy (build/v2/review.html = review copy, whole book open). Next: stage 2 (reader bars, question
bank and cards in the app colours, language), then go live by building docs with PRR_V2=1 (push main first).
Opening and language (owner, 11 Nov 2026): the greeting shows on every opening; a device that is not subscribed and not in a trial is then offered the choices (subscribe · trial while unused · free), only the first opening must be answered. Inside the Student Master Review platform the book follows the platform language (`window.__smrLang`) unless the student chose a language inside the book (`localStorage smr-langown`); a change of language in the platform settings applies to every book.

## Exactly like the new Obstetrics app (owner, 11–12 Nov 2026) — preview build only until the owner approves
- The app screens ARE the Obstetrics app code: `python3 tools/port_v2.py` copies obstetrics-master-review/src/v2.js, v2.search.js,
  v2.tools.js, v2.lang.js, v2.css, v2.html into src/ with the replacements in tools/v2book.json (names, palette, prefix prr-, pictures,
  qbank-v → qbank). This book's own parts: src/v2.book.js (start of the closure: page names p.t / p.f, tpages, tRead/tMast/pct, question
  records, the licence interface `window.__lic`), src/v2.book.post.js (end: sync hooks, About tiles open the book's own pages, no posters),
  src/v2.book.css (palette, hides the older screens). Do not edit the ported files by hand: change Obstetrics, then re-run port_v2.py.
- Build the preview: `PRR_V2=1 SRR_OUT=build/v2 python3 build.py` (build/v2/index.html and review.html; docs/ stays the old app).
  User-manual pictures: serve build/v2 and run `node tools/help_shots.js` (content/img/help_*.jpg). Emblem: content/img/v2_logo.webp
  (owner's new logo, circle only; v2_logo_full.webp with the title). Preview: https://claude.ai/artifact/K1L6WC1PFcDdjo9EthoCMy
- Subscription = the shared Supabase system of the Obstetrics book (one admin for the three books, book 'ped'): requests, receipts,
  plans, device link numbers. src/app.js: `window.__sbRpc` (adds p_book to obs_request_status / obs_request_submit), hex device id
  prr-sdev, the book's key in prr-k checked against access.key_hash (HASK), sync through obs_sync_get / obs_sync_put. Old codes from the
  Worker still open the book until access.old_until (launch day + one month). key_hash is set (migration 009 applied 12 Nov 2026); old_until goes in tools/v2book.json "access" on launch day
  once the Supabase migration (obstetrics tools/supabase/pending/009_three_books.sql) is applied. Tests used: a simulated Supabase
  (request → approval → opens by itself → sync; a forged key is dropped).
- Go live (after the owner approves): set key_hash + old_until, build docs with PRR_V2=1, new icons from v2_logo, push the live branch.
- **Automatic sync (owner, 12 Nov 2026: "once there is internet, notes and every edit sync and upload by themselves, even with one phone"):**
  a block right after the sync start (`/* Automatic sync … */`, same in the three books) watches localStorage writes of the synced keys
  (highlights, notes, drawings, page marks, cards known, question answers, tests, bookmarks, blank pages, streak) and starts a sync 4 s later;
  `<prefix>-dirty` = changes not yet online (kept across restarts); retried every 30 s when the upload failed; a check for other devices'
  changes every 3 minutes while the app is open; upload on pagehide / going to the background. Subscribed devices only (sync is per subscription).
- **One app (owner, 12 Nov 2026):** this book's own address (and an installed copy of it) now moves the student into Student Master Review
  (https://student-master-review.pages.dev/#read-<book>), carrying the device identity (dev, act, code, sdev, trial, name, settings) after the #;
  scripts at the top and end of src/shell.html (same as in Obstetrics; see its CLAUDE.md "One app"). Only the production host names move.

## The new app is LIVE (owner, 12 Nov 2026: "Pediatrics and Surgery still have old features")
docs/ is now built with the new app (the Obstetrics design, tools/port_v2.py) by default: `python3 build.py` (PRR_V2=0 builds the old design).
Icons img/v2-icon-192.png / v2-icon-512.png / v2-apple-touch.png (the owner's new emblem on the book's light colour), manifest colours to match.
Old activation codes (Worker) keep working until access.old_until = 12 Dec 2026 (tools/v2book.json); new subscriptions go through the shared
system and the one admin page. The Library button sits beside the new Home greeting (#v2homeW .hgr), as in Obstetrics.
- **Levels and clean wording of flashcards and questions (owner, 12 Nov 2026, as in Obstetrics):** card = [section, question, answer, level 1–3,
  key of the old wording]; question JSON gets "d" (level) and "id" (old id when the stem was reworded), so known cards and answers stay.
  Chapter files `tools/levels/ch<N>.py` (CARDS per topic with the old index; QS per topic index), applied with `python3 tools/levels/apply.py`.
  App (src/app.js): Level row in flashcards (`prr-fclv`) and step 3 «Level» in the test builder, shown once any card/question has a level.
  Done for ALL 16 chapters (12 Nov 2026): 2,569 cards (924 easy, 1,377 medium, 268 hard) and 770 questions; 8 exact duplicate cards removed.
  Chapters 13 and 15 use LV (one digit per card) + REW (rewritten question/answer) instead of full CARDS lists. Surgery has the same app code; its cards are next.

## Front pages in the poster design (owner, 12 Nov 2026: "the beginning of the book still has the old design")
About the authors, About this edition (with disclaimer, copyright and thanks), Reviewers («فريق المراجعة», the owner's layout: head of the
team and deputy in Surgery, members, thanks with the cover), How to use the book and the app (six steps with app screenshots), Study tools
(the new reader's tools) and References are made by `python3 tools/frontpages.py` (same file in Pediatrics and Surgery; the book's colours,
counts of chapters/topics/cards/questions read from the content; CSS block `fp:start … fp:end` in src/app.css). Do not edit those content/*.html
by hand: change the script. A poster sent by the owner fills its page instead (`OWNER`; Surgery references = content/img/ab_refs.jpg, his
picture). The About tiles open each page as a poster (`ab_<name>.jpg`, thumbnails `abt_<name>.jpg`, as in Obstetrics): after a build, serve docs/
and run `node tools/frontshots.js http://localhost:PORT/ <prefix> && python3 tools/frontshots.py`, then build again. The owner's AI posters
can carry wrong names/universities (his Surgery reviewers poster did): names and universities come from the book's own list. New app
features go into the how-to / study-tools pages through this script.

## Speed (owner, 12 Nov 2026: "the app is very slow: opening a book, opening its content, moving between pages and chapters")
Measured on a simulated mid-range phone (Chromium, CPU 4x slower): start 2.1 s → 1.2 s, opening the reader 5.7 s → 0.7 s, smooth scrolling (median frame 17 ms).
- **Pages are built on demand** (src/app.js `LAZY`, `ensurePage`, `renderPage(i,force)`): at start every page is only an empty sheet of the right
  size (`.pw` > `.bk`); its content is cloned from the `<template id="bookPages">` source when it comes near the screen (`decorateNear`: pages on
  the screen at once, the next ones in idle time through `DQ`). Search text, highlights' text and page keys read the SOURCES (`srcPages`), never
  the built pages. Anything that needs a page's DOM must call `ensurePage(i)` first. `window.__renderAll()` builds everything.
  **Tools** (paginate, check, measure, screenshots) run in an automated browser (`navigator.webdriver`) and get all pages built at start, as
  before; set `window.__lazy = 1` before the page loads to test the students' way.
- **Pages as text (owner, 13 Nov 2026: "still a delay opening Surgery and Pediatrics"):** build.py puts the pages in `<script type="text/x-pages"
  id="bookPagesTxt">` (`</script` and `<!--` escaped), not in the `<template>`; app.js splits it per page and `srcPages` is a Proxy that makes a page
  from its text the first time it is read (`PGR` = the raw array; `TEXT` for search is made by `textReady()` at the first search). Never read every
  `srcPages[i]` at start. Automated tools (navigator.webdriver) get `#bookPages` filled as before. The platform hides its «Opening…» screen when the
  book posts `{smr:'up'}` (end of src/shell.html), not on the frame's load event.
- **Each page is its own layout island**: `.pw{contain:strict}` and, with lazy pages, `html.lz .pw{content-visibility:auto}`. Do not put
  anything inside a `.pw` that must show outside its box.
- **Scroll**: one update per frame (`onScroll('s')`); the bars, page number and saved position are rewritten only when the page in view
  changes (v2.js `pill` too). Do not add work to the scroll path; never write the DOM or localStorage on every scroll event.
- **Page spacing** (`fillPage`): the value is found by interpolation (about 3 layouts instead of 9); the result is the same within 2 px.
- **Opening from the device**: the service worker answers the book page from the saved copy at once (no waiting for the internet). A new
  build has a new worker file (cache name = page hash): the browser finds it in the background, the worker saves the new page and reloads
  the open book (also asked again when the app returns to the screen after 30 minutes). Do not go back to "internet first".
- **Page spacing is measured when the book is built (owner, 13 Nov 2026: "Pediatrics feels faster than Surgery and Obstetrics").** Opening a
  page made the phone lay it out 20–50 times to find `--ft` / `--fgap` (Surgery and Obstetrics about twice as much as Pediatrics). Now
  `node tools/fill.js` runs the app's own `fillPage` once on every page and writes `content/fill.json` ({styles hash, page hash → spacing});
  build.py gives every page `data-h` (hash of its HTML) and, when its HTML and the styles are unchanged since the measuring, `data-fl`;
  `fillPage` applies `data-fl` with no measuring. **After any change of content or styles run:**
  `python3 build.py && node tools/fill.js && python3 build.py` (if it is forgotten nothing breaks: changed pages carry no `data-fl` and are
  measured on the phone as before, only slower). Phone simulation after this: opening the reader 0.41 s → 0.31 s, a topic 0.19 s → 0.13 s.
- **Drawings and notes no longer slow the start (owner, 13 Nov 2026: "still not as fast as Pediatrics").** Every saved drawing used to be built
  at each opening (a student with drawings on ~200 pages waited about 1.5 s longer, so a much-annotated book felt slower than a clean
  one). `inkRender(i)` now does nothing for a page that is not built yet; `renderPage` draws a page's ink when it first builds the page.
  The check that re-anchors highlights (`reanchorHL`) runs 2.5 s after the start, not during it.
- **The greeting no longer comes twice (owner, 13 Nov 2026).** A new version used to reload the book in front of the student (the service
  worker navigated every open page, and the page reloaded itself within 90 s). Now the worker never reloads pages, and the page (head
  script in src/shell.html) reloads itself ONLY while the student cannot see it: the app is in the background, or the book is waiting off
  the screen inside Student Master Review (IntersectionObserver on the frame). A book on the screen keeps running; the new version shows
  at its next opening. Tested with a local parent page: on screen = no reload, off screen = one silent reload.
- **Admin changes reach the phone at its next opening (owner, 13 Nov 2026: "make the change reach the phone immediately"; then "every minute will slow
  their phone"):** a subscribed device asks `obs_check` on opening, when the app comes back to the screen, when the internet returns and every 10 minutes while open (Obstetrics licence.js
  `recheck`, Surgery/Pediatrics src/v2.book.js `recheck`); a new end date / plan / name is shown at once (event `obs-sub`, v2.js re-renders);
  ended, switched off or removed → locked. A locked device that had a subscription (`-ended` / `-wassub`) asks `obs_request_status` on opening and every
  10 minutes (v2.js `poll`), so a renewal or switch-on opens it by itself.
- **Messages and adding a book (owner, 13 Nov 2026; migration 012):** table `obs_msgs` (one conversation per student: `tk` = 'p:' + last 9 digits
  of the subscription's phone, so the same student in every book; 'c:' + code without a phone; 'd:' + device without a subscription). App
  (v2.js, ported): Help and Notifications have «مراسلة الإدارة» → screen `v2msg` (chat, `obs_msg_send`); answers come with `obs_msg_list` on
  opening, return to the app, internet back, every 10 minutes and every 20 s while the chat is open (`mpoll`, kept in `<px>-msgs`) and show
  first in the notifications («رسالة من الإدارة», with the sound). Admin: «Messages» view (red count, sound for a new message, conversations,
  reply, delete), «Message» on each student card, «Add a book» (`obs_admin_add_book`: a subscription of the missing book with the student's
  name and phone + a link number valid 14 days, sent to the student as a message: Subscription → «مشترك على جهاز آخر؟»), «Link number» on a
  book row with no device yet (`obs_admin_pin`, a new 14-day number).
- **Overview, editing and deleting messages (owner, 13 Nov 2026; migration 013):** admin «Overview» tab = subscribers per book and per type.
  The student taps their own message → «تعديل» / «حذف» (`obs_msg_edit`, `obs_msg_delete`, only messages the student wrote, «عُدّلت» shown); the
  owner has ✎ / ✕ on each message (`obs_admin_msg_edit` for his own answers, `obs_admin_msg_delete` for any). `obs_msg_list` now returns the
  whole conversation every time (`p_after` ignored) with `e` = edited, so an edit or deletion on one side reaches the other. The admin Messages
  screen checks every 8 s while it is open (30 s elsewhere) and redraws only when something changed, keeping a half-written answer.

## New address studentmasterreview.com (owner, 13 Nov 2026: "students in Sudan report the link is not working", ERR_QUIC_PROTOCOL_ERROR)
Some Sudanese networks break HTTP/3 (QUIC), which *.pages.dev / *.workers.dev always offer. The owner bought studentmasterreview.com in
Cloudflare and switched **HTTP/3 (with QUIC) off** for it (Speed → Settings → Protocol Optimization). Addresses: platform
https://studentmasterreview.com (Pages project student-master-review), books https://obs.studentmasterreview.com (Pages obstetrics-master-review),
https://srg.studentmasterreview.com and https://ped.studentmasterreview.com (Workers, custom domains). **Use these in all new links.**
- Moving the students (a phone keeps its data per address): the platform's old address (index.html, `window.__smrOld`; app.js does nothing
  there) loads each book's OLD address in a hidden frame with `#smr-ident`; the book (end script of src/shell.html, same in the three books)
  saves what is not online and posts `{smr:'ident',id,b}` (its identity keys) to https://student-master-review.pages.dev only; then the platform
  moves to `https://studentmasterreview.com/#home~move-<book>=…~plat=<smr-* settings>` (after 3 answers, or 30 s; «متابعة الآن» after 8 s).
  The new platform imports `~plat` (keys not already set, setup kept) and hands each book its identity as before (`smr-move-<book>`).
  A book opened on its own address (old or new) moves to https://studentmasterreview.com with its identity. Tested in Chromium with all eight
  hosts routed to local builds: device numbers, names and settings arrive. A student whose move carried nothing can still join with
  «مشترك على جهاز آخر» (owner approves with «Link to…»).

## Later on 13 Nov 2026 (owner)
- **Student's own name everywhere (migration 015):** the name a student types (Settings → profile, or the platform profile) replaces the
  name the owner wrote: v2.tools.js `pushName` → `obs_set_name(dev, name)` rewrites the name part of the note (phone kept) of the device's
  subscription and of every subscription with the same phone (all books), so the admin and every book show it. Retried at each opening
  until it reaches the server (`<px>-nameup`).
- **No old codes any more:** «عندي كود تفعيل قديم» is gone from Subscription; the admin's "Bring the … subscribers" cards are gone; the
  Surgery / Pediatrics Workers no longer serve `/admin` or `/api/codes` (410). Old codes already in use stay Monthly subscriptions.
- **Receipt:** the app no longer says the receipt is optional (it is still accepted without one).
- **New versions reach resumed apps:** each book's head script (src/shell.html, same in the three books) and the platform (js/app.js) ask
  the browser to look for a new version when the app comes back to the screen (after 1 minute), 5 s after opening and every 10 minutes
  while open; a phone that resumes the app from memory never loaded the page again, so it kept the old version for hours.
- **Deploy retries:** deploy.yml tries the Pages secret and the deploy 3 times (Cloudflare sometimes answers 503).
- **A second admin (migrations 016, 018):** `obs_is_admin()` = the owner's original check (renamed `obs_is_owner()`) OR an email in table
  `obs_admins` (it already existed in the database). Admin → Overview → "People who control this admin": Owner / Admin beside each email,
  the owner adds or removes admins (`obs_admin_admin_set`; nobody can remove their own email). No email is written in this public repo.
- **Same student on two cards (migration 017):** a student card's «Same person as…» moves everything to the other card: its subscriptions
  take that card's name and phone (cards are grouped by phone), and a book both cards have is merged (`obs_admin_merge`: devices moved,
  device count raised, better plan and later end date kept, synced notes kept or re-uploaded by the devices, the second subscription removed).
- **Books added by the admin open by themselves (owner, 14 Nov 2026):** v2.js (ported from Obstetrics) reports this book's device number to
  Student Master Review and, when the book has no subscription, calls `obs_auto_join` with the other books' device numbers on the phone;
  the same student's subscription of this book (same sid or phone) takes the device with no link number. Details in the Obstetrics CLAUDE.md
  (migration 023).

- **Book guide on the first opening (owner, 14 Nov 2026):** seven screens with this book's own pictures (content/img/tour_<n>.webp) after the greeting, before the subscription choices; seen once (`<px>-btour`); Settings → دليل الاستخدام → «جولة في الكتاب» shows it again. Code in the ported src/v2.tools.js (`__btour`); details and the picture script in the Obstetrics CLAUDE.md ("Two guides"). The app (Student Master Review) has its own guide.
- **Sync when a book is opened or closed inside Student Master Review (owner, 14 Nov 2026):** a book frame stays loaded when the student
  goes back to the library, so the app's own open/close syncs never ran. The platform (js/app.js `tellVis`, `SHOWN`) now posts `{smr:'show'}`
  when a book comes forward and `{smr:'hide'}` when it leaves the screen; the end script of each book's src/shell.html calls
  `window.__smrSync()` (= syncNow: fetch the other devices' changes, upload what is not online) on both. Opening or closing the app itself
  already synced (start, visibilitychange, pagehide).

## The book in the Obstetrics design, and a full review (owner, 8 Dec 2026: «the pediatric book has a lot of mistakes and wrong use of language … check word by word and page by page … change text and design to the new Obstetrics design, keep pictures and every chapter's colours, fix page size and empty spaces»)
- **Design pipeline (tools/nd, same as obstetrics-master-review/tools/print):** `python3 tools/nd/build.py [chapters]` reads content/topics/<id>.html
  (side column ignored on the pages; it stays the source of the Rapid Review; numt rows become a Key numbers box at the topic's end) and writes
  build/nd/pd.html in the print markup (chapter cover with picture and topic list, topic title bar, numbered sections «N.M.k», boxes with a
  coloured title band, figures «Figure N.M.k» with one caption, every chapter in its own colours). The old side-by-side wrappers (`div.two`,
  plain `<div>`) are unwrapped so every paragraph, list and table can break between pages. `node tools/nd/pages.js` lays it on A4 pages
  (tools/nd/paginate.js: tall-row tables may break with one row on each side) → build/nd/pages.json; `python3 tools/nd/to_app.py` makes app
  pages (content/nd/pages.json, content/nd/nd.css: classes prefixed q-, styles scoped to .ppx, fonts PInter/PSrc/PCairo subset to
  content/img/fonts/pp-*.woff2). build.py uses content/nd for every chapter in it (`PRR_ND=0` builds the old layout): pages
  `<section class="page pp cN"><div class="ppx">`, page numbers and the cover's topic pages filled in, meta pages `kv: 'n'`.
  Full flow: `python3 tools/nd/build.py && node tools/nd/pages.js && python3 tools/nd/to_app.py && python3 build.py && node tools/fill.js && python3 build.py`.
- **Saved work carried over:** page keys of new-design pages are `<topic>~n:<k>` (app.js `pgGroup`); old highlights are found again by their
  words in the same topic (reanchorHL), old page marks are carried over once in proportion (content/nd/kvold.json = pages per topic of the
  old layout, made once from the live build of 8 Dec 2026; never regenerate it), the last page read maps proportionally (lastPage).
  Tap meanings and topic links work on these pages (app.js TSKIP / skipNode skip .q-rh .q-rf .q-tt .q-cov .q-fn .q-sn; once per .q-box/.q-sec).
- **Review, chapter by chapter:** every line of the topic (main and side column), its flashcards, questions and content/rr card is read;
  medical errors corrected to the current guideline (named only), casual or unclear wording rewritten in formal textbook English.
  A reworded question stem keeps its old record key in "id" (app.js qid); cards keep their key in field 5.
  Chapter 1 done (8 Dec 2026): egg allergy no bar to MMR or influenza vaccine (only yellow fever), observation after anaphylaxis 6 h (12 h after
  two doses, RCUK 2021), chromosomal microarray for unexplained global delay, congenital toxoplasmosis = diffuse calcification with hydrocephalus,
  "Skull and bone disorders" (not "thick skull") for achondroplasia/OI, acute kidney injury wording, small wording fixes.
  Preview (this account): https://claude.ai/artifact/K1L6WC1PFcDdjo9EthoCMy (build/ndtest/review.html via `PRR_REVIEW=1 SRR_OUT=build/ndtest python3 build.py`).
- **The Medicine book's page (owner, 10 Dec 2026: «the pediatric app looks somehow disorganised and text is small; I wonder if it can be like
  the medicine app because it is well organised»):** tools/nd/med.css (loaded last by tools/nd/build.py) lays every chapter out on the Medicine
  page itself: 816 × 1152 px, text area 718 × 1046 at 49 / 53 px (paginate.js `H = 1046`; to_app.py no longer scales the page), 13 pt Inter for
  text, lists, tables and boxes (captions 12.5, box labels 11.5), the Medicine topic title (number badge, serif title, rule), numbered section
  titles (tab with an arrow point, serif title on a fading tint), framed tables with a tinted header row, tinted boxes with a title band and a
  sign (⚠️ Exam trap orange, 👉 Best next step green, 📋 guideline slate, 🔑 core blue, 💡 Mnemonic indigo), square bullets, numbered circles,
  Medicine running head and foot; every chapter keeps its colour. The page fill changes spacing only (`--px`, `--lx`), never the text size.
  pages.js `fitSvgs` sizes each drawing so its usual label reads at about 12.5 px (≤ the column, ≤ 470 px high). Book 444 app pages
  (chapters 389, was 328); 5 pages in the middle of a topic end more than 150 px short. Preview updated (artifact above).
- **Titles not at the foot, no section tails (owner, 10 Dec 2026: «the same problem, some titles start at the end of a page and some topics
  end in the beginning of pages»):** tools/nd/paginate.js: a section title never starts below 68 % of the text area unless its whole section
  fits under it, and below 45 % only when its section fills the page to within 150 px of the foot; a cut paragraph, list or table keeps
  3 lines, items or rows on each side (2 for tall rows). tools/nd/pages.js lays the book out 6 ways (topics cut at 100 / 96 / 92 / 88 / 84 %
  of the page, or set a little tighter) and each topic keeps the way with the lowest cost (gaps over 60 px, a last page under 40 %, pages,
  section ends under 200 px carried to the top of the next page, titles low on a page whose section runs on); then a page break that still
  leaves a short section end is moved up (`window.__cutx`, per block id) when that topic costs less. build/nd/plan.json keeps the choice.
  Section ends under 200 px at the top of a page 40 → 17 (3 under 140 px); 412 chapter pages.
- **A picture and the text that explains it on one page (owner, 10 Dec 2026, on «1.1.16 Reading the chart»: «the text speaks about the
  chart, how can it be on another page»):** tools/nd/paginate.js: the paragraphs and lists that follow a picture (`.fig`, `figure`) in its
  section, up to the next box, table or title (at most `EXPLMAX` 420 px), are not cut from it: the page is first set a little closer
  (`--px` down to −2.5, kept as `data-sq` through the page fill) and the picture made up to 15 % smaller (`figScale`); if that is not enough,
  the picture opens the next page with its title and its text. Text after a picture is no longer moved up before it to fill a page.

## HANDOVER (12 Dec 2026): print books without OSCE, ≤ 250 pages each, + one small OSCE book — unfinished, continue here
Owner (12 Dec 2026, after the Surgery print cost came out high): «I want all the OSCE to be as one separate pdf book … make pdf print for
all obstetric, surgery, pediatric and medicine without OSCE and try to make the pages like 200 for each book, and small OSCE book … 200 or
250 is the maximum for the books». How to shorten = his Obstetrics rule (1 Dec 2026): «keep the facts as much as possible, reduce the
wording, the unnecessary pictures and other things». Shortening is PRINT ONLY (the app keeps its full text). Every number of the app topic
must stay in the print text (`python3 tools/print/numcheck.py <topic ids>` in Surgery/Medicine: every number of the app topic main column must be found in content/print/short/<id>.html).
Work branch in all four repos: `ccr-6365750d-48evi6` (Medicine's own branch is ccr-38b3f943-ba1ode; this work is on ccr-6365750d-48evi6,
push with `git -c push.negotiate=true push -u origin ccr-6365750d-48evi6`). Nothing goes to a live branch without the owner's word.

**State per book (whole PDF pages = front + Contents + body):**
| Book | Command (main book, no OSCE) | Now | Target | What is left |
|---|---|---|---|---|
| Obstetrics | `PART=main python3 tools/print/build.py 1 2 3 4 5 6 && node tools/print/render.js` | **175 (done)** | ≤ 250 | nothing; OSCE part below |
| Surgery | `PART=main python3 tools/print/build.py && node tools/print/render.js` (`QUICK=1` = one layout, prints pages per chapter, ~1 min) | 359 body | ~200–240 | print-only short texts `content/print/short/<id>.html` for chapters 2–17 (chapter 1 done: 25 → 16 pages); about −35 % wording, fewer pictures/boxes, as Obstetrics |
| Medicine | `PART=main python3 tools/print/build.py && node tools/print/render.js` | 274 (3 front + 2 Contents + 268 body) | ≤ 250 | look at the PDF (fonts `pdffonts` = only CID TrueType, layout); cut ~25 pages with print-only short texts (model: medicine content/print/short/acs.html, −15 % words = −1 page); see the Medicine CLAUDE.md |
| Pediatrics | `PRINT=1 PART=main python3 tools/nd/build.py && node tools/nd/print.js` (`QUICK=1` too) | 288 body (QUICK) | ≤ 250 | full print.js run not tried yet; then: let a topic run on after the previous one (as Surgery `TTROOM`), maybe 10.4 pt, an Abbreviations list (others have one), shortening; ask the owner whether chapter 16 Drugs stays (it was archived for the House Officer handbook in Obstetrics and Surgery) |

**Tools made (12 Dec 2026):**
- Surgery and Medicine share the SAME print tools (book-neutral): `tools/print/{build.py, paginate.js, render.js, print.css, frontmatter.js,
  fixes.py}` + per-book `content/print/print.json` ({name, subject, edition, year, stem, pdf, print_color, osce: [chapter nos], front_ids,
  cover_app, cover_print}). Medicine got a copy of Surgery's (fixes.py emptied, hardwords.json = Surgery's list for now: make a medicine
  list). `PART=main` leaves out the chapters in `osce`; `PART=osce` builds only them, numbered `OSCE_NO` (env), with no abbreviations;
  render.js then takes `START` (first page number) and writes `build/print/<stem>_osce.pdf` + `<stem>_osce.json` (pages, start, chapters with
  their pages) and stops (no front pages). Running head in osce mode «OSCE Master Review · 1st edition».
- Obstetrics: `PART` in tools/print/build.py drops (main) or keeps only (osce) the short-text `<sec>` whose title matches «(OSCE» or «OSCE
  station» (PPH, eclampsia, shoulder dystocia, cord prolapse drills; normal delivery, episiotomy, partogram, CTG stations); chapter 7 is the
  OSCE chapter. **render.js has no PART/START yet** (add as in Surgery before making the OSCE book).
- Pediatrics: `tools/nd/build.py` with `PRINT=1` = A4 print (no med.css, slim chapter band instead of the chapter cover, writes
  build/nd/pd_print.html; `PART`, `OSCE_CH=[15]`, `OSCE_NO`); `tools/nd/paginate.js` takes `window.__hmax` (A4 = 992) and puts the slim band
  at the top of the chapter's first page; new `tools/nd/print.js` = A4 render (drawing sizes, per-topic search like pages.js, running head,
  `START`, checks, front = cover5.jpg + frontmatter.js + one-page Contents) → `build/nd/Pediatric_Master_Review.pdf`; PART osce →
  `pd_osce.pdf/json`. Front texts `content/print/front.json` (8 reviewers from page 004; OSCE named as a separate book).
- `tools/print/frontmatter.js` is the same file in the four repos (Reviewers page only when front.json has reviewers).
- Front texts of every book say the OSCE stations are in the separate book «OSCE Master Review».

**The OSCE book (not started):** run each book with PART=osce and running page numbers (START = 1 + pages before), e.g. Obstetrics (ch 7 +
the station sections, grouped into OSCE topics), Surgery ch 18 (~11k words ≈ 38 pages), Medicine ch 11, Pediatrics ch 15; then a small combiner
script (in obstetrics tools/print, e.g. osce_book.py) that makes a cover + Contents from the four `*_osce.json` files (Part I Obstetrics …
Part IV Pediatrics) and merges the PDFs (pypdf). Keep it small: Arabic only in the general frames (opening/closing, history frame,
counselling), condition stations as English «Ask | Points toward» tables, few photos (Obstetrics precedent, CLAUDE.md "About 200 pages").

**Word counts** (app text, all chapters): Surgery 117.8k (OSCE 10.8k), Medicine 85.8k (OSCE 7.9k), Pediatrics 75.2k (OSCE 11.4k, drugs 1.8k);
Obstetrics short text ≈ 348 words a page. Rule of thumb: ~300 words a page with pictures and tables.

**Order of work:** 1) Medicine to ≤ 250 (closest), 2) Pediatrics full run + reductions, 3) Surgery short texts ch 2–17, 4) OSCE book,
5) send the owner the five PDFs with a short Arabic report. Checks for every PDF: `pdffonts` only CID TrueType; no text past a page foot
(render stops); no picture lost from its text; titles not at the foot.

**Owner, 12 Dec 2026 (latest, overrides «remove the chapter beginning pages»): KEEP THE CHAPTER COVERS in every print book.**
- Surgery and Medicine (tools/print/build.py `opener()` now writes only a slim band): bring back the full chapter cover page on its own
  page (picture, Part, Chapter N, title, «In this chapter» with topic pages), as in the Obstetrics print book; the old cover code is in
  the git history just before the commit that made the slim band. Pediatrics (tools/nd/build.py, `PRINT=1` writes `cov slim`): use the
  normal `cov` chapter cover in print too.
- Each cover adds about one page per chapter (Surgery +17, Medicine +10, Pediatrics +15), so the print-only text cuts must be that much larger.
- Why Surgery and Pediatrics PDFs were not delivered yet: both are far above 250 pages (Surgery 359 body pages, Pediatrics about 288) and
  can only come down by rewriting each topic as a print-only short text (Surgery about −35 % words in chapters 2–17, Pediatrics about −20 %);
  that is many hours of topic-by-topic work and the previous account's limit ran out first. Medicine: acs and malaria short texts done.

## HANDOVER 2 (12 Dec 2026, evening): print books
Read the section «HANDOVER 2» at the end of medicine-master-review/CLAUDE.md (branch ccr-6365750d-48evi6): the owner's latest instructions
Owner (latest): remove unpopular, non-examined topics (poisoning, snake/scorpion bites, also in Pediatrics) instead of shortening important topics. Owner confirmed: app AND pdf; ETAT and status epilepticus move to related chapters (details in medicine CLAUDE.md).
(Medicine: emergency chapter removed, shock / sepsis and septic shock / anaphylaxis move to Cardiology, poisoning and bites dropped;
≤ 250 pages is a target, not a reason to cut content), the state of each print book and the commands.

## Print book in the Surgery style (18 Dec 2026, owner: «Now make the Pediatrics print book the same way»)
- Command: `PRINT=1 PART=main python3 tools/nd/build.py && node tools/nd/print.js` → build/nd/Pediatric_Master_Review.pdf
  (294 pages = 12 front + 282 body; with the OSCE chapter, owner 19 Dec 2026: «bring back the osce to the pediatric book»:
  PRINT_PLAN chapter 11 «Clinical Examination & OSCE» = app chapter 14, its chapter cover kept; front.json lists 11 chapters). The 12 front pages are: cover, authors, this edition with the series shelf and QR, reviewers,
  references, 2 Contents pages and 5 Abbreviations pages. build/nd/free.json holds the free px per page.
- Look: tools/nd/print_look.css (loaded only with PRINT=1) gives the same look as the Surgery print book. It has light chapter-colour
  title tabs and bars, gridded tables and box title bars with an arrow. Box colours as in Surgery. The palette is PRINT_PAL navy
  (build.py `palette()`). The series name is «Student Master Review Series» everywhere, including the cover5.jpg series line,
  which was redrawn with tools/print/cover_text.py; the app uses the same picture.
- Abbreviations: tools/nd/abbr.py spells out each abbreviation at its first use in a chapter, as Surgery does. It skips headings,
  boxes' title bars, figures and wide table cells, and skips an abbreviation inside brackets or one whose meaning is already in the
  block. The FIX dict gives one clear meaning each and NO_EXPAND lists what is never spelled out. The list goes to
  build/nd/abbr.json, which print.js lays out in two columns after the Contents. A short last page is set tighter so the list
  never ends with a few rows.
- Front pages: content/print/front.json (Surgery's format). tools/print/frontmatter.js is the same file as in Surgery and uses
  the absolute path for the shelf picture.
- paginate.js SECGAP 190: a section title may sit lower on a page only when its section fills that page to the foot.
- Page-by-page fixes in the print-only texts content/print/short/:
  - cardio-basics: Classification moved before Key points.
  - upper-airway: the quinsy picture sits by its text.
  - solid-tumours (new): the leukocoria picture now comes before the retinoblastoma table.
  - sam: the two oedema pictures are one row inside 10.6.3, and «marasmic kwashiorkor» is a row of its table.
  - ftt: the Turner picture follows the causes table.
- xref(): «is in 3.2» is renumbered too (OSCE newborn station → 10.11).
- Gaps left: topic ends and the ends of chapters 3 and 9 only (none over 200 px in the middle of a topic).
- **Wrong pictures in print (owner, 19 Dec 2026: «some of them are not matching what the description says and some of them are
  wrong, we either remove them or put correct medical pictures»; then «we didn't agree to remove all AI pictures»):** every picture was
  looked at one by one; correct AI pictures STAY. Ten were wrong or did not match the caption; the owner sent real pictures for nine
  (content/img/<name>_real.jpg, used in print through PRINT_REAL in tools/nd/build.py: ASD, Janeway, Kayser–Fleischer, dactylitis,
  Reed–Sternberg, clubbing, bow legs, Auer rod, primary TB X-ray) and said «leave the sunken eye, no need» (PRINT_DROP). Pictures with a
  Science Photo Library or other stock mark are not used. Four real X-rays had a cartoon on top (boot, egg, snowman, church): print uses
  `content/img/<name>_print.jpg` with the cartoon half cut off (PRINT_CROP). The app still shows its old pictures (owner to decide).
- **Topics left out of print (owner, 19 Dec 2026: «296 is big for Pediatric»):** PRINT_NOTOPIC = {'immunodeficiency'} (8.7 Immunodeficiency
  & Allergy, the owner's choice from a list of four). Book 294 pages (12 front + 282 body).
