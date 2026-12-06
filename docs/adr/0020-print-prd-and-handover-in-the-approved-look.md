# 0020. Print PRD and Handover in the approved project-document look

- Status: Accepted (by the owner, 2026-12-04)
- Date: 2026-12-04
- PRD design superseded by [0021](0021-client-prd-planner.md) on 2026-12-06. The Handover decision remains in force.

## Context

People need an A4 PDF they can share once the PRD or Handover is approved. The owner approved public
use of the existing project-document look for these two documents on 2026-12-04.

## Decision

Use the approved typography, colour, headings, tables, spacing and page furniture for the printable
PRD and Handover, with a small credit at the bottom of the last sheet. Generate standalone HTML from
each Markdown document. Keep the source's headings, words, stamp and history. Read the fixed forms
for stamps, changes and unresolved items. English flows left to right and Arabic right to left.

Bundle the fonts with their licences so the pages can be generated, opened and printed offline.
Offer a PDF after approval and check the printed sheets before handing it over. The Markdown stays
the source of the approved content.

## Consequences

One generator and stylesheet serve both documents. The layout must work with long content across
multiple A4 sheets. Browser printing determines the page boundaries, so the final PDF is checked
at the settings used to print it.
