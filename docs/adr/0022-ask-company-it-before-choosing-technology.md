# 0022. Ask company IT before choosing technology

- Date 2026-12-10
- Status Proposed. The owner approved the document and its name on 2026-12-10. The implementation is submitted for review.

## Context

Company IT may control the tools, browsers, hosting, access and approvals a project needs. Finding
out after choosing the technology can leave the project waiting for access or needing a different
way to run.

## Decision

Use the **IT document** (`docs/it.md`, «وثيقة تقنية المعلومات») between the approved PRD and the
TRD on client projects. Company IT supplies answers. The owner answers if there is no IT department.
Start with the approved PRD and any filled meeting form. Use only the relevant lines from the
16 groups, starting with tools, and include further questions only when the project needs them.
Track each request in one table, with its owner, dates and status.

Record Tools, Browser, Database, HTTPS, Docker and Servers answers as limits in the TRD's existing
headings, before the person chooses the technology. The existing TRD headings cover these limits.
Carry the exact staff browser into the Plan's checks, the deployment and operating answers into
Handover, and the relevant protection answers into Security.

Use the Handover layout from [0020](0020-print-prd-and-handover-in-the-approved-look.md) for the
IT document's offline English and Arabic A4 pages. Keep the typography, grid, page numbering
and place the same WorkSpace Labs credit at the foot of the last sheet.

## Consequences

The developer sees real technical limits before committing to a technology. IT can answer a short
set of relevant questions and see which requests are outstanding. The Markdown is authoritative
and the printable page can be generated again after approval.
