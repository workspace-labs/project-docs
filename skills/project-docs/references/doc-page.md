# Print the PRD, IT document, IT form or Handover

From the project folder, run the matching command with Node.js 18 or newer.

```sh
node "<this skill's folder>/scripts/doc-page.js" docs/prd.md
node "<this skill's folder>/scripts/doc-page.js" docs/it.md
node "<this skill's folder>/scripts/doc-page.js" docs/it.md --form
node "<this skill's folder>/scripts/doc-page.js" docs/handover.md
```

This makes the corresponding `docs/prd.html`, `docs/it.html` or `docs/handover.html` beside its Markdown
source. Each page opens offline with its fonts inside. The PRD uses a white planner layout with a version
and month at the top of each part, requirement cards and their checks, the before-and-after workflow, date rows and
success cards. The optional picture connects users and outside services to numbered requirements.
Its links supply the cards' tags. An approved stamp supplies the Approval block. A Draft keeps its
stamp. The [PRD form](prd.md) describes the exact picture lines, bold phrases and dated entries.

The IT document prints in teal with approval facts, the optional **At a glance** summary, question
and answer tables, request tracking, open items and approval lines. After choosing the questions, use
`--form` with `docs/it.md` to make `docs/it-form.html` for IT to answer. The form prints the chosen questions
with empty answer boxes or the answers already recorded, plus space for tracking, notes and signatures.
The generator protects existing files that it did not make.

The Handover keeps its maintenance table. The approved pages keep `Changed` notes and unresolved
`TBD` lines. Arabic runs right to left. Refresh an approved page from the Markdown after a new approval.
If Node.js or command execution is unavailable, tell the person and give them the Markdown.

If the person wants a PDF, open the page in Chrome or Safari and use **Print → Save as PDF**. Use A4
portrait, 100% scale and the page's margins. Enable backgrounds and turn off the browser's headers
and footers. The page supplies its own document name and page numbers. Save beside the source as
`docs/prd.pdf`, `docs/it.pdf`, `docs/it-form.pdf` or `docs/handover.pdf`.

Before sharing the PDF, look at all pages side by side. Check that no page is more than a quarter empty
except the last, each heading shares a page with the start of its content, and table rows stay whole.
Check the page number and document name on every sheet. The PRD has a small credit on each sheet.
Handover carries its credit at the foot of the final sheet. The IT pages use the WorkSpace Labs mast
on the first sheet and its small credit at the end of the final sheet. On the form's last sheet, check
that the tracking rows and writing lines use the available space and the signatures share it with the
form. Check that every requirement card and date row stays whole. Name any failing page numbers and
what failed before handing over the PDF. If you cannot inspect a PDF, say which checks are still needed.
