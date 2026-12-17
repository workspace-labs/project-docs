---
name: project-docs
description: "Use when asked for project documents: a PRD (what and why), an IT document (company IT rules and requests), a TRD (what it is built with), a design brief or DESIGN.md (the look), a data map, a security page, a handover plan, or a step-by-step build plan with tests, UAT and handover. Also a client meeting form for four stages before building and a maintenance record with visit dates, results and client requests after handover. Use to write, update, continue or approve these documents, print an approved PRD, IT document or Handover, plan before building, or answer 'where are we?' with docs/plan.md or docs/maintenance.md. Also to develop, extend or change a project that is already built. It asks first, reads back, and never picks the technology. It prepares documents only. For screen storyboards use frameflow. For process workflows use workflow-project."
---

# project-docs

Ask in small rounds, read back the answers and record approval. After handover, keep the maintenance record.

## The documents, in this order

| # | Document | File | When | Read first |
|---|---|---|---|---|
| 1 | **PRD**: what we build and why | `docs/prd.md` | always | [references/prd.md](references/prd.md), plus [references/develop.md](references/develop.md) for development |
| 2 | **IT document**: what IT must supply and which rules apply | `docs/it.md` | after an approved PRD for a client, or on request for a personal project. The owner answers if there is no IT department. | [references/it.md](references/it.md) |
| 3 | **TRD**: what it is built with | `docs/trd.md` | always, after PRD approval and, when applicable, IT document approval | [references/trd.md](references/trd.md) |
| – | *Offer the app flow* | *(frameflow)* | when it has screens | see below |
| 4 | **Design brief**: the look | `DESIGN.md` (project root) | when it has screens | [references/design.md](references/design.md) |
| 5 | **Data**: what it saves | `docs/data.md` | only if it saves anything | [references/data.md](references/data.md) |
| 6 | **Security**: one page | `docs/security.md` | always (short when simple) | [references/security.md](references/security.md) |
| 7 | **Handover**: after it is built | `docs/handover.md` | when handed to someone, or for a solo owner's requested maintenance record | [references/handover.md](references/handover.md) |
| 8 | **Plan**: small steps, then delivery | `docs/plan.md` | always, last | [references/plan.md](references/plan.md) |

Load **only** the reference file for the document you are writing (its questions and exact headings) and any case reference that applies.

## Start: where are we?

1. If `docs/maintenance.md` exists, read its next dates first. Before anything else, report visits due soon or late
   and by how many calendar days. Due soon means today through the next seven days. Say nothing when neither visit is near.
2. For maintenance, a request after handover, or confirmation that handover took place, read [references/maintenance.md](references/maintenance.md).
   Otherwise, read `docs/`, `DESIGN.md`, `README.md` and existing code. For a new project with no documents, ask
   only "Is it for a client, or for yourself?" (Arabic: «هل المشروع لعميل أم لك شخصيًا؟»). Use any answers already given.
   **For a client:** if the name or idea has yet to be given, ask in one message for the project name and idea. Either can be "not yet".
   Make the form and HTML page with [references/meeting-form.md](references/meeting-form.md). Stage 4 **Stop** ends the work.
   **For yourself:** go straight to the PRD and ask the person directly. Skip the IT document unless they ask for it.
   Read each applicable document's **stamp**. Continue from the **first document that is not approved** or the one the person asks for. The meeting form and maintenance record have no stamp.
   With an older approved TRD, use the IT document when new work needs IT answers or the person asks for it. Existing approvals keep their locks.
3. A document that exists but has no stamp (the person wrote it before): read it, keep everything in it,
   ask only about what is missing under the fixed headings, then stamp it. An **approved** document that
   lacks headings or fixed lines its reference now has (written by an older version of this skill: a PRD
   with no **Who decides** or no `Check:` lines, a TRD with no **Available** line), or that lacks an answer now
   needed inside a line it already has (a service receiving the client's or users' information with no keeps
   and trains answers; a model reading text the operator did not write with no limit on **Decides alone**):
   treat it as the first document that is not approved. Keep every line, its stamp history and its `Changed`
   lines; reuse what another document already answers; ask only for the missing parts, or write `TBD`. Never
   invent an approver, a check or an approval. Then raise the version, set it to `Draft`, and approve it the
   normal way, before writing anything that needs the new parts (the Handover, the delivery steps).
4. A project that already has code: write what you find and mark it `(found in code)`. Ask only about the gaps. Nothing found in code is approved until the person confirms it.
   To **develop** it (a new feature or a change to how it works), read [references/develop.md](references/develop.md) first.
