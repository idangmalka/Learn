# Case study: one lead, three builders, 75 minutes

This is the primary local source for this workspace. It replaces the raw session transcripts and the lead's own retrospective, which it was distilled from. Names are changed: the app is "Acme Money", a paid household finance app. The lead agent called itself Skydive.

The lead's method is worth learning. The run also failed in specific ways, and the lead's own write-up admitted almost none of them. Both halves are recorded here so lessons can teach the method and its limits together.

The learner's own verdicts on the failures are marked **Learner:**.

## The setup

- **Goal:** harden an existing app. No new features, screens or menu items.
- **Lead:** one agent (Skydive) that wrote the prompts, watched three panes, and sent follow-ups.
- **Builders:** three separate Claude sessions, all the same model, each in its own git worktree and branch from the same commit.
- **Lanes, split by kind of risk:**
  - **Bank:** bank sync and money correctness.
  - **Auth:** authentication, authorization and household data isolation.
  - **Jobs:** background jobs, health checks and operator alerts.
- **Limits on every builder:** no merge, push, deploy, production data change or provider contact.

## The opening prompt

All three builders got the same shape. This is Bank's, verbatim apart from the app name:

> You are builder 1 of three independent Claude sessions; Skydive is the lead. Harden Acme Money's bank sync and money correctness, without adding features, screens or menu items. First read CLAUDE.md, docs/STATE.md and the relevant live ledger/plans, and verify the current code and branch state so you do not redo completed work. Create and use your own separate git worktree and branch based on current main before editing; never edit the original worktree. Audit this lane, select a concrete remaining high-priority risk, implement a bounded fix with regression tests, and report the evidence, changed files, tests, residual risks and branch/worktree to the lead. Stay in bank sync/money correctness; if the fix needs shared files, migrations or another lane, stop and coordinate rather than overlapping. Do not merge, push, deploy, change production data or contact providers. If you cannot safely establish the worktree, stop and report.

What the prompt does well:

- **Reads before it writes:** current state first, so finished work isn't redone.
- **Isolates edits:** one worktree per builder.
- **Names the report:** evidence, changed files, tests, residual risks.
- **States stop conditions:** shared files, migrations, another lane, an unsafe worktree.

