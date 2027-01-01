# Working agreement

## Responsibilities

| Work | Ezlock | DJ |
| --- | --- | --- |
| Product direction, content and copy | Leads | Advises |
| Features, UI experiments and bug fixes | Builds and tests | Builds and tests |
| Review | Confirms the experience | Checks code and integration |
| Architecture and dependencies | Flags needs | Leads |
| Conflicts, merges, security, hosting and releases | Reports problems | Handles |

## One independent change per branch

1. Claim a task and name the screen or files involved. Check the other person’s open pull requests (PRs). If both tasks touch shared code, agree who goes first.
2. Start a fresh Codex task from the latest default branch, called `main` here. Use a short-lived branch. Both people can work in parallel.
3. Build and test only that change. Open one PR targeting main. Summarize the result, checks run and how to try it.
4. Ezlock tries the preview on a phone or computer. Keep revisions in the same chat, branch and PR. Ask DJ for a test build if previews are unavailable.
5. DJ reviews the changes against current main. If another PR landed first, update the branch, reconcile overlaps and rerun checks. Test the two features together even when Git reports no conflict.
6. DJ merges, checks the release and confirms what shipped. Close the task and remove the merged branch and temporary preview. Start the next independent task from the updated main.

A shared repository avoids synchronizing forks. Permanent personal branches drift apart. For this team, temporary previews cover the initial testing need without permanent develop, staging and release branches.

## Branch examples

| Name | Purpose |
| --- | --- |
| main | Stable release candidate |
| feature/dashboard-redesign | Dashboard work |
| feature/user-preferences | New feature |
| fix/mobile-navigation | Bug fix |
| refactor/data-storage | Internal restructuring |
| ops/deployment | Infrastructure |
| experiment/new-interface | Prototype |

Optional personal prefixes include `dj/refactor-storage`, `dj/deployment-pipeline`, `ezlock/dashboard-redesign` and `ezlock/new-calculator`. Pick one convention together.

## Shared GitHub Projects board

| Backlog | Ready | In Progress | Review | Done |
| --- | --- | --- | --- | --- |
| Export PDF | Dark mode | Dashboard (owner) | Navigation | Settings |
| Themes | Search | Storage (DJ) | | |

Example cards only. Give each card an assignee, a plain-language outcome and a PR link once available. “I want users to export their results as a PDF” is enough to start. Keep shared status on GitHub. DJ can keep personal notes in Obsidian.

## Preventing collisions

If Ezlock wants dark mode while DJ reorganizes stylesheets, settle the shared color variables first. Merge that small change, then build the theme from the updated main. Split redesigns, cleanup, bug fixes and new functionality into separate tasks.

For this sheet, coordinate changes to shared state in `public/sheet.js` and styles in `public/folio.css`. A change to `public/reference.html` can also affect the sheet because the build embeds rules in `index.html`. Rebuild and check both pages when changing those rules.
