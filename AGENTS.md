# Project development guidelines

## Collaboration

- Two collaborators use Codex. Check open pull requests for overlapping work when accessible. Report anything you cannot verify.
- Never work directly on main. Use the actual default branch if named differently.
- Start each independent task on a dedicated branch from the latest default branch.
- Continue related revisions on the existing branch and PR.
- Never automatically merge a PR, force-push or overwrite someone else’s work. Refer conflicts to DJ.

## Scope

- Limit edits to the requested change. Avoid unrelated refactoring or formatting.
- Preserve existing behavior and design conventions. Prefer small, focused changes.
- Explain necessary architectural changes before implementing them.

## Architecture

- Keep the app compatible with static hosting.
- Get approval before adding server-side runtime requirements or new production dependencies.
- Never expose private API keys or secrets in client-side code.
- Follow existing component and directory conventions.

## Infrastructure

- Modify deployment workflows, hosting configuration or build infrastructure only when explicitly requested.
- Do not deploy to production.

## Completion

- Run applicable tests and build checks. State which checks were skipped and why.
- Verify existing functionality. Summarize changes in plain English.
- Include manual test steps and flag possible conflicts or breaking changes.
- Open or update a PR for review when ready. If unavailable, explain what remains.

## Project checks

- Read [the working agreement](docs/Collaboration.md) for Ezlock and DJ’s responsibilities.
- Run `npm run build:static` and test the built pages using the [README](README.md#verify-a-change). Repeat the build after source edits.
- For changes to shared build code or the historical Worker, also run `npm run build`. Keep account access optional for static users.

## Reference page

Use the Artificer and Barbarian subclass entries in `public/reference.html` as the layout for new subclass rules. College of Creation is another example.

- Add a template whose ID is the subclass name in lowercase with spaces replaced by hyphens, followed by `-rules`. The reference browser renders it inside the subclass’s expandable card.
- Credit the source in a paragraph with a `cite` element, then display each feature directly under a heading in the form `<h4>Feature name · Class level N</h4>`, ordered by unlock level.
- Use paragraphs and lists for feature rules. Use existing responsive table markup for progression tables and stat blocks, and reserve nested expandable sections for supporting material such as a companion stat block.
- Use the site’s own spell references for linked spell names.
