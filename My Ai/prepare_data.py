"""
Turn text into token-ID files the model can train on.

    uv run python prepare_data.py            # FineWeb (stage 1) + my writing (stage 2)
    uv run python prepare_data.py --tokens 5000000   # smaller FineWeb run, for testing

Output (in data/tokens/):
    fineweb_train.bin, fineweb_val.bin   general English, for pretraining
    me_train.bin, me_val.bin             my writing, for fine-tuning
Each .bin is a flat array of uint16 token IDs. Documents are separated by EOT.
"""
import argparse
import glob
import os
import random
import time
from multiprocessing import Pool

import numpy as np
import pyarrow.parquet as pq

from tokenizer import Tokenizer

EOT = 4096  # "end of text": an extra token (the vocab has 0..4095) marking where one document ends
OUT = "data/tokens"
SHARD = "data/fineweb/000_00000.parquet"

_tok = None


def _init():
    global _tok
    _tok = Tokenizer.load("tokenizer.json")


def _encode_row_group(rg):
    """Encode one row group (~1000 FineWeb documents) in a worker process."""
    texts = pq.ParquetFile(SHARD).read_row_group(rg, columns=["text"]).column("text").to_pylist()
    out = []
    for t in texts:
        out.extend(_tok.encode(t))
        out.append(EOT)
    return np.array(out, dtype=np.uint16)


def write(path, arr):
    arr.tofile(path)
    print(f"  wrote {path}: {len(arr):,} tokens ({os.path.getsize(path) / 1e6:.0f} MB)")


def prepare_fineweb(target_tokens):
    pf = pq.ParquetFile(SHARD)
    print(f"FineWeb: encoding until ~{target_tokens:,} tokens, using {os.cpu_count()} CPU cores...")
    t0, chunks, total = time.time(), [], 0
    with Pool(os.cpu_count(), initializer=_init) as pool:
        for i, arr in enumerate(pool.imap(_encode_row_group, range(pf.num_row_groups))):
            chunks.append(arr)
            total += len(arr)
            if (i + 1) % 20 == 0:
                rate = total / (time.time() - t0)
                print(f"  {i+1} row groups, {total:,} tokens, {rate/1e6:.1f}M tokens/s, "
                      f"~{max(0, target_tokens - total) / rate:.0f}s left")
            if total >= target_tokens:
                pool.terminate()
                break
    tokens = np.concatenate(chunks)
    n_val = len(tokens) // 100  # last 1% held out to measure the model on text it never trained on
    write(f"{OUT}/fineweb_train.bin", tokens[:-n_val])
    write(f"{OUT}/fineweb_val.bin", tokens[-n_val:])


def prepare_mine():
    tok = Tokenizer.load("tokenizer.json")
    files = sorted(glob.glob("data/me/[0-9]*.txt"))
    random.Random(0).shuffle(files)
    n_val = max(1, len(files) // 10)  # hold out ~10% of documents (whole docs, so no peeking)
    print(f"My writing: {len(files)} documents ({len(files) - n_val} train, {n_val} validation)")
    for name, group in [("me_train", files[n_val:]), ("me_val", files[:n_val])]:
        ids = []
        for f in group:
            ids.extend(tok.encode(open(f, encoding="utf-8").read()))
            ids.append(EOT)
        write(f"{OUT}/{name}.bin", np.array(ids, dtype=np.uint16))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--tokens", type=int, default=300_000_000, help="how many FineWeb tokens to prepare")
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    prepare_mine()
    prepare_fineweb(args.tokens)
    print("done.")
