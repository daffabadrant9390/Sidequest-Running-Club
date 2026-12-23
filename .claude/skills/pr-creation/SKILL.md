---
name: pr-creation
description: Write the commit message, pull request title and pull request description for the current changes. Use when the owner types /pr-creation or asks for a commit message or PR text. Text only, never commits or pushes.
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git branch:*)
---

# PR creation

Produce a commit message, a PR title and a PR description from the changes that are actually in the working tree. Output text only.

## Hard rules

- Never run `git commit`, `git push`, `git add`, or any command that creates a pull request. Only read from git.
- The text must not say or hint that an AI wrote or helped with the code. No "Generated with", no "Co-Authored-By", no "Claude", no "AI-assisted", no robot or sparkle emoji, in any part of the output.
- No emoji anywhere. Plain English, present tense, imperative mood for titles.
- Describe only what the diff really shows. Do not invent changes, tests or results.

## Steps

1. Run `git branch --show-current`, `git status --short`, `git diff --stat` and `git diff` (staged and unstaged, so also run `git diff --staged`). If a PR is for several commits on the branch, also run `git log master..HEAD --oneline` and `git diff master...HEAD`.
2. If there are no changes, say so and stop.
3. Look at `git log -n 10 --oneline` to match the style already in use.
4. If `.github/pull_request_template.md` exists, follow its sections instead of the default below.
5. Work out the type and scope. Use Conventional Commits: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `style`, `perf`, `build`, `ci`. The scope is `frontend`, `backend`, or a feature name (`weekly-run`, `gallery`). If the change spans both apps, omit the scope or use the feature name.
6. If the diff mixes unrelated changes, say so and suggest how to split it into separate commits and PRs, with a message for each.

## Output format

Give three blocks, each in its own code block so it can be copied.

**1. Commit message**
- Subject: `type(scope): summary`, imperative, lowercase after the colon, at most 72 characters, no final period.
- Blank line, then a body wrapped at about 72 characters explaining what changed and why. Skip the body for tiny changes.
- Mention breaking changes or required follow-up (new environment variable, migration to run) in the body.

**2. PR title**
- Same style as the commit subject, at most 72 characters. Describes the outcome, not the files.

**3. PR description** (Markdown)

```
## Summary
One to three sentences: what this PR does and why.

## Changes
- Grouped, specific bullets. Name the feature and the behavior, not just file names.

## How to test
1. Numbered steps a reviewer can follow, with the expected result.

## Notes for reviewers
- Decisions, trade-offs, new dependencies and why, migrations, new environment variable names (never values), anything out of scope left for later.

## Checklist
- [ ] Lint passes with no errors or warnings
- [ ] Type check passes
- [ ] Tests pass and coverage is at least 80%
- [ ] No secrets or debug code included
- [ ] UI checked on mobile and desktop, light and dark (UI changes only)
```

Tick a checklist box only if that check was actually run in this session and passed. Otherwise leave it unticked and add "not run" next to it. Include screenshots or a short screen recording reminder only for UI changes.

## After the output

Remind the owner in one line that nothing was committed or pushed, and that they can copy the blocks into their own `git commit` and PR.
