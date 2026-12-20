# Lesson 4 learned: statelessness, context window, context rot

The learner reported a perfect score on Lesson 4. They can explain that models are stateless and re-read the whole conversation every turn, that the context window is the model's only working memory (separate from what's frozen in the parameters), what happens when it fills up (dropping old messages, compaction), and why bigger windows don't fully help (context rot, lost in the middle).

**Evidence:** self-reported, the fourth perfect score in a row. Written explanations still haven't been seen.

**Implications:** The "two kinds of knowledge" idea (parameters vs context) is the foundation for RAG and tools in Lesson 6. Lesson 5 tests transfer by interleaving the mechanisms from all lessons in a diagnosis exercise.
