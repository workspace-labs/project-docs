# 0018. Show the current choice on the page

- Status: Accepted (by the owner, 2026-12-01)
- Date: 2026-12-01

## Context

The reader drew the old Design colour and staff sign-in method when the new choice existed only in
a note. Notes between table rows split the Design palette and the Data table. Counts and drawings
disagreed about a settled service, and a reopened service disappeared. Notes Digest still listed a
settled cost and displayed four AI field labels with their Markdown marks.

## Decision

When the person changes an approved choice in the TRD, Design, Data or Security, write its current
value on the main line or table row and keep the fixed label. Keep the old value in a dated change note
and preserve all earlier notes. For lists and labelled lines, put the note underneath. For tables,
leave a blank line after the whole table and add top-level notes in date order, naming the row in the
old value. Update matching Design ready values. The Data Ready block follows its existing rule.

Draw values and connections from current fields. The reader may consult direct change notes in source
order solely to decide whether a `TBD` is open. A complete settling note closes it, and a change back
to `TBD` opens it again. Keep history visible as text.

## Options considered

- Fixing Design alone would leave Data tables and Security sign-in rules exposed to the same problem.
- Building a history reader would make the page infer values and connections from notes written for people.
- Closing every `TBD` with any history could hide a reopened decision or one whose decision condition changed.

## Consequences

When unsure, the reader keeps the decision open. Existing documents are not updated automatically.

## Earlier decisions

If accepted, this would replace the part of [0004](0004-approved-choices-keep-their-history.md) that
keeps an old approved Design, Data or Security line, and the part of
[0017](0017-read-the-documents-as-drawing-sheets.md) that excludes all use of history by the reader.
The exception applies only to deciding whether a `TBD` is open.
