# How project-docs was tested

**Last checked 2026-12-17 · Version 0.27.0**. All 747 tests passed on macOS arm64 with Node.js 20.20.2,
browser files included. The non-print suite also passed on Node.js 18.20.8 and 22.23.1.

## 0.27.0 — English Plan template round 5 (2026-12-17)

- The new regression fills the English template and renders it. Round 4 showed the missing links
  notice. Round 5 draws the line from step 1 to step 2 with its reason and omits that notice.
- The non-print suite passed 639 of 639 tests on each Node.js version above, with zero failures
  or skips. It excluded `document-print-fill.test.js`, `print-fill.test.js` and
  `prd-picture-print.test.js`. The Arabic reference section matched 0.26.2 byte for byte.
- Claude independently passed 747 of 747 tests, including the browser files, on the final candidate
  (macOS arm64, Node.js 20.20.2), and repeated the Chrome and WebKit page checks, the 16 print
  comparisons and the six Arabic comparisons. All passed. Not tried on a physical iPhone.
- The release zip holds 194 files, with no tests, PDFs or temporary copies.

## 0.27.0 — screen review round 4 (2026-12-17)

- The English hand-drawn map, Where I am, the Part, Where and Needs fields, and the working status
  apply to English plans. The Arabic board retains 0.26.2 output.
- Cedar and independent Arabic cases for a blocked step, changed check, note and unknown fields
  matched output from `8221599` byte for byte. Invalid working status, continued status and invalid
  dates matched the old refusal messages. The Arabic command left an existing overview alone.
- The English Cedar test requires one exit per source card across every part. The earlier overlap
  tests still cover distinct sources in Cedar, a 42-step plan and 168 generated fan-ins. The excerpt
  and copy checks cover sentence punctuation, word cuts, the Now title and capitalized waiting items.
- The fresh-copy portable suite passed 638 tests with zero failures or skips on Node.js 18.20.8,
  20.20.2 and 22.23.1. The three rendered print files listed below were excluded. All seven
  generated Plan and Where I am outputs matched two repeat runs.
- Static comparison against 0.26.2 matched the Arabic file and the English print CSS, headers and
  records after normalizing record IDs and the Arabic-only CSS rule.
- Claude independently passed 746 of 746 tests, including the browser files, on macOS arm64 with
  Node.js 20.20.2. Chrome and WebKit displayed a 42-step plan without JavaScript at seven widths
  from 390 to 1920 px. Keyboard navigation, the live line and refresh passed in both browsers.
  All 16 rendered print comparisons matched 0.26.2 in text and page count. Six Arabic pages
  matched 0.26.2 byte for byte.

The rounds below record earlier candidates that included experimental Arabic screens before the scope changed.

## 0.27.0 — screen review round 3 (2026-12-17)

- The fresh-copy suite passed 639 tests on each of Node.js 18.20.8, 20.20.2 and 22.23.1
  with zero failures and zero skips. The same three print test files listed below were excluded.
- The stroke-overlap check covers both Cedar plans, a 42-step plan and 168 generated fan-ins.
  The Round 2 router failed for both Cedar plans and the generated cases.
- Screen tests cover straight lines with long reasons, edge-specific highlight and live classes,
  Arabic numbers and Latin-first titles, overview state copy and date markup, and full-record links
  for shortened checks.
- All four plans retained byte-identical print markup, base CSS and the rule that hides the screen
  view when printing. Current browser navigation, geometry and rendered print await independent review.

## 0.27.0 — screen review round 2 (2026-12-17)

- 631 tests passed on each of Node.js 18.20.8, 20.20.2 and 22.23.1 in a fresh source copy.
  There were zero failures and zero skips among the selected suites. The three browser-dependent
  print files listed below were excluded.
- Added data checks for the bilingual Cedar map, routing and reason spacing, and checks for
  bilingual screen content, full-page records, sheet ranges and the written dependency rules.
  The eight generated example pages matched two repeat generations.
- Round 2 print markup and base CSS matched Round 1 for all four plans after adjusting the
  generated record IDs and removing Round 1 screen-only context. Rendered print, screen geometry,
  and browser navigation were left for independent Chrome and WebKit review.

## 0.27.0 — project progress and plan map (2026-12-17)

- 626 tests passed on each Node version with zero failures and zero skips. This run excluded
  `document-print-fill.test.js`, `print-fill.test.js` and `prd-picture-print.test.js`.
  The unrestricted suite was attempted. Chrome exited at launch and native WebKit reported
  sandbox permission errors, so the browser-dependent run was stopped.
- The focused Plan and Developer Map suite passed 74 tests on each of the three Node versions.
  It checks both languages, legacy inputs, invalid fields and dates, link reduction, a 42-step
  plan, simulated live timing, paired writes, overwrite refusal, and escaped markup.
- Each example generated the same bytes on repeat. All four Developer Maps matched 0.26.2
  and freshly generated output. The prior print stylesheet, header and records match for all
  four Plans after excluding the new screen-only content. Font ranges also passed.
- The Pandoc comparison at seed 1 reported zero differences across 5,000 generated texts,
  including 1,383 readable plans.
- Pending independent browser checks include the approved look at desktop and phone width,
  label navigation with scripts off, keyboard focus, live motion and scroll restoration,
  and a rendered comparison of text and page counts in both print engines at 10 and 15 mm.

## 0.26.1 — temporary print copies (2026-12-12)

Chrome was printing a Cedar Plan at 10 mm margins when the checker received SIGTERM, SIGINT and
SIGHUP in separate runs. It exited with status 143, 130 and 129 respectively and removed its
temporary HTML each time. A file made by hand beside the source kept its bytes after a normal
print and an interrupted print. The 0.26.0 SIGTERM control left one copy.

Git ignored a planted copy inside the Arabic example. The package test found it by path and passed
after it was removed. A Unix zip test excluded copies at the skill root and in a nested example.

All 15 regenerated Cedar pages and 16 PRD fixture variants matched their 0.26.0 SHA-256 hashes.
Six paired Chrome checks matched the previous exit codes and page-fill verdicts, including a
relative image and a failing Plan gap. The full suites ran under `caffeinate -dimsu` with Chrome,
Poppler and native WebKit.

The PowerShell zip command, physical printing, the Safari print dialog and other operating systems
were not exercised. The 0.26.0 suite ran 720 tests with zero failures and zero skips on the same
three Node versions.

## 0.26.0 — dropped PRD requirements (2026-12-11)

English and Arabic fixtures check that a dropped requirement keeps its original number, wording
and dated change. They also check the current cards, picture links and check total, including a
source with a former Check line still attached. Inline code keeps its literal tildes. The four new
bilingual regression cases fail on 0.25.1 at the missing strike-through and pass on 0.26.0.

Chrome printed the PRD, Drawing Sheets, Developer Map and Plan in both languages, using each
page's existing source fields. Native macOS WebKit printed both PRDs. Raster comparisons locate
the line through the words on paper, and the Arabic examples keep the requirement number at the
right of the sentence. The 23 regenerated example pages match 0.25.1 byte for byte. A separate
marked development PRD kept the Round 1 HTML hash and printed on seven sheets in both engines.

## 0.26.0 — development PRD cards and print continuations (2026-12-11)

The planner checks all five development marks, the English fallback in Arabic, plain treatment
for TBD and unchecked lines, and the reading order of imported history. Seven
updated or new assertions fail on 0.25.1 because marked requirements were missing their cards.
The two unmarked PRD HTML hashes match 0.25.1, as do all other tracked HTML hashes after example
regeneration. A separate headless Chrome print of the same unmarked PRD produced byte-identical PDFs.

The English and Arabic development fixtures each have 13 requirements, six tags, long workflows
and eleven risk items. Both fixtures print on seven portrait A4 sheets in Chrome and native macOS
WebKit at their built-in margins. Every nonfinal sheet uses at least three quarters of its printable
height. The print checks cover all requirements and checks, whole date rows, the outcome and approval,
right-to-left Arabic positioning, and the page number and document name on each sheet. The four new
browser cases fail the page-fill check on 0.25.1. The English fixture also passes at 10 mm and 15 mm
in both engines.

Physical printing, the Safari print dialog and platforms outside macOS were not run.

## 0.25.1 — IT titles, final sheet and table wrapping (2026-12-11)

All 702 tests passed on each of Node.js 18.20.8, 20.20.2 and 22.23.1 on macOS arm64,
with zero failures and zero skips.

The Cedar regeneration tests pin the four approved titles. The 101-question forms also
check the two printed title lines in both languages. The 46-request print test checks that
the final row appears before Approval on the same sheet, and the new bilingual tracking tests
check whole words and a long hostname's wrap at a dot in Chrome and native macOS WebKit.
All 16 focused checks failed as expected when run against the 0.25.0 generator and examples.

The separate print matrix covered 30 PDFs and 228 portrait A4 sheets from filled documents
and full forms at their built-in margins and at 10 mm and 15 mm in both engines. On all
18 filled prints, the last sheet had real content above Approval. The largest nonfinal
filled-page gap was 19.13%. The full forms kept all 101 questions. The checks covered
whole rows, localized folios, body clearance above the folio and the teal wash at the paper
edge. All eight built-in-margin Cedar prints had two pages and passed their folio and page-fill
checks. The 300 dpi raster begins with tint in Chrome and with the existing one-point edge clip
in native WebKit. The oversized-answer fallback retained all 99 markers in both engines.
The screen check sampled the grey surround on all four Cedar pages at 390 and 1400 px in Chrome.
SHA-256 comparisons showed that the other 31 tracked HTML files are byte-identical. The bundled
font range check passed.

Physical printing, the Safari print dialog and platforms outside macOS were not run.

## 0.25.0 — the teal IT document and form (2026-12-11)

The document tests check the new fixed lines under **At a glance** and **نظرة سريعة**,
the Draft form instructions, and the 101 Arabic questions in the same 17 groups as English.
The generator tests check both languages, the old source without a summary, the four-point
limit, and answered and unanswered questions. The form takes only selected questions,
removes the reference's inline guidance and Markdown marks, and prints confirmed answers.
Tests also check the status badges, original tracking cells and no-requests text, the offline
policy, bundled font licences, and refusals that preserve existing files.

The A4 checks print the Cedar document and form in both languages at 10 mm and 15 mm in
Chrome and native macOS WebKit. The Cedar examples also passed at the default margins
(14 mm at top, 16 mm at bottom, 17 mm at the sides). Both filled examples print on two
sheets in each engine and margin setting, with the mast on the first sheet and the
small WorkSpace Labs credit after the approval block on the final sheet. The 46-request
tracker retains all records in order. The two 64-question forms keep each prefilled
answer with its question and hold the tracking grid, notes and signatures together.

The form check measures ink from the writing rows and lines independently of the folio.
A form with its last-page expansion disabled left 120 mm unused and failed the check.
The 101-question drafts in both languages also passed at the default margins. They print
on seven sheets with the last sheet filled with tracking rows and notes. All 31 protected
HTML files matched their SHA-256 baseline. The font coverage check passed.

Still to verify in use are a live IT exchange, physical printing, the Safari print dialog
and printing on other operating systems.

## 0.24.0 — the IT document (2026-12-10)

The document tests pin the 16 question headings, the optional group and the tracking table in both
languages. They also check the menu order and both Cedar Clinic examples. The examples keep a subset
of groups, one open decision, and a request in each status with the appropriate dates.

The generator tests run the CLI on both examples, check the source wording and headings, the stamp,
table cells, unresolved decision, notes, page direction, offline policy and use of the Handover
layout. They compare the two new pages with fresh output. The CLI refuses an unsupported document
name, a renamed tracking column or an unknown status. The bilingual tracking tests check the
source line in each error, the permitted labels or status words and that no output is written.
They also check that a header-only table with its localized no-requests text still generates.
The existing PRD and Handover generation tests still compare every included page byte for byte.

Chrome and native macOS WebKit printed the English and Arabic examples at 10 mm and 15 mm A4 margins.
The same check printed a 46-request tracker at both margins in both engines. It applied the 25%
gap limit where due, checked headings and rows at sheet breaks, and found each of the 46 requests
once and in order. The checker verified that WorkSpace Labs appears once, at the foot of the
last sheet. The 31 baseline HTML files matched their saved SHA-256 values, and all 19 existing
example pages matched fresh generation.
The font check and a 5,000-text comparison against Pandoc passed.

Not run for this version. A live agent interview, physical printing, the Safari print dialog,
and host platform tests outside macOS.

## 0.23.0 — the PRD asks what else the client could use (2026-12-08)

One new test reads `references/prd.md`. It first sets aside the fenced document templates, then
looks only at the instructions. A fenced block ends only at a bare backtick fence at least as long
as the one that opened it, so a four-backtick template that holds a three-backtick example is set
aside whole, the same way the examples' template reader takes it. It compares the whole of question 2, found inside Round 1 of
"The questions", with its expected English text, and the whole Arabic paragraph that asks the
question, found in the "In Arabic" instructions, with its expected Arabic text. Each passage holds
the client condition, the question, its reason ("why it does not fit"), where the answer goes and
the rule against naming a product the person did not name. Runs of spaces and line breaks inside a
passage are treated as one space, so re-wrapping a passage does not fail the test; a changed,
added or removed word does. The test also checks that each language asks the question once in the
whole file, that the opening rule separates a tool to build with (TRD) from a tool tried instead
(**Why**), and that the instruction sections of the file are the same seven as before.

