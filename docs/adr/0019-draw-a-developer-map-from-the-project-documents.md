# 0019. Draw a developer map from the project's documents

- Status: Accepted (by the owner, 2026-12-01)
- Date: 2026-12-01

## Context

A developer starting work needs to see the system, how its data links, the next step,
and the rules and dependencies that affect that step. The owner approved the Developer Map
look on 2026-12-01 for this purpose.

## Decision

Generate an offline HTML map from the project documents and let the developer print it to
A4. Draw only the facts those documents provide. The reader's existing models determine the
system parts and data relationships. Leave out pieces for which the source has no fact.

Use the first step in document order whose Status is `not started`. The Plan supplies the
order and each step's current state. A step already built, checked, or waiting for an open
decision belongs elsewhere on the map. Group blocked steps by the exact choice named in Status.

Show each document's stamp as written. A Draft or unrecognised stamp adds a warning on the
first page so a developer can read the map while the documents are being prepared. Building
still requires the approved documents and the owner's instruction to start.

## Consequences

The map can be refreshed as the source changes. The three parts start on separate sheets,
with more sheets when the content needs room. The Markdown remains the source.
