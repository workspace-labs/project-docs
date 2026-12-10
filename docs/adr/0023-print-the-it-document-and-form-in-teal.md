# 0023. Print the IT document and form in teal

- Date 2026-12-10
- Status Proposed. The owner approved public use of the teal design for the IT document on 2026-12-10. The implementation is submitted for review.
- Supersedes the IT print decision in [0022](0022-ask-company-it-before-choosing-technology.md).

## Context

The IT document first printed in the Handover layout. The owner approved a teal edition of the
WorkSpace Labs document design for public use in the project's IT pages. IT also needs the chosen
questions before the completed document is ready for approval.

## Decision

Print the IT document and its question form in the approved teal layout. The IT pages use
Plus Jakarta Sans for English and Alexandria for Arabic with their bundled SIL Open Font Licenses.
Keep the first-sheet mast, flowing question tables, explicit page numbers and final-sheet credit
in both languages. The PRD, Handover, Plan, meeting form, Drawing Sheets and Developer Map retain
their own layouts.

Generate `docs/it.html` and `docs/it-form.html` from the same `docs/it.md`. Keep the existing
command for the approved IT document and add `--form` for the earlier question form. A Draft
can contain an unanswered question. The form offers a writing box for that question and prints
confirmed answers for IT to check. The generator applies the same file protection to both
outputs and embeds everything needed to open them offline.

## Consequences

IT receives only the questions selected for the project. The replies return to the original
Markdown document for read-back and approval. Both outputs can be regenerated without a
second source or another approval stage.