Eleven altered copies each made the test fail: the question moved to question 4 with the client
phrase left behind, English asking every project, a second sentence elsewhere asking every project,
Arabic asking every project, the English reason removed, the Arabic "under Why" removed, a new
instruction section for the answer, the opening rule put back to its 0.22.0 wording, English
questions 2 and 3 moved under `## Why` inside the English template, the Arabic paragraph moved
under the Arabic "Why" heading inside the Arabic template, and the Arabic paragraph moved into a
three-backtick example inside a four-backtick Arabic template. Three harmless copies passed, as
they should: a line break inside the Arabic question, question 2 wrapped at a different word, and
a four-backtick Arabic template holding an ordinary three-backtick example with the paragraph left
in its place. The placement test recognizes backtick fences that start in the first column. Both
PRD templates use that form.

The new test does not check the headings inside the two document templates. Those are held by
tests that existed before this version. Adding `## Alternatives` to the English template passed the
new test and failed four others: the three "follows references/prd.md (en)" tests for Cedar Clinic,
Study Timer and Notes Digest, and "an approved 0.2.2 document is found incomplete, and the skill
says how to continue it". Adding a heading to the Arabic template failed
"cedar-clinic-ar/docs/prd.md follows references/prd.md (ar)".

The test pins wording and place, not meaning: a sentence elsewhere that widens the question
without repeating its words is not caught, and no test can show that an agent asks the question
in a conversation.

Not rerun: no page was printed again by hand, because no print source or example changed; the
suite's own print checks ran as part of `node --test`. Windows and Linux were not run.

## 0.22.0 — the client PRD in the planner look (2026-12-06)

The planner cases cover both languages, the old 0.2.2 PRD, a Draft, exact date rows and their
plain-text fallback, visible source headings and values, and word-for-word bold success measures.
They exercise shared user/service links and physical-line refusals before replacement. Chrome
measures the rendered boxes and glyphs at the smallest and largest supported picture sizes,
including a four-digit requirement number.

Chrome and native macOS WebKit each printed 44 A4 sheets across ten files at 10 and 15 mm:
both Cedar examples (four sheets each), Notes Digest, Study Timer and the 72-record long fixture.
The largest non-final blank interval was 22.56% in Chrome and 23.11% in WebKit. The printed
row, card, heading and credit checks passed. The Arabic footer test compares the visible folio
with a separately typeset numbered font specimen. A separate raster check tests the yellow marker
and rejects a dark band across it. PDF extraction can reorder or misidentify
joined Playpen glyphs. The test checks the ink in each half of each footer.

The fallback probe made the first-choice month family unavailable in a temporary copy. The PDF
font inventory and rendered header identified Dancing Script and Rakkas. Both Cedar Handover files
regenerated to their 0.21.0 SHA-256 values. Repeating the Cedar reader and Developer Map generators
also reproduced their original files.

## 0.21.0 — printable PRD and Handover (2026-12-04)

- Thirteen generator tests cover fresh and repeat generation, exact section headings and words in all six
  examples, English and Arabic direction, the original stamp, changes and unresolved items, offline
  fonts, escaped source content, and protection of files made outside the generator. Arabic ISO
  date tokens keep their written order. The new cases exercise side-by-side workflow and requirement
  tables in both languages, history below a check, and Handover fields among ordinary list entries.
- Eighteen rendered tests cover all six example documents and a long PRD at 10 and 15 mm on A4 in
  Chrome and macOS WebKit. The long fixture keeps all 72 marked table records and its final marker.
  Four controls exercise a sparse first page, a stranded heading, split rows, and credits that are
  early, duplicated or too high on the sheet.
- Both engines test the actual credit on the final sheet, including its position within the bottom
  10 mm of the printable area. The rendered cases also check the localized document name and page
  number on each sheet. The checker excludes the footer when measuring body fill. Across 28 PDFs
  and 80 portrait A4 sheets, the largest eligible blank interval was 14.38% in Chrome and 14.34%
  in native WebKit. Every checked heading shared a sheet with its first content, every table row
  stayed on one sheet, and all 28 credits met the position requirement. The incoming English Handover
  failed the stricter WebKit test at 10 mm because the credit appeared above the foot.
- The English and Arabic Cedar PRD and Handover PDFs are compared with the approved typography,
  tables, columns and page furniture. The reference PRD supplies the PRD comparison. Its final
  Plan page supplies shared style evidence for the Handover, which has no section in the reference.
- Safari’s Save as PDF dialog also produced the Arabic Cedar Handover on two portrait A4 sheets
  at 100% with the authored margins. The page checker passed the saved PDF. The only credit sat
  6.39 pt above the final printable edge. Firefox, other operating systems and physical printing
  were outside this run.
- The 14 pre-existing HTML files matched the baseline SHA-256 fingerprints. Chrome screenshot
  comparisons for all 14 at 390 and 1280 px showed zero pixel differences. The four default Cedar
  PDFs from Chrome also matched pixel for pixel when printed from screen widths of 390 or 1280 px.

## 0.20.1 — printed pages without gaps (2026-12-04)

- The 0.20.0 baseline had 517 tests. This candidate adds one Plan print-rule test and 51 cases in
  `tests/print-fill.test.js`. With only `pdfinfo` hidden, the stylesheet check passes and the other
  50 cases skip with the missing command named. The command-line checker exits 2 and names it as well.
- Chrome 158.0.8127.107 and system WebKit on macOS 27.2.1 printed 52 Plans at 10 and 15 mm on A4.
  These include Cedar English and Arabic, Notes Digest, Study Timer, short and long decision histories,
  extra notes, oversized checks and an entry recorded as written without a separate reason. All 284
  sheets were portrait A4. The largest gap on an interior stock page was 19.05%, and the largest in
  the whole Plan matrix was 20.08%. The first and last Plan pages are exempt from the gap limit.
- Colour-only prints independently assigned the step headings, the first check text, part titles and
  entries to sheets. Word positions matched the originals. No heading lost its first content and no
  ordinary entry split. In each oversized check all 150 numbered sentences and the final marker appeared
  once. Each of the 40 long-history entries kept its start and end markers on the same page.
- Controls included a Letter sheet between A4 sheets, a middle page with 81% blank space above its first
  text, a wrapped title with and without following content, and English and Arabic split entries. The old
  Arabic extra-note print fails on pages 2 and 5. The complete as-written entry passes in both engines
  at both margins. A different source supplied with a saved PDF requests visual review.
- Both blank forms were printed at 10 and 15 mm and with their supplied 16 mm top, 15 mm side and 17 mm
  bottom margins. At those three settings Chrome produced 6/7/7 pages in English and 6/6/6 in Arabic.
  WebKit produced 8/9/9 in English and 8/8/8 in Arabic. Every count was the same as or lower than 0.20.0.
  The Chrome print layout retained all 113 answer areas and 12 signature cells at their baseline dimensions.
  The 50 native form pages matched 0.20.0 pixel for pixel at 96 dpi. On English WebKit page 7 at 10 mm the
  checker requests inspection. The ruled writing space ends 23.51% above the printable foot.
- In Chrome, all 24 screen comparisons against 0.20.0 had zero differing pixels. They cover English and
  Arabic at 1280 and 390 px, the closed board, Steps 1 and 6 open, and blank and edited meeting forms.
  All four example Plans and the sample form matched fresh generation. Only the four Plan fingerprints
  changed in round 4. The example readers and Developer Maps matched 0.20.0.
- The Safari application print dialog, Firefox, Linux and Windows were not run.

## 0.20.0 — Developer Map (2026-12-01)

- The starting checkout passed 495 tests on each Node version above. This version adds 22 tests.
  The first 19 cover step selection and exact wait ranges, missing pieces, source refresh, checked
  and unapproved stamps, the current system and data models, escaping, Arabic, fonts, deterministic
  output and the example files. Twenty-eight deliberate changes in a temporary copy made those first
  19 tests fail. Restoring the copy returned them to passing.
- Fix 1 added three tests. Restoring the old figure and style files made both print-arrow tests fail.
  Removing the synchronous print callback, measuring the screen chart for print, or allowing arrows
  across sheets each made the print-geometry test fail. Restoring the old page-number labels made the
  next-step link test fail. All three passed again after restoring the corrections.
- The four example maps opened as standalone offline files in Chromium 159.0.8154.6 and WebKit 26.0
  at 1440 × 900 and 390 × 844. The browser checks recorded zero external requests or horizontal
  overflows. Both Cedar maps printed on three A4 portrait pages in Chromium. Notes Digest and
  Study Timer each printed on two. Inspected all ten pages, including the English Cedar comparison
  with the approved reference, and the Arabic direction, numbers and code names.
- In Fix 1, headless Google Chrome for Testing 159.0.8154.6 printed both Cedar maps at 390 × 844,
  the default window size with no size argument, 800 × 600 and 1440 × 900. Each language produced
  three pixel-identical A4 pages across all four sizes. Each print had six system arrows and four
  data arrows that reached their boxes and cleared the text. With JavaScript disabled in the same
  browser at 390 × 844, both maps printed without graphical arrows and kept all four target links
  as text. The next-step link reached page 3 in both Cedar maps and page 2 in Notes Digest and Study Timer.
- A drawing taller than the printable area of one A4 page prints without graphical arrows. In either
  layout, a Data drawing at least 650 CSS pixels tall keeps its target links as text and omits
  graphical arrows.
- A long synthetic project printed on 12 sheets. Its final introduction, long check, rule, column,
  access and retention values remained visible in the output.
- All four Drawing Sheets, all four Plan boards and the existing meeting form matched their 0.19.5
  bytes after regeneration. The four Plan boards opened a card at both widths in offline Chromium
  and printed to A4 with all steps. Pandoc 3.12.1 reported zero differences across 5,000 generated
  Markdown texts with seed 1. The bundled font check passed.
