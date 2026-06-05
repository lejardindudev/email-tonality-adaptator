---
name: prd-writer
description: Writes a structured PRD from a brainstorm output, feature idea, problem statement, or rough brief. Use before any non-trivial feature — triggers on "PRD", "spec", "requirements", "feature request", "plan this before coding". Interviews the user first, then produces a structured PRD as the source of truth for the build. Use this skill proactively whenever the user wants to build something new.
---

# PRD Writer

Transforms a rough idea into a structured PRD before a single line of code is written.

## Step 0 — Check context

If a design document or brainstorm output is already provided,
skip the interview. Extract decisions directly from the input.
If success metric is not explicitly stated, ask:
"How will you know this feature worked?
(e.g. user copies result without editing, response under 3s)"

## Step 1 — Interview first

Before writing anything, ask these questions (only what's unclear):

- What problem does this solve, and for who?
- What's the simplest version that would be useful?
- What's explicitly out of scope?

One question at a time. Stop when you have enough to write the PRD.

## Step 2 — Write the PRD

Output as `docs/prd-[feature-name].md` with this structure:

### Overview

- Problem (1-2 sentences)
- Proposed solution (1-2 sentences)
- Success metric (how do we know it worked?)

### User Stories

`As a [user], I want to [action] so that [benefit]`
3-7 stories covering the main flows.

### Acceptance Criteria

For each story:

- ✅ Happy path
- ❌ Edge cases and constraints

### Technical Spec

- Components / files affected
- API changes
- Database schema changes
- Dependencies

### Out of Scope

Explicit list of what this PRD does NOT cover.

### Open Questions

Unresolved decisions needing input.

## Rules

- PRD is approved before any code is written
- If the user says "just start coding", push back once and explain why the PRD saves time
- Keep it lean — a good PRD fits on one page
