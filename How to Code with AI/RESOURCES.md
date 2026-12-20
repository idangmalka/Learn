# How to code with AI: Resources

## Knowledge

- [Case study: one lead, three builders, 75 minutes](resources/case-study-three-builder-hardening.md) (local)
  The learner's own run, distilled from the session transcripts: the opening prompt, nine techniques with the lead's real messages, and what went wrong with the learner's verdicts. Use for: real examples in every lesson. Prefer a quote from here over an invented example.
- [Docs: "Best practices for Claude Code" (Anthropic)](https://code.claude.com/docs/en/best-practices)
  Covers writing a specific prompt, giving Claude a check to run, review by a fresh sub-agent, what sub-agents cost, and parallel sessions in worktrees. Key lines: "A reviewer that's asked to find problems will always find *something*. If you fix every finding, you end up with extra abstraction layers and tests for cases that can't happen." And: "A fresh reviewer does help, because it hasn't seen your reasoning, which is a different thing from delegating." Use for: the brief, verification, independent review, and over-checking lessons.
- [Docs: "Create custom subagents" (Anthropic)](https://code.claude.com/docs/en/sub-agents)
  A sub-agent "runs in its own context window" and "doesn't see your conversation history". Includes a read-only reviewer example. Use for: the independent review lesson.
- [Article: "How we built our multi-agent research system" (Anthropic Engineering, June 2025)](https://www.anthropic.com/engineering/multi-agent-research-system)
  What a delegation brief needs: "Each subagent needs an objective, an output format, guidance on the tools and sources to use, and clear task boundaries." Also the cost: "multi-agent systems use about 15× more tokens than chats". It is about research agents, not coding, so use it for the brief and for cost, not for code review. Use for: the brief and the cost lessons.
- [Article: "Building effective agents" (Anthropic Engineering, Dec 2024)](https://www.anthropic.com/engineering/building-effective-agents)
  Names the two patterns in the case study: orchestrator-workers (a lead splits work among workers) and evaluator-optimizer (one produces, another critiques, repeat). Says the second fits "when we have clear evaluation criteria". Use for: vocabulary, and for asking when a review loop should stop.

## Wisdom (Communities)

None chosen yet. Ask the learner whether they want one before proposing any.

## Gaps
- Trusted sources on running many coding agents at once, across repos: tracking state, cost and approvals at fleet scale. The mission needs this most and nothing here covers it. The case study has only three builders.
- A trusted source on what a test against a fake or mock does and does not prove. The case study shows the problem and nothing here explains it.
- A trusted source on mutation testing for a general developer audience.
- A trusted source on leading several coding agents that is not written by a model vendor.
- Practitioner accounts of multi-agent coding runs that include cost and failures.
- A community where developers compare how they run coding agents.
