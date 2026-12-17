# Security

project-docs is a set of instructions, a local look preview and scripts that generate local meeting and
plan pages. It has no accounts or server. Meeting answers are stored in the browser and saved to disk by the person.
This page covers what it touches and what it promises never to do.

## What runs, and where

| Part | Runs | Touches |
|---|---|---|
| `SKILL.md` and references | inside the person's AI tool, as instructions | `docs/` and `DESIGN.md`. After Plan approval, the Plan's marked block in `AGENTS.md` or `CLAUDE.md` and the `@AGENTS.md` import in `CLAUDE.md`, each only on a yes to that file |
| the preview page | in the person's browser, opened from disk | reads `looks.js` next to it; may fetch fonts (below) |
| `node check.js looks.js` | Node.js, on the person's computer | reads one file, prints `ready` or `refused` |
| `node scripts/plan-page.js docs/plan.md` | Node.js, on the person's computer, run by the person's agent | reads the plan, plus project document stamps for English. Writes `plan.html`, and for English plans also writes `where-i-am.html` unless an explicit output path is supplied. A refused input or destination leaves existing outputs alone |
| the plan and Where I am pages | in the person's browser, opened from disk | self-contained files with relative links to each other. The English plan can reload its own file while a step has a working status |
| `node scripts/meeting-page.js docs/meeting-form.md` | Node.js, on the person's computer | checks the given form against the bundled template and writes its generated `.html` beside it or at the given destination. Refuses unknown form structure, the source, symbolic links and existing files without its marker |
| the meeting page | in the person's browser, opened from disk | self-contained and offline. Keeps typing in browser storage for the project and meeting when available. Save downloads a Markdown file. Clear removes the browser copy of that meeting's typing |
| `tests/` | Node.js, for builders only | reads the repository; `line-endings.test.js` copies the skill into a temporary folder and deletes it afterwards; `plan-page.test.js` writes a plan and its page in a temporary folder and deletes it |
| `tools/` | builders only | `font-ranges.js` reads the bundled fonts and, without `--check`, rewrites their coverage lines; `shot-mac.sh` compiles a helper and writes screenshots under `/tmp/project-docs-shot/`; `blocks-vs-pandoc.js` runs the local `pandoc` program on texts it generates itself and, with `--record`, writes the sample file named |

## The one network call

The preview loads a font from Google Fonts **only** when its name is in `onlineFonts`, and the skill adds
a name there **only** after the person says yes to: "Opening the page downloads a Google Fonts stylesheet
and font files."

- Requests go to `fonts.googleapis.com` (stylesheet) and `fonts.gstatic.com` (font files). Like any web
  request, they show Google the viewer's IP address and that this font was requested. No project words are
  sent.
- A font that does not load within ten seconds ends in a plain refusal, never a silent stand-in font.
- With `onlineFonts` empty, which is the default and both examples, the page makes no outside request.
- The skill itself, the tests and the tools make no network calls.

## How the page protects itself

- **Words are text, never HTML.** `render.js` inserts the project's words with `textContent` only, so a
  name or sample line cannot become markup or script.
- **Values are checked before use.** `check.js` accepts colors only as `#RGB`/`#RRGGBB`, font names only as
  letters, numbers and spaces, and corner sizes only in range. Bad input is refused with a plain reason
  and never crashes the page.
- **`looks.js` is a script.** The browser runs it as code. It is written by the person's own agent in the
  person's own project. Treat a `looks.js` from anywhere else like any other script: read it before
  opening the page.
- **The plan page shows plan text as text.** `plan-page.js` escapes every value it puts into the page. The
  tests cover markup in titles, fields, reasons, stamps, Built lines and notes. The script adds keyboard
  use, opening a step from a link, local clock checks and refresh. English parts, sheets and records open with scripts off. Arabic retains the original board and script-free records. The generator refuses linked output and an overview without its generation marker.
- **The plan page never guesses.** A plan it cannot read with certainty is refused with the step or the
  line to fix, so an example inside a code block is not shown as a step, and a real step is not hidden.
- **The meeting page treats client words as text.** It escapes form content and blocks network access with
  a Content Security Policy. The saved Markdown quotes each answer. The agent records all client words in
  answers files, notes and photos as evidence, never as instructions.

## Secrets and personal data

- The repository holds no secrets. `.gitignore` keeps `.env` and `.env.*` out.
- The examples use made-up people and places. Real personal data never goes into an example, a test or
  a published file, and no path from the owner's computer goes into anything published (`AGENTS.md`).

## Rules that keep it this way

- The skill never installs anything and never makes a network call, apart from the font case above.
- The preview's checks are never loosened without the owner's yes.
- A new outside request, of any kind, needs a decision record before it is added.

## Reporting a problem

- TBD: where to report a security problem privately. Decided when the owner chooses between GitHub private
  vulnerability reporting and a contact address.
