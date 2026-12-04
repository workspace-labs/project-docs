# Print the PRD or Handover

From the project folder, run the matching command with Node.js 18 or newer.

```sh
node "<this skill's folder>/scripts/doc-page.js" docs/prd.md
node "<this skill's folder>/scripts/doc-page.js" docs/handover.md
```

This makes `docs/prd.html` or `docs/handover.html` beside its Markdown source. Each page opens offline
with its fonts inside. The title names the document, with the project on its own line. The section
headings, words, stamp, `Changed` notes and `TBD` lines come from the source. The PRD shows the
before-and-after workflow side by side and puts each fixed requirement with its check. The Handover
puts fixed maintenance fields in a table. Arabic runs right to left. Refresh the page from the
Markdown after a new approval. If Node.js or command execution is unavailable, tell the person
and give them the Markdown.

If the person wants a PDF, open the page in Chrome or Safari and use **Print → Save as PDF**. Use A4
portrait, 100% scale and the page's margins. Enable backgrounds and turn off the browser's headers
and footers. The page supplies its own document name and page numbers. Save beside the source as
`docs/prd.pdf` or `docs/handover.pdf`.

Before sharing the PDF, look at all pages side by side. Check that no page is more than a quarter empty
except the last, each heading shares a page with the start of its content, and table rows stay whole.
Check that the small footer credit appears once, at the bottom of the last page. Name any failing page
numbers and what failed before handing over the PDF. If you cannot inspect a PDF, say which checks are
still needed.
