# 0024. Show progress and dependencies in the plan pages

- Status: Accepted
- Decided by: the owner approved the look on 2026-12-17, limited it to English plans the same day, and accepted the result with the release
- Date: 2026-12-17
- Supersedes: the English four-column screen layout in [ADR 0010](0010-the-plan-is-shown-as-a-generated-html-board.md)

## Context

A status column shows which steps are waiting, but cannot show what one step needs from another.
The owner approved a hand-drawn dependency map and a separate view of the project's current position.

## Decision

For English plans, generate `docs/plan.html` and `docs/where-i-am.html` from the same plan. Read only the header stamp in
each supported project document to report its state. Draw only declared dependencies and keep every
declared reason in the step records. Use sheets for long plans and inline dependency lists on smaller
screens. Keep CommonMark block reading, radio-and-label navigation and the existing printed Plan.

Use the working step as the current position. Keep its timestamps visible, and use a browser clock
check for the animated line and a periodic refresh while the status is working.

## Consequences

Older English plans still generate both pages. Arabic plans retain the 0.26.2 format and generate
only the original board. Unwritten dependencies stay unwritten. The English pages use bundled fonts and generated artwork, run offline and need no additional packages. When a destination is
refused, the pair is left alone. Rerunning from the Markdown repairs an interrupted replacement.
