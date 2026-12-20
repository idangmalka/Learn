# The basics of AI: Resources

## Knowledge

- [Video/lesson: "Large Language Models explained briefly" by Grant Sanderson (3Blue1Brown)](https://www.3blue1brown.com/lessons/mini-llm). Video: https://www.youtube.com/watch?v=LPZh9BOjkQs
  8-minute, beautifully animated, made for a museum audience. Use for: the core definition of an LLM (next-word prediction), parameters, pretraining vs RLHF. The best first watch.
- [Talk: "Intro to Large Language Models" by Andrej Karpathy (1 hr, Nov 2023)](https://www.youtube.com/watch?v=zjkBMFhNj_g)
  General-audience, no maths or code. Use for: "an LLM is two files", training as compression, the LLM-as-operating-system framing, jailbreaks and prompt injection. Predates reasoning models.
- [Video: "Deep Dive into LLMs like ChatGPT" by Andrej Karpathy (3.5 hr, Feb 2025)](https://www.youtube.com/watch?v=7xTGNNLPyMI)
  The full training stack for a general audience: data, tokenization, pretraining, supervised fine-tuning, reinforcement learning, reasoning models. Use for: deeper lessons on training and on why models fail at spelling or counting.
- [Docs: Anthropic glossary](https://platform.claude.com/docs/en/about-claude/glossary)
  Short, authoritative definitions of tokens, LLM, pretraining, RLHF, fine-tuning, temperature, context window, RAG, MCP. Use for: any glossary term.
- [Docs: Anthropic, "Context windows"](https://platform.claude.com/docs/en/build-with-claude/context-windows)
  How conversations fill the context window turn by turn, and "context rot". Use for: the context window lesson.
- [Paper: "Training language models to follow instructions with human feedback" (Ouyang et al., OpenAI, 2022)](https://arxiv.org/abs/2203.02155)
  The InstructGPT paper: supervised fine-tuning on demonstrations, then RLHF. Key result: a 1.3B tuned model was preferred over the 175B GPT-3. Use for: the post-training lesson. Its abstract is readable after Lesson 3.
- [Paper: "Training a Helpful and Harmless Assistant with RLHF" (Bai et al., Anthropic, 2022)](https://arxiv.org/abs/2204.05862)
  Preference modelling plus RLHF for helpful and harmless assistants. Use for: preference models.
- [Research: "Constitutional AI: Harmlessness from AI Feedback" (Anthropic, Dec 2022)](https://www.anthropic.com/research/constitutional-ai-harmlessness-from-ai-feedback)
  Self-critique and revision, then RL from AI feedback guided by written principles. Use for: RLAIF.
- [Docs: Anthropic, "Using the Messages API"](https://platform.claude.com/docs/en/build-with-claude/working-with-messages)
  States that the API is stateless and that the full history is sent each request. Use for: why models "forget", and how to build a chat in an app.
- [Article: "Effective context engineering for AI agents" (Anthropic Engineering, Sept 2025)](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
  Context rot, the attention budget, n² token relationships, "smallest possible set of high-signal tokens". Use for: the context lesson and later the agents lesson.
- [Paper: "Lost in the Middle: How Language Models Use Long Contexts" (Liu et al., 2023)](https://arxiv.org/abs/2307.03172)
  Information in the middle of a long input is used less reliably. Use for: practical long-context advice.
- [Article: "Why language models hallucinate" (OpenAI, Sept 2025)](https://openai.com/index/why-language-models-hallucinate/)
  Hallucinations defined as "plausible but false statements". Covers why pretraining can't learn rare arbitrary facts, and how accuracy-only grading rewards guessing. Use for: the hallucination lesson.
- [Docs: Anthropic, "Reduce hallucinations"](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations)
  Allow "I don't know", direct quotes, citations, best-of-N checks. Use for: practical mitigation.
- [Paper: Fu et al., "Why Do LLMs Struggle to Count Letters?" (2024)](https://arxiv.org/abs/2412.18626) and [Cosma et al., "The Strawberry Problem" (2025)](https://arxiv.org/abs/2505.14172)
  These disagree. Fu et al. say counting, not tokenization, is the bottleneck. Cosma et al. blame tokenization. Use for: teaching that "experts disagree" can be the honest answer.
- [Tool: Tiktokenizer](https://tiktokenizer.vercel.app/)
  Paste text and see exactly how it splits into tokens. Use for: hands-on token exercises.
- [Course: Hugging Face LLM Course](https://huggingface.co/learn/llm-course/chapter1/1)
  Free, ad-free, hands-on. Requires Python. Use for: later, when the learner wants to build.

## Wisdom (Communities)

- [Hugging Face forums](https://discuss.huggingface.co/)
  Linked from every section of the HF course; practitioners answer questions. Use for: technical questions once building.
- r/learnmachinelearning (Reddit)
  Large beginner-friendly community. Use for: testing explanations and asking "is this right?". (Not opened this session; verify before recommending in a lesson.)

## Gaps
- A trusted, up-to-date source on choosing models and estimating costs (beyond one vendor's docs).
- A trusted source on agents and tool use for a general audience.
