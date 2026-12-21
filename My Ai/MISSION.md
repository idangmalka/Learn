# Mission: Build my own GPT that writes like me

## Why
The learner wants to build a language model **from scratch, together with Claude** (a working project, not a course) that writes and sounds like them. Building it end to end on their own Mac is how they get a deep understanding of how LLMs really work.

## Success looks like
- A small GPT whose code we wrote ourselves in PyTorch: no pretrained weights, no model libraries
- Stage 1 (pretraining): trained on public text so it learns the language
- Stage 2 (fine-tuning): trained further on the learner's own docs, notes and essays, so its output is recognisably in their voice
- Runs on the M5 Max GPU (MPS). The learner can run training, read the loss curves and generate text from a prompt
- The learner wrote the core pieces (attention, the training loop) and can explain every part

## Constraints
- Working style (updated 2026-12-20): Claude writes the code, then explains it in short chunks. The learner runs the training and other long jobs themselves. **No HTML lessons or quizzes.**
- Comfortable in Python, new to PyTorch. Light maths only.
- Expect a small model: it will sound like them in style and vocabulary but won't be smart. Set this expectation honestly.
- The learner's writing is private: keep it local, never upload it anywhere, and add it to .gitignore.

## Out of scope
- Fine-tuning someone else's pretrained model (Llama/Qwen). Considered and rejected in favour of from scratch.
- Cloud GPUs, deploying, chat-style instruction tuning
