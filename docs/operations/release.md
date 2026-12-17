# Making a release

> Status: In use. Steps 1–7 write down what releases 0.1.0–0.2.2 already did. Steps 8–9 (tag and
> GitHub release) were first done for 0.9.0 on 2026-11-20 and are part of every release from then on.

project-docs uses semantic versioning: a fix is `0.2.x`, a new behaviour or document section is `0.x.0`.
Every change after 0.1.0 is a release (see `AGENTS.md`).

## Steps

1. **Run the checks** from the repository root, Node.js 18 or newer:

   ```bash
   node --test
   node tools/font-ranges.js --check
   ```

   All tests pass, none skipped. Note the test count.

2. **Look at the preview** after any change to `assets/preview/`: open it with each example `looks.js` at
   computer and phone width, or on a Mac run `tools/shot-mac.sh <looks.js>`. Both examples must say `ready`.

   **Check the plan page** after any change to `skills/project-docs/scripts/`: run
   `node skills/project-docs/scripts/plan-page.js` on each example's `docs/plan.md`, open the generated Plan for each example and Where I am for the English examples
   (English and Arabic, computer and phone width, with script-free parts, sheets and records). Compare
   Plan print text and page counts against the previous version. Check the README image against the
   independently reviewed pages, and, where Pandoc is
   installed, run `node tools/blocks-vs-pandoc.js 5000` — it must report `0 differ`. Without Pandoc, say
   in `TESTING.md` that the comparison was not rerun.

3. **Bump the version once** in `README.md` (the `Version x.y.z · N tests` line). Update the test count
   there too.

4. **Add a dated `CHANGELOG.md` entry**: `## [x.y.z] - YYYY-MM-DD`, with Added / Fixed and a Verification
   paragraph saying what ran, where, and the test count.

5. **Update `TESTING.md`**: the "Last verified" line, a dated section for this version, and what was *not*
   rerun. Older sections stay as history.

6. **Build the upload zip and check it.**

   macOS or Linux:

   ```bash
   rm -f dist/project-docs.zip && mkdir -p dist
   (cd skills && zip -r -X ../dist/project-docs.zip project-docs -x '*.DS_Store' '*/.page-fill-*')
   ```

   Windows PowerShell:

   ```powershell
   if (Get-ChildItem -LiteralPath '.\skills\project-docs' -Recurse -Force -Filter '.page-fill-*') {
       throw 'The skill folder contains a temporary page-fill copy.'
   }
   New-Item -ItemType Directory -Path '.\dist' -Force | Out-Null
   Compress-Archive -LiteralPath '.\skills\project-docs' -DestinationPath '.\dist\project-docs.zip' -Force
   ```

   The zip has one `project-docs/` root, and no tests, PDFs, `.DS_Store` files or `.page-fill-*` copies. Record its file count
   in `TESTING.md` (75 at 0.2.2). `dist/` is never committed.

7. **Commit and push only on the owner's word.** No path from the owner's computer goes into anything
   published.

8. **Tag the release on the owner's word**: `git tag -a vx.y.z -m "project-docs x.y.z"` on the pushed
   release commit, then push the tag.

9. **Publish a GitHub release on the owner's word** for the tag: the CHANGELOG entry as its notes, with
   the zip from step 6 attached as `project-docs.zip` for Claude app users.

## Rolling back

Decide this before releasing: the rollback point is the previous version.

- **The repository:** revert the release commit; never rewrite published history.
- **A user's install:** reinstall the previous version's `skills/project-docs/` folder, or upload the
  previous release's zip. From 0.9.0 on, the previous version is its tag `vx.y.z` and the zip on its
  GitHub release. Versions before 0.9.0 have no tag: for them it is the commit before the release commit.
- **Users' documents** need nothing: the skill writes plain Markdown, and a stamp or `Changed` line written
  by one version stays valid for the next. A release that changes a heading contract says so in its
  CHANGELOG entry, because older documents will still have the old heading.
