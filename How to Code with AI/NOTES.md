# Notes

- 2026-12-19: Workspace set up. No lessons yet. The learner set the mission the same day: lead a fleet of 20 to 40 or more builders across several repos, starting from one builder and building up.
- The learner asked for interactive lessons. Every lesson needs something to do with feedback, not only reading and a quiz.
- The case study is a worked example and a warning, not the model to copy. Its lead sent about 47 messages per builder in 75 minutes. That cannot be done for 40 builders, so fleet lessons must teach what replaces live questioning.
- The case study in `resources/` replaced three raw session transcripts and the lead's own write-up. The anonymized originals are in git history (commit `69dbce1`) if a lesson needs a longer excerpt.
- The learner finds the lead's questioning method "fascinating" and "crucial". Teach the method first and the failures as its limits, not the other way round.
- The learner holds that over-checking happened, and that the ability to ask a hard follow-up when needed is still the skill to build. Lessons should teach both asking and knowing when to stop.
- Lesson style: match the "What is AI" workspace. Tufte-like, serif, narrow column, sidenote citations. `assets/` here starts as a copy of that workspace's shared stylesheet and generic components (quiz, order, pick, explain).
- Each lesson opens with a warm-up question from an earlier lesson, and its quiz mixes in older questions.
- Skills here are practical, so exercises should use real material: a real builder report to question, a real brief to repair, a real test result to grade.
- The learner got perfect scores on all "What is AI" lessons and may be ready for a fast pace.
- Not yet made: a glossary (lead, builder, lane, brief, worktree, sub-agent, gate, negative control, mutation check, blocker) and a one-page lead checklist. Create both with Lesson 1.

## Planned sequence (adjust to learning records)

**Stage 1: one builder**
1. A green check is evidence for its scope: what each kind of passing test proves
2. The brief: objective, report, boundaries, stop conditions, and how "bounded" holds
3. Questioning a claim: name the invariant, ask what breaks it, ask for a reproduction
4. Would the test fail if the bug came back? Negative controls and mutation checks
5. Questioning the audit: "I found nothing" is a claim too

**Stage 2: a few builders, one repo**
6. Lanes and worktrees: splitting work so builders don't collide
7. Independent review: a fresh sub-agent, and why a sibling builder is not one
8. One message, not thirteen: batching feedback and when to interrupt
9. Passing findings between agents without retyping them
10. Finishing: commits, integration, cost and a stopping rule

**Stage 3: several repos**
11. Keeping state: what each builder is doing, what was approved, what it has cost
12. Standing rules per repo, so the brief doesn't carry everything

**Stage 4: a fleet**
13. What replaces watching: checks that run themselves, and stop rules
14. Where to look: sampling reports, and signs that a builder needs attention
15. The honest retrospective: what to demand from an agent's write-up