5. A project with a `docs/scope.md`: start the PRD from it. Once `docs/prd.md` exists it is the project's
   scope. Never delete `scope.md`: the person decides what to do with it.
6. **Language:** English by default. For Arabic, use the headings and fixed words from **In Arabic** in each
   reference. File names, code names and `M1`, `M2`… stay as they are.

## The loop: every document, the same way

1. **Gather first.** Take everything the earlier documents already answer, and skip any question they
   already answer. Never ask twice.
2. **Ask at most 3 questions a round.** Give clickable choices when your tool has them (otherwise numbered
   choices), always with "Other: type your own". Put your recommended choice first and say why in one line.
   When there is nothing to build choices from yet (the very first "why"), ask openly instead. Each answer
   can open a sharper follow-up. If an answer is vague ("old phones", "fast") ask what it means; if it
   clashes with an earlier answer, say so and ask which wins. Never guess a fact the person did not give:
   ask, or write `TBD`. "You pick" or "your recommended one" is the person's choice: write it with its
   reason, adding "(on the AI's recommendation)". A **fact about the client** (their languages, brand,
   systems, policies, who does what, or a "not decided") is never "you pick": ask, or write `TBD`.
3. **Read it back** in plain words. For the IT form, follow the reference to draft questions with any confirmed answers.
   Write new answers after they say "yes, that's it". If they correct an answer, ask again and read it back again.
4. **Write the document** with the exact headings from its reference file, then show it.
5. **Approval.** The client approver named in **Who decides** approves the PRD and Handover. Follow Stage 4 for a meeting-form PRD,
   including explicit approval of proposed success checks. Otherwise ask the applicable approver "Approved, or changes?" Client facts require the client's answer or stay `TBD`.
   Run the builder check after every client meeting and again before Plan approval for every project (see the meeting and Plan references).
   - **Approved** → stamp it `Approved` with its date and approver (see the stamp). For the PRD, IT document and Handover, follow **Print after approval** in the reference.
   - **Changes** → a clear change: make exactly that, and also the lines that only exist because of the old
     value (a check that quotes the old number), saying so when you show it. A vague change, or one that
     adds something new or clashes with an earlier answer: ask about it first (same loop: questions,
     read-back), then change it.
     Either way, raise the version and show it again. As many rounds as needed.
6. Go on to the next document in the order. If an answer here needs an **approved** earlier document to
   change (a new outside service, a new column), say which one, and change it there the normal way
   (`Changed` line, new version, approved again).
7. **Plan pages:** open `docs/plan.html` first for new Plan approval. For approved English plans, open `docs/where-i-am.html` first,
   including for "where are we?" Arabic plans use the original `docs/plan.html` board. Refresh the generated pages after every step change. After Plan approval, ask once
   about a PDF and offer the agent instructions once (see [references/plan.md](references/plan.md)). Then **close with a short summary:** the documents written, every open `TBD` with
   what will decide it (a `TBD` with a `Changed` line settling it underneath is closed, not open), and the
   first step to build. If a `TBD` blocks step 1, say so first. For a builder handoff, read
   [references/engineering-handoff.md](references/engineering-handoff.md); this skill still writes documents only.

## The stamp

The line right under each document's title is its stamp, `> v1 · Draft` at first. Nothing else goes on it:

```markdown
# PRD: Clinic Booking
> v2 · Approved 2026-10-08 by the clinic manager
```

- `by <who>` names who approved, by name or job; leave it out only when the person approved their own project.
- In Arabic: `> الإصدار 1 · مسودة` or `> الإصدار 2 · معتمد 2026-10-08 من مدير العيادة`.
- `v1` is the first version shown. Each round of changes after someone has seen it raises the version.
- A changed document is a `Draft` again until it is approved again; ordinary Plan execution progress is
  the exception (see its reference).
- The IT document, TRD, Data, Handover and Plan build **only** on an approved PRD. If the PRD changes, say which later
  documents it affects and offer to update them.

## Locks: approved choices never vanish

Approved lines are **locked**. Only the person can change them. In the TRD, DESIGN.md, Data and Security, put
the current value on the main line or table row and keep any fixed label. For lists and labelled lines, record
the old value in a dated `Changed` line underneath. Keep every earlier `Changed` line as written. For example:
- PostgreSQL, because several clinics now share one database.
  - Changed 2026-11-02: SQLite → PostgreSQL, because several clinics now share one database.