What it leaves open (see [Scope](#scope-was-not-held)):

- "Bounded" has no size, time or file limit.
- Nothing says what happens after the first fix is reported.
- Nothing says how to commit, so nobody did.

## The lead's loop

The lead described its own loop like this, and the transcripts bear it out:

1. Read the builder's claim and the output behind it.
2. Name the invariant the claim relies on.
3. Ask what could violate it: a failure, a race, a boundary.
4. Send one targeted follow-up asking for a reproduction on a realistic path.
5. Check what the new test proves, on the final files.
6. Record the remaining risk instead of rounding up to "done".

Its closing line is the best single sentence in the source:

> A green check is evidence for its scope, not an instruction to erase a known failure mode.

## Techniques worth copying

Each one has a real message from the run.

### 1. Ask for real exit statuses

A builder piped test output through `tail`. The pipe reported success while the suite had two failures.

> Please verify and report actual exit statuses for typecheck, lint, full tests and build. The earlier commands piped through tail, which can mask failures; use pipefail or unpiped commands and include test totals.

### 2. Turn the builder's own caveat into the next question

Bank's first report mentioned in passing that one step still ran after an error. The lead picked that sentence up:

> Your summary says pairing still runs if tagging errors. Could that leave an untagged Bucket move paired incorrectly, the same failure mode as a time-skipped tag? Please investigate the error path, add a regression and make it safe if needed, or explain evidence that pairing is safe.

Bank confirmed the bug and fixed it.

### 3. Ask whether the test would fail if the bug were back

> Please demonstrate those assertions still catch a representative broken claim or resend mutation; don't weaken the behavioral coverage just to make green.

And when a mutation "passed" for the wrong reason:

> M7 shows exit 1 but only 193 passing tests, versus baseline 211, with no failed tests listed. Please inspect the full log and determine whether the suite failed to load or a behavioral assertion failed; don't count that as mutation sensitivity unless the intended assertions actually ran.

### 4. Don't accept a changed expectation as a fix

> The adversarial run shows 3 failures [...]. Please preserve the failures, trace each to a real defect versus a proven fixture issue, and show the failing assertions and evidence before changing expectations. Fix the implementation or report any residual blocker; don't weaken the properties to get green.

### 5. Make the builder say precisely what is guaranteed

> For the deadline fix, distinguish "no new work starts after the slice" from a hard wall-clock bound: a slow in-flight DB call may still overrun. [...] avoid claiming a strict limit without evidence.

The result was an honest "soft bound with exceptions", not a claimed hard deadline.

### 6. Prefer an explicit blocker to an unproven fix

Bank built an automatic repair made of two separate writes. The lead:

> Compensation after two REST writes is not atomic if the process crashes or the restore fails, and a concurrent user action can race the restore. [...] Unless durable transactional or otherwise proven fail-safe behavior exists, remove the automatic historical pair heal and report it as a blocker/recovery item; do not leave a best-effort partial heal as safe.

Bank removed it.

### 7. Correct the words, not only the code

> alert.ts says a "sent" outcome means the operator has it, but the code only observes provider acceptance, not delivery or reading. Please use that narrower guarantee in comments and report.

> The migration comment already says it was tested in PGlite, but the role-switched test is still being written. Please ensure that claim is accurate against the final SQL and passing test, or revise the comment.

### 8. Don't decide product questions in code

A test expected 53,300 and the code produced 53,000. The difference was a rule about interest that the plan and the code disagreed on.

> Please prepare a concise decision brief with exact citations and dates, units and calculation for 53,000 vs 53,300 [...]. Do not change financial semantics or repair data.

### 9. Tie a review to exact files

The lead had reviewers record a SHA-256 hash of the file they tested, so a pass on an old copy couldn't be counted for a newer one.

## What went wrong

### Nothing was finished

- After 75 minutes there were zero commits and nothing integrated. Bank's log ends mid-edit.
- The run ended with more open blockers than it began with.
- The builders used about 845,000 output tokens and about 150 million cached input tokens. They ran the full test suite 24 times and the production build 19 times.

### Scope was not held

- The prompt asked for one bounded fix per builder.
- Bank ended with 27 changed files, three migrations, a retry worker, a backfill and a repair routine.
- Jobs ended with a new outbox table, two migrations and edits to shared files.
- Auth ended with two new files. It was the only lane that stayed small.
- The lead's own follow-ups caused the growth.

**Learner:** that was a hole in the prompt.

### The lead sent too many messages

- It sent about 140 messages in 75 minutes. About 105 arrived while a builder was mid-task.
- Bank received 13 in one 13-minute stretch.
- Bank added and then removed three things: a pair repair, an upkeep step and a snapshot refresh.
- Each new message made the last "final" test run stale.
- Every builder ran out of context once and continued from a summary.

**Learner:** it should have put what was needed in one message. It did over-check. The ability to ask a hard follow-up when it is needed is still the important skill.

### The audit was never questioned

Auth reported no live hole anywhere in auth or isolation after nine minutes. The lead examined the test Auth wrote, and never examined that claim.

**Learner:** that is a gap.

### The evidence was weaker than it sounded

- Nothing ran against a real database server. Tests used in-memory fakes, plus an in-process Postgres build with stand-in roles.
- The concurrency tests ran against those fakes.
- Words like "durable", "atomic" and "concurrent workers" described behavior no test here could establish.
- The hash checking was needed only because nothing was committed. Reviewers chased files that changed under them: one reviewed snapshot was out of date 57 seconds later.

**Learner:** it was imagining.

### The relay lost information

- The lead retyped a 64-character hash and got three characters wrong. A reviewer caught it, because a hash checks itself.
- The lead also relayed dozens of findings between builders as prose. Nothing checks prose.
- Several relays passed on unconfirmed guesses, and the receiving builder changed code because of them.

**Learner:** this must be accounted for in the lessons.

### The review was not independent

- The reviewer was another builder: the same model, with the same project instructions, from the same commit, already deep in its own task.
- No builder started a fresh sub-agent to review anything.

**Learner:** no sub-agents were spun off, and that is crucial.

### The retrospective graded itself

- The lead's write-up admitted one mistake, the hash.
- It left out the message count, the compactions, the scope growth and the cost.
- In one place it claimed a finding the builder had already made.

**Learner:** it is not self-critical in any way. It was also never asked to be.

## Timeline

Times are UTC on the day of the run.

| Time | Event |
|---|---|
| 02:27 | Three opening prompts sent |
| 02:30 | Lead interrupts the builders' dependency installs, then relays approval |
| 02:35 | First fixes reported by Bank and Jobs; Auth reports at 02:37 |
| 02:35 to 03:03 | First review round: most of the techniques above come from here |
| 03:04 | Lead starts using Auth as a reviewer of the other two lanes |
| 03:13 | "Approved follow-up" sent: migrations and durable retry now in scope |
| 03:15 to 03:34 | Each builder runs out of context once |
| 03:28 | Hash mismatch found and traced to the lead's typing |
| 03:47 | Snapshot ends. Nothing committed |

## Questions this case leaves for lessons

- What does a brief need so that "bounded" holds?
- When should a lead interrupt, and when should it wait and send one message?
- Which follow-up question gives the most evidence for the least churn?
- What does a test against a fake prove, and what does it not?
- How do you get a review from something that hasn't seen the work?
- How do you pass a finding between agents without retyping it?
- What is the stopping rule, and who commits?
