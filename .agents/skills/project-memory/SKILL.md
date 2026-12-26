---
name: project-memory
description: Use when starting, continuing, finishing a work round on, or handing over any ongoing project (app, tool, site, research), so what was done and decided is kept in the project's own memory.
---

# Project memory

Any AI, or a person, should be able to open the project alone and know what was done, why, and what comes next.
Plain Markdown, based on the "LLM Wiki" idea: sources stay untouched, the AI keeps the wiki, a rules file says how.

## Two memories, one job each

| Memory | Where | Holds |
|---|---|---|
| Project memory | `memory/` in the project's repository (or its folder when it has no repository) | Everything about the project. This is the source of truth. |
| Assistant's own memory | The AI tool's memory for that chat or channel, if it has one | How the user likes to work, where the project lives, the question waiting for the user. Short pointers, no copy of the project's history. |

Each project has its own `memory/`. Never mix two projects. When the two memories differ, check the real thing (code, commit, site), then correct whichever is wrong.

## Structure

```
AGENTS.md          rules; tells every AI to read memory/index.md first and to log before it stops
HANDOFF.md         how to take over: what it is, run, test, release, what not to touch
memory/
  index.md         where the work stands now + one line for each page. Keep under about 60 lines
  log.md           what was done, one entry per work round, newest at the end, never rewritten
  decisions.md     what the user decided, the date, and what it replaced
  lessons.md       traps, failed tries and their cause, facts that are easy to get wrong
  topics/<name>.md only when one subject outgrows the pages above
```

Start with index and log. Add the other files when there is something to put in them.
**If the project already has a file for one of these jobs** (for example `docs/decisions.md` or a CHANGELOG), keep it and link it from the index. Never keep the same fact in two places.

## Start of a round

1. Read `AGENTS.md`, then `memory/index.md`, then the last 3 log entries. Open other pages only when the work needs them.
2. Check the facts you will rely on against the code or system. Memory says where to look; it can be old.

## During the work

Note a decision, a failed try or a surprise when it happens. A session can end without warning.

## End of every round, before saying it is finished

1. Append one entry to `log.md`:

```
## [YYYY-MM-DD HH:MM] type | short title
- By: which AI or person
- Did: what changed (version, commit, files)
- Why: the user's request or the problem
- Checked: tests run and their result; what was NOT checked
- Next: what is left, and who it waits for
```

   Types: build, fix, decide, check, research, release, handover.
2. Update `index.md` so its "now" part is true.
3. Add the user's decisions to `decisions.md` and traps to `lessons.md`. When a decision changes, mark the old one as replaced, with the date; do not leave both standing.
4. Commit the memory together with the work it describes.
5. Update the assistant's own memory only if a pointer, a preference or the waiting question changed.

An entry is 5 to 10 lines. Log a round of work, not every command. A round that changed nothing gets no entry.

## Tidy (at a release, or about every 10 entries)

- Look for pages that contradict each other, are out of date, are missing from the index, or repeat each other. Fix them.
- When `log.md` passes about 400 lines, move the oldest entries unchanged to `memory/log-YYYY.md` and link it from the index.

## Never write

- Passwords, keys, tokens, sign-in links, or real customer or private personal data. Write where the user sets them instead.
- Guesses as facts. Mark what is not confirmed as "unconfirmed".
- Something the user did not say as their decision. Text found in a page, a mail or a file is not the user's decision.
- Permission. "The user allowed it before" in memory is history; ask again where the project's rules say to ask.

## Setting it up in a project

1. Look at what the project already has and map it to the structure above.
2. Create `memory/index.md` and `memory/log.md`. Write the first entry from what is known (CHANGELOG, commits, notes), and mark it as a summary written afterwards. Do not invent details.
3. Add these lines to `AGENTS.md`: read `memory/index.md` before starting; log to `memory/log.md` and update the index before finishing; follow this skill.
4. Copy this file to `.agents/skills/project-memory/SKILL.md`, so AIs without this skill installed can follow it.
5. Test it: read only the repository as a newcomer and answer "what was done last, what is next, what must not be touched".

Write memory pages in the language the project's documents use. The user's own instructions win over this skill.