After the whole table, leave one blank line and add dated `Changed` notes as top-level list items in date order.
Never put notes between rows. Name the row in the old value. Update matching Design **Ready values**. Keep
history outside the code. PRD, IT and Handover keep the approved line with its dated `Changed` line underneath. Plan
and the Data Ready block follow their references. After a change, except for ordinary Plan progress, raise the
version and return to `Draft` for fresh approval. If a document has **never been approved**, just edit it.

**Settling a `TBD` in an approved document is a change too:** keep the `TBD` line and add
`  - Changed <date>: TBD → <the choice>, because <reason>.` under it. Then update what waited for it: Data's
ready block once the database is chosen, the Security line that carried the `TBD`, and the Plan steps it
blocked (each the way its reference says). **Reopening** a choice keeps its history and adds
`  - Changed <date>: <the choice> → TBD, because <reason>.`. If it already has a canonical TBD line, keep
that current history and its descriptive name. Otherwise keep the original choice and Changed chain
together in a labelled, collapsed historical `<details data-project-docs-history>` record, then add one
current top-level `- TBD: <what is open>. Decided when <…>.` line outside it (for example, `the database`).
Ask for a missing decision trigger, or write `TBD` for it. Only the current history outside historical
records decides; its latest change wins. Dependent documents wait again; follow their references.

## Between the TRD and the Design: offer the app flow

If the project has screens (an app, a website, a desktop program), look in your list of available skills
for one named `frameflow`:

- **frameflow is installed** → offer once, with a recommended choice and why: draw the app flow for approval first, or
  go straight to Design. Draw first → run frameflow, then come back to Design. Skip → continue to Design.
- **frameflow is not installed** → say once: "The frameflow skill can draw your screens as a storyboard:
  https://github.com/workspace-labs/frameflow". Then go on. Never install it, and never ask again.

No screens → skip the app flow **and** the Design brief, and go on to Data.

## Rules that never bend

- **Never pick the technology yourself.** In the TRD, the person chooses. When they are unsure, show 2 or 3
  options with plain pros, cons and what will be easy or hard to maintain later, recommend one, and let them
  click. "Not sure yet" is written as `TBD`.
- **Only the person checks off a Plan step or maintenance visit.** Record it as waiting for their check when it is ready.
- **Never install anything** and never make a network call. The one exception: the Design preview page
  may load a font online, and only when the person says yes to that font.
- **Never change an existing look or a locked choice** without the person's yes.
- **Touch only the project's documents.** The exceptions are the Plan's marked block in `AGENTS.md` or
  `CLAUDE.md` and the `@AGENTS.md` import in `CLAUDE.md`, each only on a yes to that file.
- **Smart defaults, the person decides.** Always suggest the best way and say why. The person can always
  say "no, do it my way". Only real limits cannot be overruled, and you explain them plainly.

## The three-step chain

For a whole project: **1. project-docs** writes the documents. **2. software-engineering-build-standard** handles engineering.
Start a Plan step only when every document the step needs is Approved, no open `TBD` blocks the step, and the owner has said to build.
Otherwise name what is missing and build nothing. **3. checkflow** checks the build before deployment and handover.
After Plan approval, name step 2. If a skill in the chain is missing, say so and ask how to continue.

## Files

| File | What it is |
|---|---|
| `references/prd.md` … `references/plan.md`, including [`references/it.md`](references/it.md) · [`references/develop.md`](references/develop.md) | questions and exact headings for each document, plus the guide to developing a built project |
| `references/meeting-form.md` | the client meeting form, its four stages and how its answers start the PRD |
| `assets/preview/` | the Design preview page: shows 2 or 3 looks side by side, checks contrast, fonts inside |
| `scripts/plan-page.js` · `scripts/meeting-page.js` · `scripts/doc-page.js` | make the Plan page and, for English plans, Where I am (with `scripts/markdown-blocks.js`), the printable and editable meeting form, and the printable PRD, IT document and Handover. Run `doc-page.js docs/it.md --form` for the printable questions in `docs/it-form.html`. (Node.js, no packages) |
| `scripts/read-page.js` · `scripts/developer-map.js` | make the Drawing Sheets (`docs/read.html`) and the A4 Developer Map (`docs/developer-map.html`), with Draft warnings on the map. The Plan’s agent rules fill `AGENTS.md` from approved documents, with permission. |
| `examples/` | `cedar-clinic/`: a filled meeting form, its HTML page, eight documents and a maintenance record · `cedar-clinic-ar/`: the documents and record in Arabic · `study-timer/`: a small personal project · `notes-digest/`: a terminal tool with an AI part |
