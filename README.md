# project-docs

![A client meeting form on top of the PRD, TRD, Design, Data, Security, Handover and Build plan, each stamped Approved with a date](media/project-docs-hero-v6.jpg)

**Write your project documents before building and keep a maintenance record after handover.**

An agent skill that asks about your project in small click rounds, reads it back in plain words, and writes
up to eight planning documents in order, from the first client meeting to the handover. The AI **never picks the
technology by itself**: you choose, or it is written down as an honest "TBD". Each planning document is
approved with a date. The builder starts a step when the documents it needs are Approved, the decisions
it needs are settled, and the owner says to build. After handover the skill records visit dates, check
results and client requests.

The skill is the folder [`skills/project-docs/`](skills/project-docs/): its instructions,
[`SKILL.md`](skills/project-docs/SKILL.md), one reference file per document, a preview page for picking
the look, and scripts for the meeting, Plan, reader and printable document pages. **Nothing to install**
to write or read the documents or to open the pages. Generating these pages uses Node.js 18 or newer.
The Markdown files remain usable on their own.

**Version 0.26.2** · 729 tests (4 symlink checks separated in this version) · scope and platform results are recorded in [how it was tested](TESTING.md).

---

## What you get

In your project:

| File | What it is | When |
|---|---|---|
| `docs/prd.md` | **PRD**: what it is, why, who it's for, what it must do, what it will NOT do, how we know it worked | always |
| `docs/prd.html` | **Printable PRD** in English or right-to-left Arabic | after PRD approval |
| `docs/it.md` | **IT document**: what the developer needs from the client's IT, the rules the project must follow, and which requests are still open | after an approved client PRD and before the TRD |
| `docs/it-form.html` | **Printable questions for IT** in English or right-to-left Arabic | after choosing the questions and before IT replies |
| `docs/it.html` | **Printable IT document** in teal, in English or right-to-left Arabic | after IT document approval |
| `docs/trd.md` | **TRD**: what it is built with, what its AI part may decide alone and what a person approves, what it costs to run and who pays, the rules it follows, how the code is written, where the code is kept, and why each choice | always |
| `DESIGN.md` | **The look**: colors, fonts, shapes, pieces, must-have rules and ready values every AI copies | when it has screens |
| `docs/data.md` | **Data**: every table and column, with personal 🔒 and secret 🔐 data marked | when it saves anything |
| `docs/security.md` | **Security**: who gets in, how it's protected, secrets, personal data, outside services, what to do if something goes wrong | always (short when simple) |
| `docs/handover.md` | **Handover**: what is handed over (and who owns the code), who receives it, how it is announced, the first weeks after go-live, who runs it and who pays for it from then on, the agreed maintenance rule, how it is retired | for a handover, or when needed for a solo owner's requested maintenance record |
| `docs/handover.html` | **Printable Handover** in English or right-to-left Arabic | after Handover approval |
| `docs/plan.md` | **The plan**: small steps you can see work, each with its check | always |
| `docs/plan.html` | **The plan page**: the plan as a board (Done · Waiting for your check · Next · Waiting for a decision) with "You are here"; every card opens to its plan, what was built and your decisions. Kept current after every step, opened when you ask "where are we?", and it works on a phone | always, made by a script (needs Node.js) |
| `docs/maintenance.md` | **Maintenance record** with the next light and full visit dates, the results reported by whoever ran the checks, and client requests | at handover or the first maintenance request, with an approved Handover |

For a new client project, give the name and idea if you have them. The skill writes them into the
**client meeting form** and recommends where to start. Use the printable and editable HTML page or
the Markdown form. The client confirms or corrects the prefill. Discovery follows four stages over
as many meetings as needed. After each meeting, the skill checks what a builder would still have to
guess and carries those questions forward. The scope decision has its own meeting after the PRD draft.
For a project of your own, start with a short PRD conversation.

Each planning document carries a stamp under its title, starting with `> v1 · Draft` and showing a dated
approval such as `> v2 · Approved 2026-10-08`.

The same documents carry the detail a project actually needs: outside-service responses and failures
in the TRD; required/unique fields and removal rules in Data; brief threat scenarios, encrypted
connections and applicable audit records in Security. Existing Plan steps carry restore checks for
irreplaceable data, README instructions for another user, release/rollback checks when distributed,
and an owner-supplied notice before collecting personal data. A tiny offline tool keeps its short
None lines. These add no planning document or approval stage.

## How it works

1. **It reads what you already have** and continues from the first document that isn't approved. In a
   project that already has code, it writes what it finds as "found in code" and asks only about the gaps.
   For a development, it confirms how the project works today, checks the health of its code, and
   records your decisions on gaps and findings before planning the change. The plan checks what
   must keep working before and after the change.