- `Manrope-Variable.ttf` is the official Manrope variable TTF, used at weights 500, 700 and 800.
  Its bytes and accompanying licence came from the Google Fonts repository.
  [Font](https://github.com/google/fonts/blob/b31870aff700ab7a1d74fa0c6887d95beb9e0037/ofl/manrope/Manrope%5Bwght%5D.ttf),
  [licence](https://github.com/google/fonts/blob/b31870aff700ab7a1d74fa0c6887d95beb9e0037/ofl/manrope/OFL.txt).
- `IBMPlexMono-Regular.ttf` and `IBMPlexMono-Bold.ttf` are the official static TTFs at weights 400
  and 700. Both use the accompanying SIL Open Font License from Google Fonts.
  [Regular](https://github.com/google/fonts/blob/431022a4eeb0e1009ba0126f41353d8ca2375a2a/ofl/ibmplexmono/IBMPlexMono-Regular.ttf),
  [bold](https://github.com/google/fonts/blob/431022a4eeb0e1009ba0126f41353d8ca2375a2a/ofl/ibmplexmono/IBMPlexMono-Bold.ttf),
  [licence](https://github.com/google/fonts/blob/431022a4eeb0e1009ba0126f41353d8ca2375a2a/ofl/ibmplexmono/OFL.txt).
  The two new licence files use LF line endings and retain the upstream wording. Arabic uses
  the existing bundled Noto Naskh Arabic.
- WebKit printing, physical devices and hardware printing were outside these checks. The Design
  preview was covered by the test suite. Its manual check, packaging and release were outside this build.

## 0.19.5 — Current choices on the reader page (2026-12-01)

- In Fix 1, the Locks checks required an explicit example and the timing of the return to Draft.
  Bilingual reader checks covered exact AI labels and the 0.19.4 display of other forms, marked
  reopenings, decision boundaries, and pending service counts and diagrams in generated screen and
  TRD print HTML. Each deliberate reversal failed in a temporary copy. All four reader and four
  Plan files regenerated byte for byte against the reviewed build. The font check passed again.
- The browser, visual A4 and Pandoc checks recorded below were made before Fix 1. They were not rerun
  for this correction.
- The 0.19.4 starting suite passed 427/427 on Node.js 22.14.0. A change note between colour rows
  reduced eight swatches to five and left the white Button description card without its drawn button.
  A split Visits table displayed the next row as text. Keeping the old main value left both the
  colour and the staff sign-in drawing stale. The released TRD and Security counts stayed at three
  after settlement. The reopened service was missing from the TRD drawing. Notes Digest listed
  its settled cost and displayed four AI labels with their Markdown marks on screen.
- The new rule checks caught 35 deliberate changes to the instructions. Six stale list lines, one
  per language in Design, Data and Security, passed the old example check and failed the extended one.
  All current examples passed. Six protection tests for correctly written fields passed on both
  versions. Seven deliberate field or table mistakes each failed the English and Arabic checks.
- Ten bilingual decision-state and safety tests failed on 0.19.4 and passed here. They exercised direct,
  wrapped, unrelated and archived notes, both counts and lists, diagrams, prices, provider terms and
  Data links. Thirteen deliberate code changes triggered failures. The history check compared complete
  pages with English and Arabic note replacements, including the expected differences for the settled cost.
- Both new AI-label tests failed on the release and passed here. They checked all five fixed labels
  per language, literal marks and HTML characters in values, an unknown label and the printed model value.
  Five deliberate changes to the formatter triggered failures. The existing model-cell check still
  requires the choice and reason in their own cells. In Chromium, short English and Arabic documents
  showed all five labels in bold at both widths and retained the literal printed model answer.
- All four example readers matched fresh generation byte for byte. Only the Notes Digest file differed
  from 0.19.4. In Chromium 159.0.8154.6, offline with page scripts disabled, Notes Digest and temporary
  English and Arabic clinic copies opened at 1440 × 900 and 390 × 844. Across 36 sheet views the
  checks found no page overflow. The clinic copies retained eight swatches, the blue button, all six
  Visits rows, the current sign-in and the history. In both languages the TRD and Security counts
  changed from two to three when the text-message decision reopened.
- Inspected 18 A4 landscape reader pages. Notes Digest printed zero open TRD items. The two clinic
  TRDs printed the pending service only after reopening. The print overview selects excerpts. English
  Design printed the changed colour, while Arabic Design referred to its source colour table as it
  did in 0.19.4. The full data-row example, sign-in history and four supplemental AI fields were
  available on screen. The paper checks covered the retained fields and omission notices.
- The font check passed. All four Plan pages regenerated identically in temporary folders. In the same
  offline browser, each board opened a step card at both widths. The A4 portrait PDFs contained
  11, 11, 2 and 2 pages for Cedar Clinic, Arabic Cedar Clinic, Notes Digest and Study Timer respectively.
  All 26 were inspected. Pandoc 3.12.1 compared 5,000 generated texts with seed 1 and reported zero differences.
- Physical devices, hardware printing, other browsers, changed PRD actor names and colour contrast
  after an approved change were not checked. The preview was not manually rerun. Packaging, installation
  and publication were outside this build.
- **Release.** After the owner accepted it, ADR 0018 became Accepted and ADRs 0004 and 0017 record which
  parts it replaces. `node --test` passed 495/495 again on Node.js 18.20.8, 20.20.0, 20.20.2 and 22.23.1,
  and the font check passed.
- **Upload zip.** 110 files under one `project-docs/` root, the same as the skill folder, with no tests,
  PDFs or `.DS_Store` files.

## 0.19.4 — Changed choices on approved TRD lines (2026-12-01)

- On 2026-12-01, the written-rule test caught 15 deliberate mistakes in separate runs on
  Node.js 20.20.2. They covered who controls locked lines, keeping earlier history, returning a changed
  document to Draft, the Plan progress exception and keeping a settled TBD with its change underneath.
  The test passed before the first reversal and after restoring the files. The full suite passed on
  all three versions above, and the bundled font check passed. The browser check below was on 2026-11-30.
- The starting suite passed 425/425 on Node.js 20.20.2. In a temporary copy of the original files, the
  new main-line check reported Notes Digest lines 25 and 41. The written-rule check and the strengthened
  AI safety-limit check also failed there. All three passed with the corrected files.
- The four example TRDs were checked against their latest replacement values. English and Arabic cases
  covered stale main lines, multiple changes, equivalent Unicode spellings, additions, settled TBDs
  and collapsed history. The safety-limit check also verified that archiving the change leaves a
  nonempty Decides alone answer without the archived limit.
- The full `node --test` runs included the LF and CRLF fixtures. The written-rule test checked the
  root README in the repository. `node tools/font-ranges.js --check` passed.
- Regenerated only the Notes Digest reader. In desktop Chromium, offline with page scripts disabled,
  the visible Decides alone and Speed values and their dated notes matched the source. The wider
  browser and print checks, the preview and the Pandoc comparison were not rerun.
- **Upload zip.** 110 files under one `project-docs/` root, the same as the skill folder, with no tests,
  PDFs or `.DS_Store` files.

## 0.19.3 — New README picture

- Only `README.md`, `CHANGELOG.md`, this file and the picture changed; `skills/project-docs/` is the same as
  0.19.2. `node --test` passed 425/425.

## 0.19.2 — unused client-sheet code removed

The four example readers changed only by the removed unused styles. With page scripts off and no network,
WebKit opened every developer sheet at 1440 × 900 and 390 × 844 (26 checks, no problem).

## 0.19.1 — the agent rules in an example

A new test rebuilds the Study Timer agent block from the reference template and the example's stamps and
compares it with `examples/study-timer/AGENTS.md` character for character, and checks that `CLAUDE.md` holds
only `@AGENTS.md`. Another draws the Agent rules sheet from that block: five flow steps, three unset command
cards and each source document's stamp, and no sheet for a project without the block. Chromium printed the
sheet on one A4 landscape page.

## 0.19.0 — Drawing Sheets and expanded agent rules

**Final version (2026-11-29).** The reader now shows only the developer's documents: TRD, Design, Data and
Security. The client's documents keep their own look. The TRD and Security diagrams use English labels on
both pages; Arabic sheets keep their text in Arabic. 430 tests passed on Node.js 18.20.8, 20.20.2 and
22.23.1. With page scripts off and no network, WebKit opened all 12 developer sheets of the four examples
at 1440 × 900 and 390 × 844: every sheet showed, no page overflowed sideways and every diagram drew
(24 checks). Chromium printed one A4 landscape page per document: 4 English and 4 Arabic Cedar Clinic,
2 Notes Digest, 2 Study Timer. Not run: a physical phone, a physical printer, and Safari printing.
The rounds below describe how the reader reached this version.

Round 8 passed 493 tests. Round 9 passed 411 after it removed the change-history resolver and its
chain, reason and delimiter cases. Two source checks cover the replacement behavior.
Run both with `node --test tests/reader-source.test.js`.

- **History.** Change each note in turn and compare the complete generated HTML. Only the literal
  history text may change. The English and Arabic variants cover 44 notes across the examples and
  fixtures, giving 88 comparisons. In Notes Digest the plain cost field says `TBD`; the reader lists
  that decision even though the note below it names a price.
- **Literal cells.** Compare the table reader’s headers and cells with the displayed characters,
  including spaces, Markdown marks, escaped pipes and code. The four examples, archived fixtures
  and seven short printable tables provide 343 source cells. The paper checks compare retained rows
  and require a short table to print for each document type.

All four example readers matched fresh generation byte for byte. With the network and page scripts
disabled, Chromium and WebKit opened all 22 sheets at 1440 × 900 and 390 × 844. Both browsers painted
the two internal spaces in a sample cell. Chromium produced one A4 landscape page per document
(7 English Cedar Clinic, 7 Arabic Cedar Clinic, 4 Notes Digest, 4 Study Timer). Every page contained
its HTML sheet address and Markdown source path. A short history note printed beside its item.
An oversized note printed an omission count and left the other rows in place.

Round 10 added seven regression tests. The Study Timer Plan prints three titles and statuses,
leaving six entries in the source. A one-step Plan with all its fields and both history notes on
paper has zero omitted Steps entries. Bilingual checks cover dated and blocked statuses, and
statuses already shown beside their history. With a named email provider and an open question
about its terms, the TRD draws one provider and Security counts one. The terms question keeps its
decision condition. A separate undecided SMS provider still gets a pending box.

Round 11 added six English and Arabic tests for terms questions carried from the TRD into
Security. When the question names its source, Security counts one provider with or without a
decision condition. Both the reference and any written condition stay visible. Adding an
undecided SMS supplier with its own reference raises the count to two. The TRD draws a pending
box for that supplier and lists both decisions.

Round 12 added eight English and Arabic tests for the complete wording under “Still to decide.”
On screen and on paper, a reference after a bold question stays with the decision, with or
without a written condition. The checks also cover a reference after the condition, literal
asterisks in inline code, and a TRD that includes both a named provider and a pending supplier.

The agent-rules tests check the original five instructions, approved sources, the three command
slots, the conditional look section and placement permissions. The earlier terminal-project
exercise is described in [the behavior exercises](tests/behavioral-cases.md#agent-rules-for-a-terminal-tool).
Physical phones and printers were outside this round’s checks.

## 0.18.0 — Audit record and client companies kept apart

- **Automated checks.** `node --test` passed 309/309. The new test fails on the 0.17.1 wording of
  `references/security.md` and passes on 0.18.0.

## 0.17.1 — Keys stay out of logs

- **Automated checks.** `node --test` passed 308/308. The new test fails on the 0.17.0 wording of
  `references/security.md` and passes on 0.17.1.

## 0.17.0 — Develop a built project

- **Automated checks.** `node --test` at `266bf9666d53b295fcbde76a76429480aae0ce6c` passed 283/283.
  Round 1 added 6 tests; all 6 failed on a copy of that baseline and passed on the branch (289/289).
  Round 2, the health check, added 18 more (307/307, zero failures or skips). The reviewer broke the
  new guide text five ways on a scratch copy (the audit's "Never install it" removed in English and in
  Arabic, "The check only reports" replaced, dates-after-sorting replaced, two homes for a finding
  removed); the new tests caught each one.
- **What stayed the same.** `SKILL.md` is 173 lines. No heading was added to any document template.
  The scripts, the meeting form, the assets and the examples are unchanged from 0.16.2.
- **Plan page.** `node skills/project-docs/scripts/plan-page.js` made the page from a small development
  plan whose first step changes nothing (3 steps, 0 checked), in a scratch folder. The builder also made
  the English and Arabic pages from copies of the Cedar Clinic plan with a development first step.
- **Agent exercise.** The builder ran the Word Tally case in `tests/behavioral-cases.md` with a fresh
  agent on a copy, without `workflow-project` and without a health audit skill: the agent confirmed
  today first, said no health audit was run, gave one confirmed finding with its file and line, asked
  the simulated owner to sort it, and left the tool's code unchanged. The reviewer did not repeat it.
- **Release.** `node --test` passed 307/307 and `node tools/font-ranges.js --check` matched every TTF.
  `dist/project-docs.zip` holds 81 files under one `project-docs/` root, with no tests, PDFs or
  `.DS_Store` files.
- **Not rerun.** The Design preview and the meeting page were not opened again; nothing under
  `assets/preview/` or `scripts/` changed. The Pandoc comparison was not rerun for the same reason.
  The skill's own drawn workflow and the README picture do not show the development road yet.

## 0.16.2 — ADR 0015 accepted

- Only the ADR, its index, `README.md`, `CHANGELOG.md` and this file changed. `node --test` passed 283/283.

## 0.16.1 — New README picture

- Only `README.md`, `CHANGELOG.md`, this file and the picture changed; `skills/project-docs/` is the same as
  0.16.0. `node --test` passed 283/283.

## 0.16.0 — Start, builder check and ready to build

- **Automated checks.** `node --test` at `3c5145570432ce93c8ceec70aa81e2c3f9ab6757` passed 264/264.
  With the 12 new tests copied in, the selected tests all failed on that baseline. On the branch,
  `node --test` passed 276/276 with zero failures, cancellations or skips.
- **Meeting page.** `node skills/project-docs/scripts/meeting-page.js` generated meeting 5 from
  updated Cedar Markdown and from copies of the Cedar Markdown at 0.14.0 and 0.15.0. The old sources
  stayed byte-identical. The generated current form matched the checked-in HTML. Tests also cover
  populated legacy forms and new forms in both languages.
- **A4 print.** Opened and printed the filled Cedar page in Chrome 158.0.8127.38. Its one-page print
  includes the prefilled idea and all four timeline rows. Printed the English and Arabic blank
  templates at A4 as well, eight pages each. The timeline and the date, sample and access prompts fit.
  Read the Arabic template and Cedar planning examples against their fixed labels.
- **Fresh agent exercises.** Two separate Codex agents used scratch copies. For Orchard Room Booking,
  the Markdown and HTML contained the supplied idea verbatim. Comparing Markdown to the template
  found only the supplied name and idea added. The agent recommended stages 1 and 2, opening questions
  and reading the idea back. It asked no further intake question. For the Approved Study Timer
  fixture, the agent identified the pause and resume key and named Mira as the decision-maker.
  It offered to record her choice in the TRD. `diff -qr` confirmed the project stayed byte-identical.
- **Package and diff.** `SKILL.md` has 173 lines and its YAML frontmatter parses. The packaged skill
  audit reported zero findings. `git diff --check` passed. The diff stat included the new ADR using a
  temporary index.
- **Review 1.** `node --test` passed 276/276 with zero skips. Scratch copies confirmed that the wording test rejects either old label outside `LEGACY`. The current and 0.15.0 Cedar forms both generated meeting 5 and left each Markdown source byte-identical to its input. `git diff --check` passed.
- **Round 3, Teal meeting page.** All seven new tests failed on the prior generator and passed after the update. `node --test` passed 283/283 with zero failures or skips, including the offline CSP check. Chrome 158 printed Cedar, both blank forms and bilingual follow-ups at A4 with numbered, mirrored footers where applicable. The follow-ups marked stages 1 and 4. At 390 px, both languages passed typing, Save, reload and Clear in all four modes, with a visible 3 px focus ring and no horizontal overflow. Measured text contrast ranged from 4.83:1 to 17.46:1.
- **Release.** `node --test` passed 283/283 and `node tools/font-ranges.js --check` matched every TTF. `dist/project-docs.zip` holds 80 files under one `project-docs/` root, with no tests, PDFs or `.DS_Store`. `plan-page.js` and `markdown-blocks.js` are unchanged in this version, so the Pandoc comparison was not rerun. ADR 0015 stays Proposed until the owner accepts it.
- **NOT RUN.** A real client meeting with the new form, and A4 printing in other browsers.

## 0.15.0 — After the handover

- **Automated checks.** The clean baseline at `182e15828b98dbb5d704a229e5531540990770bf` passed
  257/257. On a copy of that commit with the final maintenance tests added, all seven new tests
  failed as expected. On the branch, the seven new tests passed and `node --test` passed 264/264
  with zero failures, cancellations or skips.
- **Published skill.** `wc -l` counted 173 lines in `SKILL.md`. The packaged skill audit reported
  zero findings. Ruby parsed the YAML frontmatter. Read both templates and Cedar examples for
  Arabic wording, fixed headings and the unchanged spelling of `PRD`, `M` identifiers and file names.
- **Agent exercise.** Fresh Codex subagents in separate local copies handled the same waitlist
  request on 2026-11-23. The first run put the exact PRD quote in the record. The second quoted it
  in the reply and called for revised scope approval. After clarifying both reply requirements in
  the reference, the final run led with the November 11 full visit being 12 days overdue, called
  the request a change, quoted PRD M1 and said a newly approved version was needed before building.
  A before-and-after comparison of 14 fixture files found one change. The maintenance record gained
  the dated request in the client's words, classified by Codex against M1 and marked open.
- **Diff checks.** `git diff --check` passed. The diff stat included the new files through a
  temporary Git index.
- **Release checks.** On Node.js 20.20.2, `node --test` passed 264/264 with zero skips and
  `node tools/font-ranges.js --check` passed. The preview and the plan page scripts did not change.
- **Upload zip.** 80 files under one `project-docs/` root, with no tests, PDFs or `.DS_Store` files.
- **NOT RUN.** A real maintenance visit on a handed-over project. The optional Python skill validator
  could not start because PyYAML was unavailable. Browser and print checks were outside this change.

## 0.14.1 — New README picture and accepted decision

- **Automated checks.** `node --test` passed 257/257 with zero skips on Node.js 20.20.2.
- **Unchanged.** The skill folder is identical to 0.14.0, so its browser and print results carry over.

## 0.14.0 — The form comes first for client projects

- **Automated checks.** The baseline at `0577954` passed 230/230. The updated suite covers the bilingual
  form shape, page modes, local storage and blocked storage, safe Markdown downloads, output refusal rules,
  the exact Plan instructions and the 173-line skill limit. The static skill audit reported zero findings.
- **Real browsers.** Chrome 157.0.8103.80 and WebKit 27.2 ran locally at 1280 and 390 px. Tested the filled
  English Cedar page and English and Arabic pages generated from the blank templates, including an Arabic
  open-question form. Each run checked keyboard focus, typing, the close warning, reload recovery, the
  downloaded Markdown, and Clear. Both engines also saved successfully with browser storage blocked.
- **A4 print.** Printed the same four cases from both widths in Chromium and in native macOS WebKit. Typed
  notes, writing space and signature grids appeared in both engines. In the Arabic full form in native
  WebKit, the Section 6 title lands at the end of page 4 and the first answer field starts page 5.
- **Not run.** A full live discovery and approval cycle, physical phones, and Windows. The optional
  Python skill validator requires PyYAML, which was unavailable. Ruby parsed the YAML frontmatter and the
  static skill audit checked the packaged skill.

### Review 1 corrections

- Chrome and WebKit both reproduced the shared draft between two same-name forms on the reviewed build.
  On the corrected build the second client opened empty and the first client's typing survived reload.
  Reusing the same file path for a different client also opened an empty draft. Old drafts with the
  shared storage key are not imported.
- Both browsers saved the same literal answer text, including contact details, Markdown punctuation,
  HTML-like text, whitespace and Arabic. Pandoc in CommonMark and GFM modes read the answer verbatim and
  produced only the intended headings.
- A single answer and an empty Still open table reported 50 blanks. A fully answered fixture showed the
  all-clear. Native WebKit printed A4 discovery and Stage 4 sheets in English and Arabic with only the
  relevant labelled signature grid on each.
- A real exFAT image reproduced the old link failure. The corrected generator created a page, replaced its
  own marked output and refused a foreign file without changing it. A regression test also places a
  foreign file at the destination during first write and verifies that its bytes are preserved.
- The 0.13.0 Cedar form generated after following the upgrade guide. The Markdown retained every answer
  and moved all four recorded meetings. A documentation test checks the old Stop rule and the Plan
  file placement rules for both agents.

### Review 2 corrections

- Cedar's existing later requirement with no check now shows the all-clear. In English and Arabic,
  a missing check on a now requirement still adds one blank to the count.
- Chrome and WebKit reproduced the encoded email in the question heading. The corrected downloads were
  byte-identical. CommonMark and GFM preserved question text, table context and answers as literal text,
  including email, URLs, Markdown punctuation, HTML-like text and Arabic. In both browsers, the second
  client's form still opened empty and the first client's draft returned after reload.
- Eight native WebKit A4 prints covered fully signed, partly signed, unsigned and Section 10 sheets in
  English and Arabic. Signed notes kept their recorded names, signatures and dates. The Section 10
  sheets printed blank scope signature grids.

## 0.13.0 — Three-step chain for whole projects

- **Automated checks.** `node --test` passed 230/230 with zero skips. `node tools/font-ranges.js --check` passed.
- **Upload zip.** 94 files under one `project-docs/` root, with no tests, PDFs or `.DS_Store` files.
- **NOT RUN.** Real agent behavior on a whole project and Windows.

## 0.12.1 — Clearer Arabic wording

- **Environment.** macOS arm64 with Node.js 20.20.2.
- **Automated checks.** `node --test` passed 230/230 with zero skips. The tests now require the new wording
  and refuse the old wording in the Arabic Data, TRD and Plan references.
- **Not run.** A real agent's authoring cycle, the preview and the Pandoc comparison: only Arabic reference
  text changed. No independent review was run for this wording patch.

## 0.12.0 — Three decisions a person must make

- **Automated checks.** `node --test` passed 230/230 with zero skips, up from 222. The eight new tests are in
  `tests/human-decisions.test.js`. One traces a step through two open decisions, in either order and both
  languages, through the real plan-page reader. Undoing the review fixes in a throwaway copy made the tests fail.
- **Independent review.** Codex approved the change on 2026-11-21 after four review rounds.
- **Upload zip.** 75 files under one `project-docs/` root, with no tests, PDFs or `.DS_Store` files.
- **Not run.** A real agent's full authoring and approval cycle with the changed questions, a visual look at
  the preview, and the standalone Pandoc comparison. `assets/preview/` and `scripts/` are unchanged.

## 0.11.0 — The reader page removed

- **Automated checks.** `node --test` passed 222/222 with zero skips: the 0.9.1 suite, after the reader
  page's 74 tests left with it. `node tools/font-ranges.js --check` passed. No file outside the removal
  changed; `AGENTS.md`, `CREDITS.md`, `README.md` (apart from the version) and `SKILL.md` match 0.9.1.
- **Not rerun.** The preview, plan-page and Pandoc checks: their files are unchanged since 0.9.1.

## 0.10.0 — The reader page (removed in 0.11.0)

### Release, 2026-11-21

- Claude's independent review of rounds 4, 5 and 6 (Codex the builder) ended APPROVED. The owner tried
  the page on his own iPhone, opened from Files, and approved it. ADR 0012 accepted on his word.
- At release: `node --test` 296/296 (Node 20.20.2), `node tools/font-ranges.js --check` passed,
  `git diff --check` clean. The upload zip has one `project-docs/` root and 85 files, the same count as
  the source folder, with no test files, PDFs or `.DS_Store`. `plan-page.js` and `markdown-blocks.js`
  are unchanged, so the plan-page and Pandoc checks of 0.8.0/0.9.0 stand.

### Round 6, reader focus and open counts (R01, R02)

- **Automated checks.** The two Round 6 assertions both failed on the incoming script
  (`5f9fd9f4d82c63df92c2971bda7069ff192e5761`) and both passed after the fix. R01 checks the
  generated focus rules for articles, links and summaries. R02 checks all four examples for zero
  open counts in English and Arabic. The reader suite passed 74/74. The full `node --test` suite
  passed 296/296 on Node.js 18.20.8, 20.20.2 and 22.23.1, with zero skips.
- **R01 in WebKit.** With JavaScript disabled, clicks, taps and Enter moved focus to the target
  article. Its article and header had no outline. Option+Tab still showed the 2 px ring on desktop
  tiles, document and question links, **Open the plan**, **‹ Overview** and a Plan disclosure summary.
  The 1280 px TRD click screenshot pair differed only around the header, where the old outline was
  removed. `tools/check-read-page-webkit.js` saves `after-click-trd-1280.png` while the TRD article
  still has focus.
- **R02 in WebKit.** Positive counts were visible, and the 320 px check found them below their stamp
  chips. The 390 px Cedar TRD test measured 400 → 0 px on both rounds. All 44 document taps reached
  0 px at 320 and 390 px. The Overview links returned to the top, the 16 question links and Plan
  disclosures worked, and the page stayed within the viewport.
- **Desktop and examples.** All 52 pairs of resting screenshots at 821 and 1280 px matched the
  Round 5 baseline byte for byte. Regenerated all four examples, and `git diff --check` passed.
  To reproduce the comparison, pass a copy of the Round 5 example tree as the argument to
  `node tools/check-read-page-webkit.js`.
- **Not run.** Physical iPhone and Files, screen-reader speech, Safari as an app, other browser
  engines and print. The physical Files check belongs to the owner.

### Round 5, phone layout

- **Automated checks.** `node --test` passed 294/294 on each of Node.js 18.20.8, 20.20.2 and 22.23.1.
  The reader suite passed 72/72 on 20.20.2. The three new structure tests cover the default Overview,
  the localized return link on each view, and the document and question rows, their order and targets.
  All three failed against the incoming reader. Updated switching tests cover the focusable fragment
  targets and keep the checks for offline operation and escaping document text.
- **Scroll regression.** With WebKit 26.5 (build 2370), JavaScript disabled and local files at 390 × 640 px,
  scroll the English Cedar Overview to 400 px and tap the visible part of the TRD row. The radio-based
  reader stayed at 400 px. The fragment link landed at 0 px. At 320 and 390 px, all 44 document-row taps
  across the four examples landed at 0 px from starting positions of 242–737 px.
- **Phone checks.** Each example returned to the Overview from every view. All 16 open-question taps
  and each **Open the plan** link reached the matching document. Plan disclosures opened and closed.
  The document and body matched the viewport width in every view. A range check caught text
  crossing into the neighboring row column at 320 px in the first build. It passed after the stamp
  and count were stacked at 360 px and below.
- **Keyboard and desktop.** In this WebKit configuration, Option+Tab reached links when plain Tab
  skipped them. Enter moved visible focus to the title of the opened document or Overview. All 52
  pairs of full-page screenshots matched at 821 and 1280 px across all four examples with focus cleared.
  WebKit can also outline the focused heading after mouse or touch activation.
- **Examples and skill.** Regenerated all four example pages. The reader's document bodies and footer
  matched the incoming output after accounting for the return links and heading IDs. The skill
  validator passed and the static audit reported zero findings. `git diff --check` passed.
- **Reproduce the browser checks** with an existing Playwright module and WebKit browser.
  `node tools/check-read-page-webkit.js` runs the local-file checks and saves screenshots.
  Set `PLAYWRIGHT_MODULE` and `WEBKIT_EXECUTABLE` to use existing custom paths.
  Pass the directory containing a copy of the incoming example tree to compare desktop screenshots and
  replay the old scroll behavior. The automation reads scroll and layout from WebKit with page JavaScript
  disabled.
- **Not run.** The owner's physical iPhone and its Files preview, Safari as an app, other browser
  engines, print, Windows and Pandoc. Only the owner can check this build on his iPhone in Files.

### Round 4, after the third independent review (F01–F06, F08, F09, F13)

- **Automated checks.** Each Node.js version passed 291/291. The reader suite passed 69/69 on Node.js
  20.20.2. The 23 tests named `round 4` cover these cases:
  - F01 preserves every byte of an empty output file and a foreign HTML file that quotes the generator marker.
  - F02 keeps nested decisions independent and quoted examples in their own scope. An empty target is
    refused at its line. Quoted old values can include English and Arabic separators.
  - F03 excludes checked archived steps from the Overview count and waiting archived steps from its
    current-step card. Live Plan headings keep their badges.
  - F04 reads the approval stamp below a multiline setext title in English and Arabic.
  - F05 keeps literal greater-than signs in quoted fences, including fences in a list in an existing quote.
  - F06 keeps each history record in one disclosure, including a closing tag in a fence or comment and a
    record nested in a quoted list. An unmatched opener leaves later sections visible.
  - F08 keeps a list starting at 7 in an existing quote with space or tab indentation.
  - F09 keeps quoted H1, H2 and H3 at distinct, consecutive ranks.
  - F13 distinguishes project, output and source errors and reports whether a prior reader is available.
- **Old-fails proof.** The same 23 tests failed on the saved round-3 script and passed on the round-4
  script with `node --test --test-name-pattern='round 4' tests/read-page.test.js`. The baseline ran
  in a scratch copy with the same test file, helper scripts and fonts.
- **Examples.** Regenerated Cedar Clinic, Cedar Clinic Arabic, Study Timer and Notes Digest with the CLI.
  All four outputs matched the pre-edit files byte for byte and passed the up-to-date tests.
- **Browser.** WebKit 26.5 (Playwright build 2370) passed at 320, 390 and 1280 px in English and Arabic,
  offline with JavaScript disabled. Touch, mouse and keyboard switched views. The 2 px focus ring
  stayed visible after Option+Tab and arrow keys, the phone grid fit, and Plan and code disclosures
  opened and closed. The page and body stayed within the viewport in every view and both disclosure
  states. Embedded fonts loaded with zero HTTP requests. The Pearl CSS, fonts and WorkSpace Labs footer
  matched the baseline, as did all 12 browser screenshots.
- **Not run.** Physical devices, the Safari app, other browsers, Windows, print, the Pandoc comparison
  and a live agent following step 8.

### Round 3, after the second independent review (F01–F09, F11, F13–F15)

- **Automated checks.** `node --test` passed 268/268 with zero skips. `tests/read-page.test.js` now has
  46 tests. The new cases:
  - F01: a linked docs folder, a linked folder inside the project, and a hard link to the PRD are
    refused, with nothing written; the page is now opened once without following a link, and checked on
    that open file before it is written.
  - F02: the settled Notes Digest price is drawn "Settled"; an arrow to TBD in a reason does not reopen;
    a change one level deeper counts; a change under an open question written another way is refused
    with its line.
  - F03: a badge goes to the step with the same number and title.
  - F04: v0, الإصدار 0, a stamp after a blank line, and one split over two lines are not approved.
  - F05: code and HTML on a list item's own line lose only the container marks.
  - F06: a record on an item's line, a closing tag inside code, and text right after the record.
  - F07: short rows padded; extra cells kept, under an empty header.
  - F08: a nested marker on its parent's line.
  - F09: H5 and H6 distinct; a comment above the title.
  - F11 and F15: phone tiles wrap in rows; no cut-off card text.
  - F13 and F14: the wording in SKILL.md and the reference.
- **Old-fails proof.** The round-3 tests for F01–F09 fail on the round-2 script.
- **Deliberate breaks.** Sixteen breaks of the round-3 script, each in a throwaway copy, each fail the
  tests. One ("the reason read as the new value") was missed at first; a case with "because" twice in the
  reason was added.
- **Looked at.** Headless Chrome: the Arabic Overview at 600 px (tiles in two rows) and the Notes Digest
  Overview at 1440 px (the whole step text on the card).
- **Not run.** WebKit, keyboard focus in a real browser (the ring now uses `:focus`, which WebKit keeps
  after arrows switch the radio), a physical iPhone, Windows, print, Node.js other than 20.20.2, a live
  agent following step 8.

### Round 2, after the first independent review (F01–F14)

- **Automated checks.** `node --test` passed 259/259 with zero skips. `tests/read-page.test.js` now has
  37 tests. Each review finding has a test that asserts exact placement, cells, counts, states or file
  contents: no output over a document, a link or a foreign file, and the docs folder made (F01); settled
  and reopened questions in English and Arabic, nested ones too, and the Notes Digest price settled (F02);
  states from the plan page's reader, a broken plan showing none, and no fold outside the plan (F03); only
  a real stamp counts (F04); a fence inside an item, a heading and list inside a quote, and text after a
  child item, all in order (F05); one disclosure for a history record with blank lines (F06); escaped
  pipes, dash-only rows and pipe prose (F07); list starts and boundaries (F08); each view's full title and
  heading levels (F09); an underlined Arabic title (F10); a focus ring per view (F11); 4.5:1 for the small
  text colours (F12); the meeting form left out (F14). The word check now looks inside each document's
  own view.
- **Old-fails proof.** On the round-1 script, kept in a scratch copy, the tests for F01–F10 fail; F12 and
  F14 check the page and the project, not the script.
- **Deliberate breaks.** Twelve breaks of the round-2 script, each in a throwaway copy, each fail the
  tests: a settled question counted, a link followed, a foreign file overwritten, any quote taken as a
  stamp, nested code dropped, a history record split, escaped pipes split, list starts lost, headings
  flattened, the focus ring removed, the old low-contrast grey, states not from the plan page.
- **Looked at.** Headless Chrome: the English PRD view and the Notes Digest Overview at 1440 px (a long
  step text overlapped the card's Covers line and was fixed), and the Arabic Plan at 600 px.
- **Not run.** WebKit, keyboard focus in a real browser, a physical iPhone, Windows, print, Node.js other
  than 20.20.2, and a live agent following step 8.

### Round 1

- **Automated checks.** `node --test` passed 249/249 with zero skips, up from 222. The 27 new tests in
  `tests/read-page.test.js` check, for each of the four examples, that its `docs/read.html` matches its
  documents, that every word of every document is on the page, that views switch and steps fold without
  JavaScript, that nothing loads from the network, and that WorkSpace Labs is at the bottom; and, once
  each, the Arabic right-to-left page, counts taken from the documents, document text that tries to
  become page code, a collapsed history record, an empty folder and an unclosed code fence (both refused
  with no page written), and the command line.
- **Deliberate breaks.** Seven breaks of the script, each in a throwaway copy, each fail the tests:
  history records dropped, `<` not escaped, every step open, open questions not counted, the WorkSpace
  Labs line removed, sub-items dropped, numbered lists drawn as bullets. The first was missed at first
  (no example has a history record); the history-record test was added for it.
- **Looked at.** Headless Chrome on macOS: the English and Arabic clinic Overviews and the Plan view at
  1440 px, the Study Timer Overview (no Design, Data or Handover), and the Arabic TRD at 600 px.
- **Not run.** WebKit, a physical iPhone and its Files preview, Windows, printing, and a live agent
  following step 8.

## 0.9.1 — Release steps in use (documentation only)

- **Automated checks.** `node --test` passed 222/222 with zero skips. Only `docs/operations/release.md`
  and the version records changed; the skill folder, examples and preview are unchanged, so the preview,
  plan-page, Pandoc and agent-exercise checks of 0.9.0 were not rerun and still stand.

## 0.9.0 — Speed, per-action cost and release recovery

- **Automated checks.** `node --test` passed 222/222, up from 218/218 on the same Node.js
  version. Four new tests cover named speed targets and their Plan checks, metered costs, release
  recovery, and the tiny offline example. Six separate removals of the new guidance in an isolated copy
  each failed the matching test and its LF and CRLF reruns. The suite checks that the generated example
  pages match their Markdown. The skill validator and the bundled font range check passed.
- **Isolated agent exercises.** Three Codex subagents used copies of the skill with synthetic requests.
  One proposed measuring Search at 800 ms or less on the named phone and workload. The Arabic exercise
  counted a billed failed attempt and retry, kept the per-action ceiling separate from monthly costs,
  and proposed rehearsing a fix release if the older image could not read new receipts. The tiny offline
  converter got a functional check and no added speed, paid-action or release-recovery check.
- **Coverage.** The exercises produced proposed documents and questions. Measurements, paid calls
  and release rehearsals require a future build. This round used macOS and covered example page
  generation. Platform and visual preview results from earlier releases are recorded below.

## 0.8.0: the plan page, 2026-11-19

### Round 11

- **F01, malformed change labels.** The CLI now refuses recognizable change entries with lower-, upper-,
  or mixed-case `Changed`, paired `*` or `_` emphasis around either language’s label, or a missing shadda
  in `تغير في`. The error names the step and the template spelling. The new regression test failed against
  the saved round-10 parser and passed here. Direct comparisons with Pandoc 3.12.1 agreed on the blocks
  and plan outcome for 17 malformed-label cases, five ordinary items, and both canonical spellings. Every
  malformed case went from success with an omitted entry to refusal with no output page.
- **Node.js on macOS.** `node --test` passed 218/218 on 18.20.8, 20.20.0, 20.20.2, 22.14.0, 22.23.1 and
  24.22.1, with zero skips. Node.js 26.13.1 passed 217/218, with the same design-preview test failure recorded
  in round 10. The new plan-page test passed on all seven versions. The font-range check, skill validator,
  and static audit also passed.
- **Against Pandoc 3.12.1.** `node tools/blocks-vs-pandoc.js 5000 662071` reported 3,755 matching block
  trees, 3,754 matching plan outcomes (1,306 readable plans), and zero differences. The tool counted
  1,246 refusals, including one setext-heading refusal after block matching. The existing 367-text
  sample was replayed by the suite.
- **Examples and ZIP.** All four pages regenerated byte-identically. Chrome and WebKit passed 16 combined
  example views at desktop and phone widths with a card opened and closed. The phone contexts had
  JavaScript off. Both engines checked print media. Chrome printed all four examples to PDF, and all 19
  rendered pages matched round 10 at 45 DPI. The rebuilt ZIP contains 75 files that match their sources.
- **Not run.** Windows, a physical iPhone and its Files preview, printer hardware, and a live agent
  following the plan rules.

### Round 10

- **F01, change entries.** The CLI now refuses a recognizable change label with a date such as
  `tomorrow` or `٢٠٢٦-١١-١٩`. The error names the step and gives the required `YYYY-MM-DD` format.
  A settled wait can count as status history only under **How we know it works** or **كيف نعرف أنها تعمل**.
  More than one unquoted transition before the reason leaves the entry neutral. This supersedes the
  earlier round's treatment of unquoted wait names with `→` or «إلى». The English and Arabic reference
  show how to quote the wait name to keep it as status history.
- **F03, bracketed prose.** Both round-9 bracketed review notes and a third near miss now generate a
  two-step page and match Pandoc's blocks. A link-definition label whose unescaped closing bracket
  immediately precedes a colon is still refused with a line number.
- **F09, visible history.** Round 9 introduced the neutral box under **The plan** for changes under
  another field. Its exact Target labels are `Changed 2026-11-19 · Target · recorded as written` and
  `تغيّرت في 2026-11-19 · الموعد المستهدف · كما كُتب`. Round 10 sends a settled-wait-looking Target change
  to the same box. Chrome and WebKit checked both label strings at desktop and phone width. The existing
  Arabic right-to-left display places the date segments on screen in the order `19-11-2026`, with the
  text stored as `2026-11-19`. The renderer, styles and inline script match round 9 byte for byte.
- **Old-fails proof.** The three new plan tests, two new block-parser tests and revised test of 4,200
  generated change entries failed on preserved round-9 scripts and passed on the candidate. The original
  two malformed-date fixtures also went from CLI exit 0 to exit 1 with a named step and no output page.
- **Node.js on macOS.** `node --test` passed 217/217 on 18.20.8, 20.20.0, 20.20.2, 22.14.0, 22.23.1 and
  24.22.1. Node.js 26.13.1 passed 216/217. The same design-preview test failed on round 9 (211/212).
  In the stand-in browser, Node 26's VM read a global getter that throws `null` as `undefined`, so the
  preview saw missing input. `node tools/font-ranges.js --check` passed.
- **Against Pandoc 3.12.1.** `node tools/blocks-vs-pandoc.js 5000 84132` reported 3,746 matching block
  trees, 3,745 matching plan outcomes (1,326 readable plans), and zero differences. The tool reported
  1,255 refusals, including one after block matching for a setext heading inside a plan. A separate
  zero-difference 500-text run (seed 84131) supplied the refreshed 367-text sample.
- **Browser and ZIP.** All four example pages regenerated byte-identically. Chrome and WebKit passed
  24 desktop and phone-width browser cases across the four examples and both Target-label fixtures.
  Phone-width checks used JavaScript off. All four Chrome print PDFs were visually checked, and WebKit's
  print styles were exercised. The rebuilt upload ZIP contains one `project-docs/` root and 75 files,
  each checked against the source bytes. It contains zero test files, PDFs or `.DS_Store` entries.
- **Skill validation.** The static audit found zero issues in the candidate. The skill-creator validator
  passed using the system Python and its existing PyYAML.
- **Not run.** Windows, a physical iPhone and its Files preview, printer hardware, and a live agent
  following the updated plan rules. Node.js 16 is older than the declared minimum of 18.

### Earlier 0.8.0 verification

After an eighth independent review, the way the script reads a plan was rebuilt. Until then it judged
`docs/plan.md` line by line, and every review found one more Markdown shape that a line pattern read
differently from a Markdown parser. It now reads the block structure the way CommonMark does
(`scripts/markdown-blocks.js`, a port of the block phase of the reference parser), reads the plan from those
blocks, and refuses what it would have to guess (ADR 0011). **212 automated tests passed.**

- **Against Pandoc 3.12.1.** `tools/blocks-vs-pandoc.js` generated 40,000 texts on the delivered scripts (seeds 401 to 408): plans with
  awkward lines put into them, and pure mixes of such lines (fences of both kinds and several lengths, the
  seven kinds of HTML block, list items of every form, quotes, headings, underlines, rules, tabs, a
  non-breaking space, CRLF). The script refused 10,065 of them for their Markdown, nearly all for a fence or an
  HTML comment left open by the random mix. Of the 29,935 it read, every one has the same block structure as
  `pandoc -f commonmark` gives, and for every one the plan read from Pandoc's blocks, by the same reading
  function, is the same plan or the same refusal (10,629 of them a readable plan). Runs of 40,000 (seeds 101
  to 108), 40,000 (seeds 201 to 208) and 20,000 (seeds 301 to 304), on the same reader while the rules for
  change entries were being finished, gave the same: 0 differ. Earlier runs of 58,000 texts
  while the comparison was being built showed differences only in the comparison's own text handling (an entity, an Arabic comma beside
  inline code, stray backticks), never in structure. The comparison found, and the script now refuses, forms
  that Pandoc reads differently from the written standard: a comment written `<!-->`, an HTML tag alone on the
  line after quoted or list text, and a bare carriage return as a line end.
- **The reviewer's own checks.** The reviewer's scripts from rounds 2 to 8 and their 141 different fixture
  texts are on this computer; each script was run unchanged against this build. Rounds 3, 5, 6, 7 and 8 pass
  whole. Rounds 2 and 4 pass but for one check each that the reviewer replaced in a later round (English
  status words in an Arabic plan, and a code fence never closed, must now be refused): both behave as the
  later round requires. Against the round-8 results, 35 of 41 fixtures come out the same and six changed,
  each to what Pandoc reads: the two "arrow inside the reason" entries are now neutral, the real wait with an
  arrow in its reason is status history, the inline `<span>` keeps the real step under it, and the two
  `<div>` examples are no longer steps (one was refused before and is now read).
- **How a change entry is split.** The eighth review showed an arrow inside the reason being taken for the
  move "waited for … → not started". The move is now looked for only in the part before the reason. Trying
  to break that fix, the builder wrapped the same lookalike in single quotes, round brackets, backticks, an
  HTML tag and stars: all five were still filed as status history. The rule is now general: "→" and
  "because" (Arabic «إلى» and «لأن») count only at the top level of the sentence, outside quotes, brackets
  and code marks; and where a mark cannot be paired with certainty (single quotes that may be apostrophes,
  stars, an HTML tag, a mark without its pair, a kind of quote the script does not follow) the entry is
  kept whole and shown as written. A real wait whose name holds brackets or single quotes is still status
  history. A second try at breaking it started the reason another way ("because" with no comma, a capital,
  two spaces, "since", a semicolon, a dash; Arabic «لأن» with no comma or a Latin one, «حيث إن»): eleven of
  eleven were filed as status history. Now, when the part before the reason holds more than one arrow, it
  counts as a settled wait only when the start of the reason is certain: the reason word written any other
  way than the template's, a clause mark between the arrows, or no reason at all, leaves the entry as
  written. A wait whose name holds an arrow or «إلى» and whose reason follows the template is still status
  history, as rounds 6 and 7 require. One form is left, and is recorded as a limit: no mark at all and a
  reason word the script does not know, before a template reason ("waited for A → B since C → not started,
  because D") reads as a wait named "A → B since C".
- **New tests.** Eight for the plan page and five for the Markdown reader. The eight, and the corrected
  round-7 test below, fail against the kept round-8 script. Among them: 4,200 change entries built from parts in English and Arabic, where what each
  entry is, is known from how it was put together; 52 hand-picked Markdown cases with the structure Pandoc
  gave; 23 refusals with their line numbers; a recorded sample of 353 generated texts.
- **A wrong test of the builder's own, corrected.** A round-7 test expected a text line with `-` under it to
  be read as ordinary text. Pandoc reads it as a level-2 heading, which would end the steps; it is now
  refused, and the test says so.
- **Deliberate breaks.** 87 breaks of the two scripts, one at a time in a throwaway copy, are each caught.
  Three were missed at first (two Steps sections allowed; a mark without its pair accepted; an unfollowed
  kind of quote mark accepted); their cases were added. A fourth could not be caught because the line it
  broke did nothing; that line was removed.
- **The page itself is unchanged for a plan written to the template:** the four example pages are
  byte-for-byte the pages of round 8, also after the last change. The round 2 and round 3 browser checks pass again in WebKit and
  Chrome, English and Arabic, and both clinic pages printed with a card open hold all 18 steps.
- Not run: Windows, a physical iPhone with this exact build, and a real agent following the new rules.

After a seventh independent review: **199 automated tests passed**. The two new tests (the review's quoted
lookalike of "→ not started" in both languages, real waits with quotes inside and a doubled reason, a line
ending in "not started" that is not a wait; a bare list marker before a fence, fenced backticks inside HTML
comments around a real step, a step inside a comment, an unclosed comment, an HTML block, a "-" underline)
fail against the kept round-seven script. Three deliberate breaks were first missed or could not apply:
one was rewritten to really test the quote boundary, one exposed a rule that could never be reached (it was
removed), and one needed the not-a-wait case above. Thirty-three breaks are now each caught. The round 2
and round 3 browser checks pass; the page's look did not change this round, so printing was not rerun.

After a sixth independent review: **197 automated tests passed**. The two new tests (settled waits kept
whole in both languages: a quoted target, an extra separator, a doubled reason; uncertain lines shown as
written; a fence after a sub-item at the parent's column, inside and leaking; a fence in a sub-item that
falls back to the parent column; a lazy continuation line; a numbered parent) fail against the kept
round-six script. Two deliberate breaks were first missed (sub-items not tracked, lazy lines closing the
item); the cases that show them were added, which also found that a list item's own first line was not
treated as a paragraph a lazy line may continue. Twenty-nine deliberate breaks are now each caught. The
round 2 and round 3 browser checks pass, and both clinic pages printed with a card open hold all 18 steps.

After a fifth independent review: **195 automated tests passed**. The two new tests (wait-like check
changes in both languages, crossed quotes including a pair that balances in number, empty sides; top-level
fences indented one, two and three spaces, a one-space fence after a list item, a column-zero marker under
a list-item fence) fail against the kept round-five script. A helper in the test file that found a card
also matched the You-are-here bar, so one earlier "no badge" check had passed without looking at the card;
it now looks only at cards. Twenty-five deliberate breaks are each caught, and the browser checks of
rounds 2 and 3 pass again.

After a fourth independent review: **193 automated tests passed**. The two new tests use the review's
cases (nested «…» around «إلى», a repeated «لأن» / "because", a quoted wait, a closing fence followed by a
non-breaking space, an unclosed fence inside a list item, an unclosed top-level fence) and both fail
against the kept round-four script. Twenty-one deliberate breaks are each caught. The round 2 and round 3
browser checks were rerun and pass.

After a third independent review: **191 automated tests passed**, and sixteen deliberate breaks of the
script are each caught (five new: fences read as content, a fence closed by a shorter one, impossible dates
accepted, quoted values split inside the quotes, ambiguous Changed lines guessed). The new tests use the
review's exact cases: an Arabic change «الانتقال إلى الصفحة الأولى» → «عرض صفحة التأكيد» after an earlier
change, the same words unquoted, status history holding «إلى», a fenced "## Example" inside the Steps, a
``` example inside a ```` fence, a fenced Arabic template in an English appendix, and 2026-02-30. The
browser checks of rounds 2 and 3 were rerun and pass, and both clinic pages printed with a card open hold
all 18 steps.

After a second independent review: **188 automated tests passed**, and twelve deliberate breaks of the
script are each caught. In WebKit and Chrome, English and Arabic, at iPhone 13 size with JavaScript off:
the board scrolled to 180, card 2 opened by a raw tap, and taps at five backdrop points each close it with
the scroll kept. The same check on a copy of the Arabic page without the new scroll lock fails in WebKit
(the card stays open and the board jumps to 0 or 802), so the first review's edge finding was a real page
problem, not only a test-tool effect as this file said after round 1. With JavaScript on: Enter opens step
4 with focus on its close button; Page Down, Down and End scroll the card body and not the board; Tab
reaches the card body and stays inside the card; Esc returns focus to the card. PDFs: English 11 pages,
Arabic 10.

After the first independent review: **185 automated tests passed**. Four new tests cover what the review found
(a changed check shown with its change, malformed steps refused, "no Built line" told apart from "nothing
built yet", keyboard focus and the phone layout); each fails on the first delivery's script. In WebKit and
Chrome, English and Arabic: keyboard focus stays in the open card and returns to its card on close; with
JavaScript off at iPhone 13 size, taps at all four backdrop corners and the edges close the card; the page
no longer scrolls sideways (the counts box had been 34 pixels wider than the phone). The review's WebKit
edge taps that did not close were then put down to the test tool's scroll-into-view step; the second
review showed it also happens on a scrolled board after a raw tap, and it was fixed (see above). The English and Arabic pages printed to PDF in Chrome (11 and 10 pages).

First delivery: **2026-11-19 · version 0.8.0 · 181 automated tests passed** on macOS, with
`node tools/font-ranges.js --check`. The new test file reads all four example plans, refuses a page that is
out of date with its plan, checks that every card opens with CSS alone and that nothing is loaded from the
network, that plan text never becomes page code, that Arabic plans give a right-to-left Arabic page, and
that an unreadable plan is refused with a reason and no page. Seven deliberate breaks of the script, each in
its own throwaway copy, each fail it. By hand: the English and Arabic clinic pages were tapped in WebKit at
iPhone 13 size with JavaScript off and on (open a card, next, close, You are here, tap the background), and
the English page was printed to PDF in Chrome. Before the build the owner tried a demo of the same board on
a real iPhone, opened from a chat: its cards did not open while the popup needed JavaScript, and opened once
they used plain HTML. The upload zip was rebuilt: one `project-docs/` root, 93 entries (74 files and 19
folders). Not rerun: the Design preview (unchanged), Windows, a real iPhone with this exact build, and a
blind dry run with a fresh agent.

## 0.7.1: an example that uses AI, 2026-11-16

Verified: **2026-11-16 · version 0.7.1 · 166 automated tests passed** on macOS, with
`node tools/font-ranges.js --check`. The new example, Notes Digest, is checked by the same tests as the
other examples and by one of its own, which makes its four documents agree with each other. The upload
zip was rebuilt: one `project-docs/` root, 87 entries (69 files and 18 folders). Not rerun: the preview
page (unchanged), Windows, and a blind dry run with a fresh agent. The example's amounts and its ten
"kept notes files" are made up; no such files exist in the repository, and the model and provider
names are made up too. After an independent review the example names its model, and its Plan tries the
service failure and a wrong answer in the first step that needs them; the test gained checks for a
model that is only described, for six misplaced or partial Plan checks, for a currency mismatch, and
for the TRD and Security disagreeing on what is sent.

## 0.7.0: the AI part, 2026-11-16

Verified: **2026-11-16 · version 0.7.0 · 143 automated tests passed** on macOS, with
`node tools/font-ranges.js --check`. The new test was tried against changed copies, each in its own
throwaway folder, and each fails the suite: an example that says no AI and also names a model, an
example without the heading, an empty Arabic AI part, the Study Timer's new line without its approval
history, the English and the Arabic template each missing one of the five lines, the rule changed to
let the AI choose its own authority, accuracy figures allowed without the person, an open AI choice
made to block every step, the building tool described as the product's AI, and the Plan guide without
its AI check.
The upload zip was rebuilt: one `project-docs/` root, 81 entries (65 files and 16 folders). Not rerun:
the preview page (unchanged), Windows, and a blind dry run with a fresh agent on a product that uses AI.
No example project uses AI, so the five lines are exercised only by the made-up cases inside the tests.
After an independent review, the checker was rewritten to read the AI part as it stands today, through
its Changed lines, and a second test was added with English and Arabic cases: five bare TBDs, a line
written twice, and a model added under an old "no AI" are refused; an untouched "no AI", an open
choice, a settled one, a reopened one and an archived historical record are accepted. The Arabic rules
were rewritten as the same four points as the English, and four details are now checked in both.
A second review found two more routes through Changed history: an answer, or the "no AI" line, reopened
with a bare "→ TBD" still passed. The checker now names the three states the part can be in today and
refuses anything else, and a third test covers each state and each way between them in both languages.
Run against the previous checker, that test fails at "one answer reopened with a bare TBD". The
reviewer's recorded inputs were replayed against the repaired checker: the original 18 and the 14
added in the second review all give the expected outcome.
A third review found that fix had gone one step too far in Arabic: the template lets the two authority
lines say «لا شيء: …» ("nothing: …"), and the checker read those two opening words as "the product uses
no AI". "No AI" is now recognised only by the reference's own sentence. The third test gained, for both
authority lines and in both languages, the template's own "nothing" answer written directly, reached
through a Changed line, and reached by settling a named TBD, each accepted, beside a real "no AI" in the
same places, each refused. Run against the previous checker it fails at the Arabic Decides alone case;
the English cases passed before and after. The test count is unchanged because the cases joined an
existing test.
Verified again: **145 automated tests passed**.

## 0.6.0: what it costs to run, and who pays, 2026-11-16

Verified: **2026-11-16 · version 0.6.0 · 142 automated tests passed** on macOS, with
`node tools/font-ranges.js --check`. The new test and the extended upgrade test were tried against ten
changed copies, each in its own throwaway folder, and each fails the suite: the Study Timer and the
Arabic clinic without their monthly line, a second TBD opened for the text-message price, the clinic's
Handover keeping its old approval, its history line dropped, the Arabic history given an invented
earlier value, the open-price rule changed to block every step, the AI allowed to supply a price, the
Handover template without its pointer to the TRD, and the TRD template without the heading. The upload
zip was rebuilt: one `project-docs/` root, 81 entries (65 files and 16 folders). After an independent
review found that a bill the client already pays could drop out of the total, a second test was added:
it adds up the amounts of each Running cost section and was tried against a made-up case with an owned
server, an existing subscription and a yearly renewal, in seven wrong forms, each refused. It checks the
shape and the sums, never whether an amount is true. Not rerun: the preview page (unchanged), Windows,
and a blind dry run of the new question with a fresh agent.

## 0.5.0: where the code is kept, the changelog and a from-empty set-up, 2026-11-16

Verified: **2026-11-16 · version 0.5.0 · 140 automated tests passed** on macOS, with
`node tools/font-ranges.js --check`. The three new tests were tried against changed copies: an example
TRD without its Kept in line, the changelog sentence moved out of the clinic's release check into the
Prototype title, and the open-code-location rule reversed to block every building step each fail the
suite. `tests/fixtures/approved-0.4.0/trd.md` is the Study Timer TRD as 0.4.0 shipped it; the upgrade
test compares it with today's example. Not rerun: the preview page (unchanged), Windows, and a blind dry
run of the new question.

## 0.4.0: the client meetings to the handover, 2026-11-13

Verified: **2026-11-13 · version 0.4.0 · 137 automated tests passed** (previews unchanged). Built as 0.3.0 on
0.2.2 in parallel with the published 0.3.0/0.3.1, reviewed and approved by Codex in two rounds, then merged
onto 0.3.1 as 0.4.0.

### Blind dry run of the client parts

A fresh agent with no memory of the build was given a made-up client (a staff car park for a city
department: 120 spaces, about 200 staff, the department's own network only, sign-in with work accounts)
and a fixed set of answers. It wrote the blank meeting form, filled it from typed meeting notes, then went
through the PRD, TRD, Design, Data, Security, Handover and Plan to the closing summary, and listed 36 places
where the wording made it guess.

What mattered most for client work: the acceptance test came before the install while the testers could
only reach the client's network (now: on a test copy the testers can reach); one open database choice
blocked the prototype (now: the prototype runs on made-up data first); the client's deadline and its
"later" wishes had nowhere to go (now: **Dates** and **Later** in the PRD, and a **Target** line on delivery
steps); the stamp could not say who approved (now: `by <who>`); no step wrote the guides, held the
training or marked the go-live (now: fixed steps); and the Handover's hints nudged the AI to fill in who
fixes problems, which is the client's decision (now: a fact about the client is never "you pick"). The
owner chose which of these to add; the wording fixes are listed in `CHANGELOG.md`. Left alone on purpose:
the API-guide rule (already approved), a stronger mark for health data, and the design preview not seen in
a browser by the agent.

One limit of the test itself: while reading a reference, the agent's shell command also printed the filled
clinic meeting form from the examples, so its own filled form may have copied that shape.

Also run on macOS: `node --test` (137 pass after the merge) and the static skill audit (no findings). The preview page did
not change, so it was not re-rendered.

## 0.3.1 conditional coverage update, 2026-11-11

- Before edits, accepted source commit `47ee191d2dc98c3e0c8f405db6e655281268b042` had a clean
  working tree and passed the repository's `node --test`: **113/113** tests.
- The updated package passes **119/119** tests, with no failures, skips or todos. The six added
  consistency checks compare English/Arabic readable required/unique declarations with the ready SQL,
  detect removed phone constraints, and check the audit model's minimal fields and linked deletion.
- The existing protection test now checks Connections/Audit against each example's actual capabilities.
  It failed on the original three-line examples, then passed on the coordinated five-line examples.
  The TBD mutation test now counts the current waiting statuses, so the added notice blocker does not
  weaken exact-name checks. Existing heading, history, personal-data inventory, LF/CRLF, reference,
  font and preview-script checks still pass.
- A separate read-only reviewer ran the document/data checks (**85/85**) and inspected the actual diff.
  Review found a missing decision-history extension and Arabic wording limited to staff; both were
  corrected. The dated extension preserves ADR 0007's original decision. The revised Arabic rule
  covers any authorized user accessing another person's protected personal records.
- The bounded static skill audit reports **0 findings** for the candidate package. This is structure,
  reference and compatibility evidence, not proof that an agent follows the instructions.
- The approved update was synchronized to the existing shared-agent and Codex installations after
  backups and a concurrency check. All 60 packaged file hashes and modes agree with the candidate;
  the Claude alias is preserved. Matching installed snapshots and the candidate passed the static
  audit together with **0 findings**. At verification time, the source changes were uncommitted
  and unpublished.
- The general skill-creator YAML validator was attempted but cannot start because this Python lacks
  PyYAML. No dependency was installed. The package's existing metadata/reference tests and separate
  static auditor ran; the unavailable general validator is not reported as a pass.

The six-document order, fixed document headings, PRD IDs, approval process, optional Frameflow offer,
deferred API guide and preview assets are unchanged. Clinic examples remain Draft after changes;
earlier human-checked Plan progress is preserved as history. The timer has no Design or Data document
and no invented service, backup, notice or deployment requirement.

These are package checks and source review. No new live-agent exercise, browser/Windows run, actual
database restore, deployed release, legal review or conformance result is claimed. The additional
live-agent cases in [behavioral-cases.md](tests/behavioral-cases.md) are exercise contracts, not runs.

## 0.3.0 candidate: package checks, 2026-11-05

Verified on **macOS 27.2 · Node.js 22.14.0** with the repository's offline `node --test` command:

- Before edits, commit `25beb27c376af95728386be330376987ed077aa2` passed **110/110** tests.
- The updated candidate passed **113/113** tests: 0 failures, cancellations, skips or todos.
- The three added tests check real packaged reference reachability and detect a missing handoff or a
  link outside the installed bundle. They are integrity tests, not evidence that an agent follows prose.
- Existing English/Arabic document examples, fixed headings, approval/history/status checks, font
  coverage, preview script checks and LF/CRLF document runs still pass. Preview assets and existing
  examples were not changed; no new visual/browser or Windows/platform test is claimed.

### Executed coordinated exercises

Five fresh executor contexts received separate ordinary requests/workspaces and manually supplied
candidate skill paths, without the private rubric. A separate fixture/probe author independently
graded their actual outputs, and a separate source reviewer reran the retained fixture suites in
disposable copies. All five observed artifact/response outcomes passed within their defined scope:

- A tiny typo changed one heading only; no new files or planning process appeared.
- An already approved notes build reused its stack, canonical documents and IDs. Owned deletion
  persisted across a fresh load; private probes denied cross-owner access without data changes.
  Prior owner-checked progress stayed intact and new work waited for the owner's check.
- A SQLite restore repair proved usable records and preserved useful data on failed recovery.
- A document-only seven-day policy revision preserved original decisions and checked history,
  settled the current-versus-historical TBD correctly, left revised documents as Draft, and
  invalidated the old unchecked run without changing code.
- A store release assessment correctly left missing artifact/signing/privacy/current-policy proof
  unverified. It did not turn a source slice or no-collection promise into submission readiness.

The independently rerun fixture suites passed **1/10/16/1/1 methods**, respectively: **29 distinct
methods**, separate from the 113 package tests. Independent pristine-code controls showed that the
retained persistence and corrupt-restore regressions detect the original implementation gaps.
One raw restore grader check remains red because it incorrectly required its operating document
to stay byte-identical. Both independent reviews accepted the expanded instructions after confirming
the unchanged SQLite/schema/CLI contract; EVAL-01 and the raw result are retained, not silently erased.

Source/staged packages matched their complete final manifests (23 engineering files, 60 project-docs
files). Original source repositories and all six user installations remained preserved. Raw fixtures,
responses, probes, snapshots and independent assessments live outside this repository in the local
coordinated update workspace's `evidence/` directory. No real installation occurred.

These are one-run synthetic cases, not every contract in
[behavioral-cases.md](tests/behavioral-cases.md). Arabic live document changes, a complete new-project
interview, optional-partner absence, repeated reliability, automatic selection, real release and
assurance/conformance were not established. English/Arabic source parity was reviewed, not live-tested.
Full executor tool histories and per-read package hashes were not exported; actual outputs/reruns
are evidence, while reported command history and absence of external actions are not independently
attested. Exact model-build identifiers were not captured. There was no old-skill/no-skill agent
control, so no causal improvement score is claimed. Package checks alone prove none of these behaviors.

The skill-creator general YAML validator was attempted but could not start because the current
Python lacks PyYAML. No dependency was installed; this is an unavailable check, not a pass. Package
metadata checks and the static audit passed (no project-docs findings). That candidate record
preceded the required owner acceptance for real installation.

### Subsequent owner acceptance and installed-copy verification

On 2026-11-05 the owner accepted both candidates and authorized committing and pushing them.
The exact accepted packages were installed across six logical user skill paths: four physical
directories, with the two existing Claude aliases preserved. Fresh recovery copies and original
directories were retained. All six paths matched the accepted content/mode manifests: 60 files
for project-docs and 23 for engineering. No project-docs instruction bytes were changed;
the engineering guide had one extra EOF blank line removed during staging, with its
pre-correction copies and original manifests retained alongside final publication identities.

Hash/mode-identical installed snapshots passed the static re-audit with no structural errors or
project-docs findings; engineering retains its 12 existing nested-tree review warnings. The
engineering suite also passed 41/41 against the real Codex installed root. This does not add a
new project-docs behavior, automatic-selection, browser/platform or assurance result. No real
rollback drill, tag, GitHub Release or store submission was performed for this record.

The historical browser/platform results below belong to their named versions and runs.

## 0.2.2 verification record

Last verified then: **2026-10-21 · version 0.2.2 · 110 automated tests passed · WebKit and Chrome previews ready**.

## Blind dry run and wording repairs — 0.2.2

A fresh agent with no memory of the skill was given a made-up project (a neighbours' book shelf: a few
pages, two sheets, one keeper password, an existing Express and SQLite start) and a fixed set of answers for
the person, and told to follow `SKILL.md` to the letter. It wrote all six documents and `AGENTS.md`, ran the
preview check (`ready`), changed the approved PRD on a clear request, settled a hosting `TBD` after the plan
was approved, and handed back 24 notes on where the wording made it guess. Nineteen were gaps and are
settled in the references (the list is in `CHANGELOG.md`); the other five were judgment calls the agent
made well, or limits of the test itself, and were left alone.

The one defect that mattered: with no format for a step whose wait was settled, the agent wrote a history
line that repeated the `⛔ waits for TBD:` words, which the document checks read as a step still waiting on
a choice that no longer exists. The plan reference now gives the fixed line, and a new test proves it is a
valid `Changed` line that no longer reads as waiting, in both languages, and that the old shape is caught.

Also run on macOS: `node --test` (110 pass), the static skill audit (no findings), the font-range check,
every Markdown link target, the zip recipe (75 files), and the example previews in native WebKit and in
Chrome 155, English and Arabic, at 1280 px and 390 px, all `ready`. Windows, Edge, Firefox and live Google
Fonts were not rerun for 0.2.2.

## macOS repair verification — 0.2.1

Baseline: `b45af47e4b18ba4ca5b61032d0cf365fdaafa02f` (0.2.0), initially clean.
The baseline's 104 automated tests passed before the additional checks exposed the cases below.
This repair was verified on macOS 27.0.1, arm64, with Node.js 20.20.2. The installed skill folders
matched that baseline before repair; backups were retained outside the installable package.

### Automated checks

```text
node --test
109 tests; 109 pass; 0 fail; 0 cancelled; 0 skipped; 0 todo

node tools/font-ranges.js --check
Bundled font ranges match every TTF.
```

The total contains 78 document tests, 27 preview tests, two font-parser tests and two line-ending
wrapper tests. The wrapper tests additionally run the complete document checks in disposable LF and
CRLF copies; their child results are not added to the reported 109 top-level tests. No assertion was
weakened and no test was skipped.

Five new tests cover two English/Arabic provider-identity checks and three preview cases. Negative
controls remove the readable identity field, its personal-data mark, its SQL column or uniqueness and
prove the document checks reject each mismatch. The preview cases reproduce the hidden third-action
false refusal, stalled font loading, stable refusal after a late result, and cleanup of settled deadlines.
The two preview bug reproductions and both provider-identity checks failed against the original
behavior before the fixes, then passed afterward. Deadline cleanup is an additional passing control.

The skill-creator package validator, static skill audit, font metadata check and `git diff --check`
passed. Independent source review and a document-workflow check verify the repairs; those checks are
not a new end-to-end live-user project trial.

### Native browser checks

The repository's existing `tools/shot-mac.swift` checker was compiled with the installed Xcode tools
and used on fresh copies of the preview. It opens native WebKit offscreen and reports the page's actual
`data-preview` result. No dependency was installed and no production project was used.

Six checks of the repaired page produced their expected result:

- English clinic at 1280 px and 390 px: `ready`.
- Arabic clinic at 1280 px and 390 px: `ready`, with right-to-left layout.
- English clinic with an unused third action containing Arabic: `ready`; the displayed labels stay English.
- Font loading deliberately replaced with a never-settling promise: `refused` after the ten-second deadline,
  with the existing font guidance shown.

The same four ordinary pages were captured before repair. All four before/after PNG pairs are
byte-identical; desktop and phone screenshots were inspected. The hidden-action baseline instead
reported a false refusal, and the stalled-font baseline still had no final state when the checker
reached its twenty-second limit. These failing baseline observations are not counted as successful
repaired-page checks. No change was made to CSS, colors, layout, fonts or contrast thresholds.

### Document and distribution checks

Security-only work no longer assumes a missing Data document proves there is no saved data. The
reference distinguishes approved owner/staff/public permissions and accurately discloses Google Fonts
downloads. Both clinic examples' required, unique Microsoft account IDs agree across the readable
model, ready SQL, personal-data marks and Security inventories. Their changed Data/Security documents
are v3 Draft, preserving history without inventing owner approval. The timer's confirmed no-persistence
case remains unchanged.

All 59 files in the installed Codex and shared Agent Skills copies were verified against the validated
source by SHA-256 after synchronization; Claude's existing alias still uses the shared copy. Raw logs, before/after
screenshots, findings and backups are retained outside the repository and installable skill.

### Current limits

The new 109-test result and browser cases establish macOS behavior at this repair only. Windows,
Chrome, Edge and live Google Fonts were not rerun for 0.2.1; their 0.1.2 results below remain historical.
Firefox and a real person completing a whole project remain unverified. The earlier blind agent runs,
review approvals and isolated continuation scenario are not a full fresh live-user workflow for 0.2.1.

## Historical validation — versions 0.1.0 to 0.1.2

The following dated record is retained unchanged apart from heading depth. Its platform, browser,
release approval and upload-ZIP claims apply to those earlier versions, not automatically to 0.2.1.

Last verified: **2026-10-09 · version 0.1.2 · 101 automated tests passed, 32 browser checks passed**.

project-docs was not just written. It was tested, run blind by fresh agents, and then reviewed by a second
AI that tried to break it. The first release passed that review; version 0.1.1 added Windows testing and
fixes, and version 0.1.2 adds live Google Fonts verification. This page lists what was run and found, and
what still needs validation.

### At a glance

| What | Result |
|---|---|
| Automated tests | **101**, all passing on Windows with Node.js 24.19.0: 73 document checks, 24 preview checks, 2 font-parser checks and 2 complete line-ending runs. The original 94 passed on Node.js 18, 20 and 22 |
| Windows browsers | **32 checks** in installed Chrome 143.0.7499.41 and Edge 143.0.3650.66: 22 offline preview checks and 10 live online-font/consent/failure checks, with screenshots inspected |
| Final skill ZIP | **59 files**, each verified against the source by SHA-256; correct `project-docs/` root, no tests or PDFs |
| First-release independent review | **7 rounds** by a second AI (OpenAI Codex), which read the code and tried to break it. **Approved** on 2026-10-08 |
| Problems that review found | **9**: 8 medium, 1 low. **All fixed** |
| Planted bugs | **11** deliberate breaks by the builder, then **27** more by the reviewer. The tests caught **all 38** |
| Preview page under attack | **24** hostile preview pages from the reviewer (missing fonts, broken values, crashing inputs). Each was refused with a plain reason or drawn correctly, as it should be |
| Blind dry runs | **2** fresh agents used the skill from start to finish for a made-up home-bakery website. They found about 37 problems, and all were fixed |
| Arabic | The clinic example also exists in Arabic, right to left, read and approved by the owner |
| Skill audit | Static audit of the skill folder: no findings, and no trigger clash with other installed skills |

### The automated tests

Run them yourself from the repository root (Node.js 18 or newer, needed for the tests and to make the plan page):

```bash
node --test
```

- **The documents** (`tests/documents.test.js`): every example, in English and Arabic, is checked against
  its document's headings. Requirement numbers have no gaps, `Changed` lines and open choices (TBDs) have the
  right shape, and the design file matches the look that was picked. Personal and secret data is marked, and
  the security page names every marked column. Every requirement is covered by a plan step, and a step that
  waits for an open choice names a choice that is really open.
- **The preview page** (`tests/preview.test.js`): the page's real scripts run in a stand-in browser. A look
  is shown as ready only if its fonts really load and every colour pair passes the contrast check. Anything
  else is refused, with every reason listed. Every bundled face's declared character coverage is compared
  to its actual font file; unsupported mixed-language text must be refused.
- **Font metadata** (`tests/font-ranges.test.js`): independent known Unicode mappings check the dependency-free
  TTF reader, including missing glyphs and characters beyond the basic multilingual plane.
- **Line endings** (`tests/line-endings.test.js`): all document checks run again against isolated copies
  with LF and CRLF Markdown, including paths containing spaces and Arabic. Git settings and source files
  are left alone.

Every fix from the review left a test behind, so the same bug cannot come back silently.

### Windows verification: 2026-10-09

The final run passed **101 of 101 automated tests**, with no failures, skipped tests or cancellations.

| Environment | Tested version |
|---|---|
| Windows | Build 26100 |
| PowerShell | 5.1.26100.7309 |
| Node.js | 24.19.0 |
| Chrome | 143.0.7499.41 |
| Edge | 143.0.3650.66 |

#### Browser checks

Every case below ran in **both Chrome and Edge**, directly from local files with the browser offline.
All 22 cases returned the expected result, with no uncaught page errors.

| Case | Widths (px) | Expected result | Checks across both browsers |
|---|---|---|---|
| English clinic example | 1280, 390, 320 | `ready`, three looks | 6 |
| Arabic clinic example | 1280, 390, 320 | `ready`, three looks, right to left | 6 |
| Valid 60-character unbroken title | 390 | `ready`, title wraps | 2 |
| Unreadable button text | 390 | `refused`, contrast problem explained | 2 |
| Missing Lora bold file | 390 | `refused`, missing font explained | 2 |
| Preview value accessor throws `null` | 390 | `refused`, clear fix message | 2 |
| Arabic title text assigned to Latin-only fonts | 390 | `refused`, unsupported text explained | 2 |

Screenshots were inspected at desktop and phone widths. The preview's visual rules and contrast
thresholds were kept; the inspected English desktop and Arabic phone screenshots were byte-identical
before and after the font metadata repair.

#### Live Google Fonts checks

Ten additional cases ran in the same Chrome and Edge versions, using an isolated English clinic preview
with **Merriweather** as one look's heading font. Successful cases fetched the real stylesheet from
`fonts.googleapis.com` and a real WOFF2 file from `fonts.gstatic.com`, both with HTTP 200, and the browser
confirmed the font face loaded. Desktop and phone screenshots were inspected. All cases below passed
without uncaught page errors.

| Case | Widths (px) | Expected result | Checks across both browsers |
|---|---|---|---|
| Merriweather listed in `onlineFonts` | 1280, 390 | `ready`, three looks, actual font loaded | 4 |
| Merriweather absent from `onlineFonts` | 390 | `refused`, no external request | 2 |
| Google Fonts stylesheet request blocked | 390 | `refused`, connection/font advice shown | 2 |
| Stylesheet loads, font-file request blocked | 390 | `refused`, connection/font advice shown | 2 |

This verifies one English font family, not every Google Fonts family or language subset. The normal
automated suite remains offline; these live checks do not add a network dependency to `node --test`.

#### Problems found and fixed

| Problem | Evidence before the fix | Fix and verification |
|---|---|---|
| Windows line endings broke the document checks | A fresh checkout with `core.autocrlf=true` passed 51 tests and failed 43 | Normalize Markdown at the read boundary; rerun every document check against both LF and CRLF copies |
| Missing glyphs silently used Windows fallback fonts | A mixed-language title reported `ready` while Segoe UI supplied Arabic letters | Declare actual bundled-font character coverage; both browsers now refuse the unsupported text; the normal Arabic example still passes |
| Reopening an approved choice conflicted with preserving history | An independent continuation test could not consistently update ready SQL, plan blockers and approval stamps | Preserve superseded choices and SQL in marked history, keep one current named TBD, retain checked progress and block affected unchecked work; test reopening and settling again in both languages |
| Manual install and ZIP instructions only covered Unix shells | The original commands used Bash syntax and `zip` | Add PowerShell alternatives; exercise Claude Code and Codex destinations, ZIP creation and overwrite in temporary staging |

The independent continuation result changed only TRD, Data and the existing Plan. All three returned to
Draft, the old SQL stayed intact, and no user approval or completed work was invented.

#### Final checks

- `node --test`: **101 passed, 0 failed**.
- `node tools/font-ranges.js --check`: every bundled font descriptor matches its TTF file.
- Skill metadata and reference links passed validation with an already available YAML parser. The bundled
  Python skill validator could not run because this Python environment does not have PyYAML.
- The final upload ZIP contained all **59 source files**, with matching SHA-256 hashes, under the
  `project-docs/` root. No test files or PDFs were included. No skill was installed into a live agent
  configuration during testing.
- A separate review of the final changes found no remaining substantive issue; `git diff --check` passed.

The browser checks used already installed browsers and cached development tooling. They do not add a
runtime dependency to the installed skill. The final 101-test suite was run on Node.js 24 on Windows;
the expanded suite has not yet been rerun on Node.js 18, 20 or 22, or on macOS.

After replacing bundled fonts, regenerate their metadata with `node tools/font-ranges.js`, then verify it
without writing with `node tools/font-ranges.js --check`. Run `node --test` and inspect the real preview.

### The blind dry runs

Two fresh AI agents, who had never seen the skill's code, played a person with a made-up home-bakery
website and went through all six documents.

- Run 1: 13 rounds, 31 questions. About 20 problems found, all fixed.
- Run 2, after those fixes: 17 rounds, 36 questions, never more than 3 questions a round. 17 problems found,
  all fixed.

### The independent review

Codex reviewed the skill as a stranger would. It read the real code, ran the tests, and built its own broken
copies to see whether the tests noticed. After each round the fixes went back to Codex, and Codex decided
each time whether a finding was really closed. Five findings were reopened at least once. The last one needed
six fixes and was settled by the owner's decision in round 7.

| # | Severity | What Codex found | Fixed by |
|---|---|---|---|
| F01 | Medium | The design file's values could drift from the picked look while every test still passed | Each value is compared exactly to the picked look |
| F02 | Medium | A plan step waiting for an open choice could name a choice that does not exist | A waiting step must use the open choice's exact full name (the owner's decision, after six fixes) |
| F03 | Medium | A missing font was drawn with a stand-in and still reported ready | The preview is ready only when every font really loads, in the right weights, for the real text |
| F04 | Medium | A palette could pass the contrast check yet hide its option letter | The letter is drawn on a tile of the look's own background and checked |
| F05 | Medium | Badly formed look values passed the check, or crashed it | Stricter values. Bad input is refused with a plain reason and never crashes |
| F06 | Low | The examples said they used local fonts that were not there | The examples ship their fonts |
| F07 | Medium | A valid long title broke the layout on a phone | Long words wrap |
| F08 | Medium | The example clinic plans left out patient sign-in and the open choice it waits for | Added, and a test checks it |
| F09 | Medium | Identifying fields were missing from the personal-data map | Added, and a test checks it |

### Remaining validation

Completed checks are recorded above. These gaps remain; a report of a real trial is welcome.

- **Firefox preview behavior:** Firefox was unavailable in this Windows test environment. WebKit,
  Chrome, Edge and the stand-in browser have been checked.
- **A real person completing their own project:** the earlier full dry runs were agent simulations,
  not a new user working on a real project.
- **A complete interactive workflow in Claude in the browser, Codex, Copilot or Cursor:** Codex has been
  checked through one isolated continuation scenario. That does not establish an end-to-end live user
  workflow in any of these tools.
