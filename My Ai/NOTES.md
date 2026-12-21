# Notes

- **2026-12-20 format change:** the learner doesn't want HTML lessons or quizzes ("kind of stupid"). We build one project together. Keep explanations short and in chat at the moment they're needed. See learning-records/0002.
- Decisions: from-scratch GPT, 2 stages (public-text pretraining, then fine-tuning on their docs, notes and essays). Style "mix": Claude does the plumbing, the learner writes the core (model pieces, training loop).
- Their writing is private: keep it local and gitignore it.
- Writes **only in English**, so the stage-1 corpus is English. Their writing lives in **Google Drive**.
- 2026-12-20: Lesson 1 files deleted at the learner's request (lessons/, reference/, assets/, code/, data/).

## Build plan (adjust as we go)
1. Environment: uv + Python 3.12 + PyTorch, check MPS
2. Collect the learner's text and measure how much there is. Pick a stage-1 corpus in the same language.
3. Tokenizer
4. The GPT model (learner writes attention and the block)
5. Training loop (learner writes it), loss curves, checkpoints
6. Stage 1 pretraining on public text
7. Stage 2 fine-tuning on their writing, then compare samples
8. A generate script: prompt in, text in their voice out


## Status (2026-12-20)
- Env done: uv, Python 3.12.16, torch 2.16.0, MPS works. Run things with `uv run python ...`.
- Learner's writing: 93 docs in data/me/ (gitignored), 62,676 words, 360,208 chars, manifest at data/me/_manifest.tsv. Mostly speeches, divrei Torah, essays, letters to self and a book draft. A few docs carry review flags in the local manifest (check them with the learner before stage 2). PII scan clean (no emails, phones, SSNs or long digit runs).
- Stage-1 corpus: FineWeb-Edu (Hugging Face). The learner likes Hugging Face, but we use HF for datasets only, not pretrained models.
- Next decision: tokenizer (char now, BPE later is my recommendation).
- 2026-12-20: Learner chose **BPE**. tokenizer.py has 5 TODOs for them (get_stats, merge, train loop, decode, _encode_chunk). The plumbing is done (GPT-2 split regex, cache, save/load). test_tokenizer.py verified against a reference solution kept in the scratchpad (5/5). A naive solution does 500 merges on their writing in 3.2 s, at 2.45 chars/token. Plan: vocab 4096, tokenizer trained on their writing + a FineWeb sample. FineWeb shard data/fineweb/000_00000.parquet (2.15 GB) downloading.
- FineWeb shard downloaded and verified: 726,000 docs, columns include text and token_count. Readable with pyarrow by row group (1000 rows each).
- 2026-12-20: The learner asked Claude to write all the code and explain it, and wants to run training themselves. Tokenizer finished (5/5 tests). train_tokenizer.py written, not yet run.
- Tokenizer trained by the learner: tokenizer.json, vocab 4096, 3.55 chars/token on their writing (100,427 tokens). Torah, Hashem, America and farm are single tokens. prepare_data.py written (EOT=4096, so the model vocab is 4097; uint16 .bin files in data/tokens/). Tested: me_train 81,335 / me_val 19,092 tokens (9 held-out docs). FineWeb encodes at roughly 4M tokens/s on 18 cores. Default 300M tokens. FineWeb has some mojibake in the source (â€“), which isn't our bug.
- model.py (27.3M params: 8 layers, 8 heads, 512 embd, block 256, tied embeddings), train.py (stage 1: 36k steps x 8192 tokens = about 1 epoch of 298M, lr 6e-4 cosine; stage 2: 300 steps, lr 1e-4, dropout 0.1, eval every 25; saves the best checkpoint by val loss to checkpoints/stageN.pt, the latest to stageN_last.pt, and logs to stageN_log.csv; Ctrl+C and --resume work), generate.py. Benchmarked: bf16 autocast on MPS gives 131k tok/s (fp32 60k). Smoke-tested stages 1, 2 and resume. Stage 1 should take about 40-45 min. Handed to the learner to run.
