# Build a tiny GPT: Resources

## Knowledge

- [Course: Andrej Karpathy, "Neural Networks: Zero to Hero"](https://karpathy.ai/zero-to-hero.html)
  Free video course, "building neural networks, from scratch, in code." Prerequisites: "solid programming (Python), intro-level math." This is the backbone this course follows. Lectures: micrograd (backprop), makemore 1–5 (bigram → MLP → BatchNorm → backprop by hand → WaveNet), Let's build GPT, Let's build the GPT Tokenizer. Use for: the primary watch for nearly every lesson.
- [Video: "The spelled-out intro to language modeling: building makemore"](https://www.youtube.com/watch?v=PaCmpygFfXo)
  Counting bigram model, then the same model as a neural net. Use for: Lessons 1–2.
- [Video: "Let's build GPT: from scratch, in code, spelled out."](https://www.youtube.com/watch?v=kCc8FmEb1nY)
  Builds a character-level GPT on Tiny Shakespeare. The destination of this course. Code: [karpathy/ng-video-lecture](https://github.com/karpathy/ng-video-lecture) (bigram.py, gpt.py). Note that its README says init differs from nanoGPT.
- [Repo: karpathy/makemore](https://github.com/karpathy/makemore)
  Character-level models "from bigrams all the way to a Transformer," PyTorch only. Use for: reference implementations of each step.
- [Repo: karpathy/micrograd](https://github.com/karpathy/micrograd)
  "A tiny scalar-valued autograd engine." Use for: the backprop lesson.
- [Repo: karpathy/nanoGPT](https://github.com/karpathy/nanoGPT)
  ~300-line train.py/model.py. README: Apple Silicon → `--device=mps`. shakespeare_char gets val loss 1.47 on an A100 in ~3 min, and ~1.88 in ~3 min on a MacBook CPU. **Marked deprecated (Nov 2025) in favour of nanochat**, but still the clearest small reference. Use for: training-loop details, realistic loss targets.
- [Paper: Vaswani et al., "Attention Is All You Need" (2017)](https://arxiv.org/abs/1706.03762)
  The Transformer paper. Use for: the attention lessons, as a primary source to read alongside the code.
- [Docs: PyTorch MPS backend](https://docs.pytorch.org/docs/stable/notes/mps.html)
  How to run on the Mac GPU: `torch.backends.mps.is_available()`, `torch.device("mps")`. Note: MPS does not support float64. Use for: Lesson 2 setup.
- [Docs: Apple, "Accelerated PyTorch training on Mac"](https://developer.apple.com/metal/pytorch/)
  Requirements: Apple silicon, macOS 14+, Python 3.10+. Use for: setup troubleshooting.
- [Docs: uv](https://docs.astral.sh/uv/)
  Fast Python project and package manager. Install: `curl -LsSf https://astral.sh/uv/install.sh | sh` or Homebrew. Use for: creating the project environment with Python 3.10+ and torch.
- [Wikipedia: Cross-entropy](https://en.wikipedia.org/wiki/Cross-entropy) and [Bigram](https://en.wikipedia.org/wiki/Bigram)
  Definitions. Use for: loss and bigram citations.
- Data: [Tiny Shakespeare](https://raw.githubusercontent.com/karpathy/char-rnn/master/data/tinyshakespeare/input.txt), 1,115,394 characters, 65 distinct. Saved at `data/input.txt`.

- [Dataset: FineWeb-Edu (HuggingFaceFW)](https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu)
  Educational English web text, licence odc-by, parquet. Samples: sample-10BT (9.67M rows), sample-100BT, sample-350BT. **Chosen for stage-1 pretraining**: adult prose that's close to essay and notes style. Shard paths not verified yet (check the Files tab).
- [Dataset: TinyStories](https://huggingface.co/datasets/roneneldan/TinyStories) / [paper](https://arxiv.org/abs/2305.07759)
  Synthetic children's stories. Models "below 10 million total parameters" still write fluent stories. Rejected as the main corpus because it would make the voice childish. Possible fallback if FineWeb-Edu is too hard for a tiny model.
- [Repo: karpathy/nanochat](https://github.com/karpathy/nanochat)
  nanoGPT's successor. Has a CPU/Apple Silicon script (runs/runcpu.sh) and a `--depth` dial. Pretraining data is now NVIDIA ClimbMix (earlier FineWeb). Use for: modern reference choices.

## Wisdom (Communities)

- [Zero to Hero Discord](https://discord.gg/3zy8kqD9Cp)
  Linked from Karpathy's course page ("come say hi in our Discord channel"). People working through the same lectures. Use for: comparing loss numbers, debugging a training run, sharing your tiny GPT's output.

## Gaps
- No verified source yet on tuning training speed specifically for MPS (batch size, dtype, torch.compile support). Find one before the "train on your Mac" lesson.
- nanochat (the successor to nanoGPT) hasn't been reviewed yet.
