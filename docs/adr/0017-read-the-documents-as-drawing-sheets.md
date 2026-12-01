# 0017. Read the documents as Drawing Sheets

- Status: Superseded in part by [0018](0018-show-the-current-choice-on-the-page.md) (the reader may read direct
  change notes only to decide whether a `TBD` is open). Originally accepted by the owner on 2026-11-29
- Date: 2026-11-28

## Context

The seven planning documents carry decisions a builder can follow. A person reading the TRD also
wants to see how the parts connect, what each choice costs and which decisions still need an answer.
The reader in 0.10.0 used the owner's private Pearl design. The owner withdrew it in 0.11.0, as
recorded in [0012](0012-the-documents-are-read-on-a-generated-reader-page.md).
On 2026-11-28 the owner approved the white Drawing Sheet look for everyone using the public skill.

## Decision

Generate one offline `docs/read.html` from the developer's documents present (TRD, Design, Data, Security);
the client's documents (PRD, Handover, Plan) keep their own look. When `AGENTS.md` holds the marked
project-docs block, it gets an Agent rules sheet too. Give each document its
own sheet with a title block, facts from the source and links to the other sheets. The Markdown
remains the source. Draw a diagram when the document identifies its parts and connections. Keep the
written details available, including when a diagram cannot be drawn.

The reader shows change history as text beside its field and never applies it. The writer keeps the main
line current (references/trd.md), so the reader draws the main line; a `TBD` settled in place is closed and not drawn.
Draw from the plain fields. List each written `TBD` and its decision condition. Use **Where it lives**
for the enclosure and **Model** for the model box. An item with a change note stays in text.
Use **Each month** and its `not counted:` list for costs. Draw shares when the included amounts
reconcile in the same currency and period. Use active Ready constraints and **How the sheets link**
for data relationships. English and Arabic follow the same rules. Source table cells keep the
characters and spacing returned by the table reader on screen and paper.

Free sentences stay on screen word for word. Only the documented forms determine a drawing,
count or total. When those forms conflict, show the source words and withhold the affected claim.

Use fragment links and CSS `:target` so a reader can open a specific sheet and a phone can show one
document at a time. A single file travels with all its sheets. It needs no JavaScript, so navigation
also works in an iPhone file preview with scripts disabled. Print one A4 landscape overview per document. Leave out entries that do not fit whole, give their count and point to the complete HTML sheet and Markdown source.

## Consequences

A person can switch from a requirement to its design, data or implementation notes without opening
another file. Refresh the generated page after changing the Markdown. An existing file at the same
path must be identifiable as generated before it can be refreshed.
