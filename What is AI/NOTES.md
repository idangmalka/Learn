# Notes

- Learner said "all of the above" for motivation: build apps, use tools better, understand internals, make decisions. The concrete win they chose is **explaining AI to others**. So every lesson ends with an "explain it" exercise.
- Self-described level: uses AI regularly, basic knowledge, wants expertise.
- Lesson style: Tufte-like, serif, narrow column, sidenote citations. Shared CSS in assets/style.css.
- Components: assets/quiz.js (equal-length options, instant feedback; also used for warm-ups), assets/next-token.js (temperature and sampling simulator), assets/explain.js (explain-it exercise), assets/train-sim.js (toy gradient-descent trainer), assets/pick.js (pairwise "be the labeler" choice), assets/order.js (put steps in sequence).
- Learner got a perfect score on Lesson 2 too (2026-12-19). Lesson 3 is harder, with application questions. They haven't shared any written explanations yet.
- 2026-12-19: Learner moved the workspace into "What is AI/". All paths are now relative to that folder.
- Perfect score on Lesson 3 too. Lesson 4 has a context-window simulator (assets/context-sim.js).
- Perfect score on Lesson 4. Lesson 5 is a diagnosis exercise interleaving every mechanism so far, with a new reference sheet: reference/ai-failure-modes.html.
- Teaching note: the strawberry/letter-counting cause is contested in the research (Fu 2024 vs Cosma 2025). Present it as unsettled.
- Each lesson opens with a warm-up question from an earlier lesson (spacing), and its quiz mixes in older questions.
- Learner got a perfect score on Lesson 1 (2026-12-19). The pace is fine, and they may be ready to go faster.

## Planned sequence (adjust to learning records)
1. An LLM predicts the next token (tokens, sampling, temperature, the generation loop)
2. Where the probabilities come from: parameters and pretraining
3. From document-completer to assistant: fine-tuning and RLHF
4. The context window: the model's only working memory (why it "forgets")
5. Why models hallucinate, and why they can't count the r's in "strawberry"
6. Tools, RAG and agents: how an AI feature in an app works
7. Picking a model and estimating cost
