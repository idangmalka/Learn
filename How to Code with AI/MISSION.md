# Mission: How to code with AI

## Why
The learner builds real software with AI coding agents and wants to **lead a fleet of them: 20 to 40 builders or more, across several repos at once**. They watched one lead agent question three builders until weak claims fell apart, and judged that method crucial. The goal is to get that quality of evidence at fleet scale, where the lead cannot watch every builder.

## Success looks like
Skills build in this order, one stage at a time:

- **One builder:** writes a brief that keeps the work bounded, reads a "done" report and asks the one follow-up that tests its weakest claim, and says what a passing test does and does not prove
- **A few builders, one repo:** splits work into lanes that don't collide, sets up review by a fresh sub-agent, sends feedback as one complete message, and gets the work committed and integrated
- **Several repos:** runs builders in different repos at once without losing track of state, approvals or cost
- **A fleet:** replaces watching with things that scale (briefs, automatic checks, fresh reviewers, sampling, stop rules), knows which builders need attention, and ends a run with a stated cost and an honest write-up

## Constraints
- Already runs AI coding agents on a real product. Don't re-teach what an agent or a prompt is.
- Lessons must be interactive: the learner does something and gets feedback, in every lesson.
- Lessons must be short, with one practical win each.
- Start with one builder. Don't teach a fleet skill before the single-builder skill under it is shown.

## Out of scope (for now)
- How models work inside. That is the "What is AI" workspace.
- Building agent frameworks or calling model APIs directly
- Teaching a programming language or a specific stack
