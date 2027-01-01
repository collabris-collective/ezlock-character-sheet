# Set up the project with DJ

Keep using your own Codex account. You decide what to build and try it out. DJ reviews the code, combines changes and publishes the site.

## 1. Confirm shared access

Open [the shared repository](https://github.com/collabris-collective/ezlock-character-sheet) using your own GitHub account. DJ needs admin access to manage settings. Ezlock needs Write access to push task branches. If you can only read the project, ask DJ to check your role under Settings → Collaborators and teams.

## 2. Show DJ where you left off

Send DJ the GitHub project link, any unfinished work and a short note about what already works. If your newest changes are only in a Codex chat, tell him before starting another task. Keep that chat open.

## 3. Check that Codex sees the same project

In Codex, select the project you just shared. Start a fresh chat and paste the check below. If the project name or branch looks wrong, send DJ the response before making changes.

**COPY INTO CODEX    /    CHECK ONLY**

> Without editing anything, tell me which GitHub repository I’m working in, what its default branch is and whether you can see any unfinished changes here. Tell me what you can’t verify.

## 4. Protect the shared version with DJ

The shared version is called main in this guide. If Codex reports another default branch, use that name instead. DJ handles the following settings if the repository plan supports them. Both collaborators should use PRs even if GitHub cannot enforce the rule.

GitHub > Settings > Branches > Add classic branch protection rule. Enter main as the branch name pattern. Turn on “Require a pull request before merging” and “Do not allow bypassing the above settings.” Leave required approvals off and click Create.

**If the option is missing or a rule already exists, leave it as is and let DJ know.**

[Branch protection help](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)

# From idea to review

A branch is a separate copy of your work. A pull request (PR) lets DJ review that copy before adding it to the shared version. Leave the Merge button to DJ.

## 1. Claim one change

Tell DJ which screen you’re working on, or claim the task on your shared board. If he’s editing the same area, agree who goes first. Start a fresh Codex task for each new idea.

**COPY INTO CODEX    /    REPLACE THE TEXT IN BRACKETS**

> I want [what should happen and where]. Start a new branch from the latest default branch. Follow AGENTS.md if present. Change only what’s needed for this task and keep the app compatible with static hosting. If you see overlapping work, stop and tell me. Test the change, give me simple steps to try it and open a pull request. Don’t merge or publish.

## 2. Open the pull request and try the change

If Codex gives you a PR link, open it. If it offers Create PR instead, choose that once. Open the preview link if available. If there’s no preview, send DJ the PR link and ask for a test version.

Try the new feature, refresh the page and check that something you used before still works. For example, if you added dark mode, does it stay on after a refresh?

**NEED A TWEAK?    /    USE THE SAME CODEX CHAT**

> Update the same branch and pull request. When I [action], I expected [result], but [what happened]. Fix just that issue, test again and tell me how to check it. Leave the PR open for DJ.

## 3. Send DJ the link when you’re happy

“Ready for review. [PR link]. I tested [what you tried] on [phone or computer]. Everything worked except [anything still open].” DJ will handle the merge and release.

**Conflict, failed check or request for a password? Pause and send DJ the message without secrets.**

[Codex Cloud help](https://developers.openai.com/codex/cloud/)
