# 0021. Give the client PRD its own planner and an optional picture

- Date 2026-12-06
- Status Proposed. The owner approved the client paper design on 2026-12-06. The picture contract and implementation are submitted for review.
- Supersedes the PRD portion of ADR 0020. Its Handover decision still applies.

## Context

Clients read and approve the PRD before building begins. The owner chose a separate English and
Arabic planner for that conversation. The original Markdown described each requirement but did
not identify its users or its links to outside services.

## Decision

Keep the existing document command, file protection, local Markdown reader and hashed offline page.
Select the planner only for the PRD. Use four logical parts for the overview, requirements, workflow
and dates, and proof and approval. Measure parts and whole cards in the active browser at the actual
paper width. Continue an unfinished part and allow a following part to use space on the same sheet.
Ordinary historical sections and free lines retain their source order. Credit the studio alongside
the document name on each planner folio, as in the approved reference.

The optional heading is **The picture** or **الصورة**, immediately after the introduction. Write one
product, then named user groups and outside services, in the exact bilingual form in the PRD reference.
Each link has two leading spaces, a dash, the stable requirement number, a colon and a short caption.
A final pair of parentheses holds optional detail. A link can occur in several groups with the same
caption. It still makes one requirement box. Each user supplies a card tag. Each pending service supplies
the waiting state. The author drafts these lines from the person's answers and reads them back.

The drawing accepts one to four user groups, three to eight current requirements and up to three
services. Every group and current requirement needs a link. Captions have finite word and line lengths
for the three lanes. Refuse malformed, conflicting or unplaceable input at its physical source line
before replacing a generated file. Omit the drawing when the section is absent. Only recorded edges
are drawn. Handwritten annotations have no source field.

Use Patrick Hand and Playfair Display Italic in English, Playpen Sans Arabic with Figtree for Latin
text in Arabic, and local Snell Roundhand or Waseem for the month. Dancing Script and Rakkas supply
the offline fallbacks. Bundle only open-font files with their original licences. Derive the month
from fixed tables and the large line of a success card from its author's exact bold phrases.

## Consequences

The Cedar examples can show a pending reminder shared by a patient and an outside service.
Existing PRDs work without migration. Font data increases each standalone HTML file. Compare actual
A4 output at both margins and check every sheet before sharing a PDF.
