"""Train the BPE tokenizer on a mix of FineWeb-Edu and my own writing.  Run:  uv run python train_tokenizer.py"""
import glob
import time

import pyarrow.parquet as pq

from tokenizer import Tokenizer

VOCAB_SIZE = 4096
FINEWEB_CHARS = 8_000_000  # an 8 MB slice of general English is plenty to learn common pieces
MY_WEIGHT = 3              # count my writing 3x so my own words/names get their own tokens

print("reading my writing...")
mine = "\n\n".join(open(f, encoding="utf-8").read() for f in sorted(glob.glob("data/me/[0-9]*.txt")))

print("reading a slice of FineWeb-Edu...")
pf = pq.ParquetFile("data/fineweb/000_00000.parquet")
web, n, rg = [], 0, 0
while n < FINEWEB_CHARS:
    for t in pf.read_row_group(rg, columns=["text"]).column("text").to_pylist():
        web.append(t)
        n += len(t)
        if n >= FINEWEB_CHARS:
            break
    rg += 1
web = "\n\n".join(web)

print(f"my writing: {len(mine):,} chars (x{MY_WEIGHT}) | fineweb: {len(web):,} chars")
t0 = time.time()
tok = Tokenizer()
tok.train(web + "\n\n" + (mine + "\n\n") * MY_WEIGHT, VOCAB_SIZE, verbose=True)
print(f"trained in {time.time() - t0:.0f}s")
tok.save("tokenizer.json")
print("saved tokenizer.json. Checking it on real text...")

for name, text in [("my writing", mine), ("fineweb", web[:1_000_000])]:
    ids = tok.encode(text)
    assert tok.decode(ids) == text
    print(f"{name}: {len(text)/len(ids):.2f} characters per token")