2. **It asks 2 or 3 questions a round**, with click choices and its recommended pick, never a wall of
   questions. Later documents reuse earlier answers: it never asks twice.
3. **It reads it back** and writes nothing until you say "yes, that's it".
4. **The named client approver** approves the PRD, its proposed success checks and the Handover.
   You can approve the technical documents or the documents for your own project. Each round of changes is a new version.
5. **Locked choices stay visible.** In the TRD, DESIGN.md, Data and Security, the current choice goes on the
   main line or table row. The old choice goes in a dated `Changed` note below the line or after the whole
   table. Matching Design ready values change too. PRD, IT and Handover keep the approved line with the note
   below it. The Plan follows its own rules.
6. **The look is picked by eye**: a preview page shows 2 or 3 looks side by side, filled with your project's
   own words. Every look has passed a readability check before you see it.
7. **The plan is ticked by you.** The AI marks a step "waiting for your check" with what it ran; only you
   mark it checked.

English by default; **Arabic** turns every document, and the preview, right to left.

After approval of the PRD, IT document or Handover, the skill makes a self-contained HTML page and
offers an A4 PDF. A PRD uses a planner layout and can show a picture of the people and services linked
to its requirements. Development marks appear as small tags on requirement cards, beside the
requirement and its check. Long workflow and risk sections in a marked development PRD can continue
on the next sheet at an item boundary, with their labels repeated. Bold phrases can highlight a success
measure. The IT document uses a teal layout with an optional summary, answer tables and request
tracking. Handover includes the maintenance terms.

Before IT answers, run `node "<this skill's folder>/scripts/doc-page.js" docs/it.md --form` from the
project folder. The printable form contains the questions selected for the project, with any confirmed
answers already filled in for IT to check. See [how to make and print the pages](skills/project-docs/references/doc-page.md).

Before Plan approval, the skill shows what the builder would still have to guess and where each answer
or open choice belongs. Open `docs/read.html` to read the developer's documents (TRD, Design, Data, Security) as Drawing Sheets, with diagrams,
tables and open decisions drawn from the current fields. A change note appears beside its item as written. After Plan approval, the skill offers to fill the
agent rules in `AGENTS.md` with approved commands, coding conventions, design values and protection
rules. It asks before editing that file or adding its import to `CLAUDE.md`.

Run `node scripts/developer-map.js <project folder>` from the skill folder to make `docs/developer-map.html` for A4 printing, with each source document's stamp and a warning for Drafts.

If the [frameflow](https://github.com/workspace-labs/frameflow) skill is installed, project-docs offers it
once between the TRD and the look, to draw the app's screens as a storyboard.

## After the handover

Agree the light and full visit schedule, the serious security fix deadline and who gets each visit's
results with the client in the Handover. The separate maintenance record keeps dates and history
without an approval stamp. For a project of your own, ask for a record when you want one. It still needs
an approved Handover. When you open the project, the skill tells you if either visit is due soon
or late. It records the results from whoever ran the checks, updates the visit dates and gives you
the next date for your calendar. Only you mark a visit checked.

For a new client request, the skill refers to the approved PRD when it records a fault, a change or
routine upkeep. A change needs a new approved PRD version before building starts.

## Install

The skill needs nothing but your AI tool. The preview page needs only a browser.

**Claude Code, Codex and other agents**, in one line:

```bash
npx skills add workspace-labs/project-docs -g
```

Or by hand, for Claude Code on macOS or Linux:

```bash
git clone https://github.com/workspace-labs/project-docs.git
mkdir -p ~/.claude/skills
cp -R project-docs/skills/project-docs ~/.claude/skills/
```

On Windows, use PowerShell (choose your agent's destination):

```powershell
git clone https://github.com/workspace-labs/project-docs.git
# Claude Code:
$skillsDir = Join-Path $env:USERPROFILE '.claude\skills'
# For Codex, use this destination instead:
# $skillsDir = Join-Path $env:USERPROFILE '.codex\skills'
New-Item -ItemType Directory -Path $skillsDir -Force | Out-Null
Copy-Item -LiteralPath '.\project-docs\skills\project-docs' -Destination $skillsDir -Recurse
```

**Claude app (chat and Cowork)**: make the zip, then upload it in **Customize → Skills**.

On macOS or Linux:

```bash
cd project-docs
rm -f dist/project-docs.zip && mkdir -p dist
(cd skills && zip -r -X ../dist/project-docs.zip project-docs -x '*.DS_Store' '*/.page-fill-*')
```

On Windows, in PowerShell:

```powershell
Set-Location project-docs
if (Get-ChildItem -LiteralPath '.\skills\project-docs' -Recurse -Force -Filter '.page-fill-*') {
    throw 'The skill folder contains a temporary page-fill copy.'
}
New-Item -ItemType Directory -Path '.\dist' -Force | Out-Null
Compress-Archive -LiteralPath '.\skills\project-docs' -DestinationPath '.\dist\project-docs.zip' -Force
```

**GitHub Copilot, Cursor and ChatGPT**: where your tool supports agent skills, install the same folder.

Then start a fresh session and say what you want to build: "Let's write the project docs for my bakery
website before we build it."

## See an example

[`skills/project-docs/examples/cedar-clinic/`](skills/project-docs/examples/cedar-clinic/) holds a filled
meeting form, its generated HTML page and all eight planning documents for a made-up clinic booking website, and
[`cedar-clinic-ar/`](skills/project-docs/examples/cedar-clinic-ar/) the documents in Arabic. Both include
printable PRD, IT document, IT questions and Handover pages and a fictional maintenance record.
[`study-timer/`](skills/project-docs/examples/study-timer/) shows a tiny offline tool: it saves nothing and one
student builds it for themselves, so it has no data document, no handover and no delivery steps, and its security page is short, with "None" wherever nothing applies.
[`notes-digest/`](skills/project-docs/examples/notes-digest/) shows a small product that uses an AI model: what the AI
may decide alone, what a person approves, what happens when it is wrong, the examples it is checked by, and what the model costs each month.

To make or refresh your own Drawing Sheets, run `node /path/to/skill/scripts/read-page.js <project-folder>`,
using the installed skill's script path. Omit the project folder to use the current directory.
Open the resulting `docs/read.html` in a browser for the full text. Printing gives one A4 landscape overview per document. The [Cedar Clinic example](skills/project-docs/examples/cedar-clinic/docs/read.html)
includes a generated copy.

To see the look preview without an agent, copy
[`skills/project-docs/assets/preview/`](skills/project-docs/assets/preview/) somewhere, put an example's
`docs/design-preview/looks.js` next to `preview.html`, and open `preview.html` in a browser.

## Pass approved documents to a builder

The optional [engineering handoff](skills/project-docs/references/engineering-handoff.md) carries the
same approved choices, PRD IDs, current Plan checks and open decisions forward. Applicable engineering
tasks and their expected evidence stay in that Plan. Unchanged choices keep their approval; a summary
does not create another required document or approval round. A separately authorized builder can use
`software-engineering-build-standard` when available. `project-docs` continues to write documents only;
the builder/reviewer supplies execution evidence, and only you mark a step checked.

## How it was tested

The original 94 tests passed on Node.js 18, 20 and 22. Windows testing added regressions for line endings
and font coverage, plus offline Chrome and Edge checks of the English and Arabic previews. The earlier
release also caught 38 planted bugs, completed two blind dry runs, and passed 7 rounds of independent
review. The current test count, full record and remaining limits are in [`TESTING.md`](TESTING.md).

## Limits

- 2 or 3 looks in the preview; 6 fonts are inside it (Plus Jakarta Sans, Instrument Sans, Bricolage
  Grotesque, Lora, Crimson Pro, Noto Naskh Arabic). Another font is loaded online only when you say yes.
- English and Arabic.
- It writes documents, not code: the only code it writes is the ready values in `DESIGN.md` and the ready
  tables in `docs/data.md`.

## Project map

| Where | What lives there |
|---|---|
| [`skills/project-docs/`](skills/project-docs/) | the skill itself: `SKILL.md`, `references/`, `assets/`, the page generators, and `examples/` |
| [`tests/`](tests/) | automated package checks (`node --test`): documents, meeting, Plan and reader pages, preview, font coverage, line endings, reference integrity; separate [live behavior contracts](tests/behavioral-cases.md) |
| [`tools/`](tools/) | builder-only helpers: font coverage (`font-ranges.js`) and Mac screenshots (`shot-mac.sh`) |
| [`docs/`](docs/) | scope, decisions ([`adr/`](docs/adr/)), [architecture](docs/architecture/overview.md), [release steps](docs/operations/release.md), [security](docs/security.md), [risks and debt](docs/risks-and-debt.md) |
| [`media/`](media/) | the picture at the top of this page |

There is no server, database or settings file: the skill needs no configuration.

## Working on project-docs

See [`AGENTS.md`](AGENTS.md). Run `node --test` with Node.js 18 or newer, the same requirement as the meeting, Plan and reader page generators.

## Licence

MIT, see [`LICENSE`](LICENSE). The fonts keep their SIL Open Font License; see [`CREDITS.md`](CREDITS.md).
