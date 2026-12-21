"""
Byte-level BPE tokenizer, written from scratch.

Tests:   uv run python test_tokenizer.py

The plumbing (splitting text into chunks, caching, saving/loading) is already done.
"""
import json
import time
from collections import Counter

import regex

# Split text into chunks BEFORE running BPE, so merges never cross word boundaries.
# This is the pattern GPT-2 used: contractions, words (with their leading space),
# numbers, punctuation runs, and whitespace.
SPLIT_PATTERN = regex.compile(
    r"""'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+"""
)


def get_stats(words):
    """Count adjacent pairs.

    words: dict mapping a chunk (a tuple of token ids) -> how many times that chunk
           appears in the training text. Example: {(104, 105): 3} means "hi" appears 3 times.

    Return a dict mapping each adjacent pair (a, b) -> total count, weighted by frequency.
    Example: get_stats({(1, 2, 3): 2, (2, 3): 1}) -> {(1, 2): 2, (2, 3): 3}
    """
    stats = Counter()
    for w, f in words.items():          # w = the chunk (tuple of ids), f = how often it appears
        for pair in zip(w, w[1:]):      # every adjacent pair in this chunk
            stats[pair] += f             # <- your line: add f to this pair's count
    return stats


def merge(ids, pair, new_id):
    """Replace every occurrence of `pair` in `ids` with `new_id`, scanning left to right.

    ids is a tuple of ints. Return a tuple.
    Example: merge((1, 2, 3, 1, 2), (1, 2), 99) -> (99, 3, 99)
    Careful:  merge((1, 1, 1), (1, 1), 9)       -> (9, 1)
    """
    out = []
    i = 0
    while i < len(ids):
        # is there a next item, and do this item and the next one match the pair?
        if i +1 < len(ids) and ids[i] == pair[0] and ids[i+1] == pair[1]:
            out.append(new_id) 
            i += 2  # skip the next item too, since we just merged it            
        else:
            out.append(ids[i])
            i += 1                          
    return tuple(out)

class Tokenizer:
    def __init__(self):
        self.merges = {}  # (a, b) -> new_id, in the order they were learned
        self.vocab = {i: bytes([i]) for i in range(256)}  # id -> the bytes it stands for
        self._cache = {}

    def train(self, text, vocab_size, verbose=False):
        """Learn vocab_size - 256 merges from text.

        Steps for each merge i = 0, 1, 2, ...:
          1. count pairs across all chunks (get_stats)
          2. pick the most frequent pair
          3. give it the id 256 + i, and record it in self.merges and self.vocab
             (its bytes are the bytes of the two halves joined together)
          4. apply the merge to every chunk
        """
        assert vocab_size >= 256
        # Plumbing: turn text into {chunk-as-tuple-of-byte-values: count}
        t0 = time.time()
        words = Counter(tuple(c.encode("utf-8")) for c in SPLIT_PATTERN.findall(text))
        num_merges = vocab_size - 256
        if verbose:
            print(f"split text into {sum(words.values()):,} chunks ({len(words):,} unique) "
                  f"in {time.time() - t0:.1f}s. Learning {num_merges} merges...")
            t0 = time.time()

        for i in range(num_merges):
            stats = get_stats(words)
            if not stats:              # nothing left to merge (only happens on tiny texts)
                break
            pair = max(stats, key=stats.get)  # the most frequent pair
            new_id = 256 + i
            self.merges[pair] = new_id
            self.vocab[new_id] = self.vocab[pair[0]] + self.vocab[pair[1]]  # e.g. b't' + b'h' = b'th'
            words = Counter({merge(w, pair, new_id): f for w, f in words.items()})
            if verbose and ((i + 1) % 50 == 0 or i + 1 == num_merges):
                done = i + 1
                elapsed = time.time() - t0
                eta = elapsed / done * (num_merges - done)
                recent = " ".join(repr(self.vocab[j].decode("utf-8", "replace")) for j in range(new_id - 4, new_id + 1))
                print(f"[{done:>4}/{num_merges}] {elapsed:5.0f}s elapsed, ~{eta:4.0f}s left | "
                      f"used {stats[pair]:>7,}x | newest: {recent}")

    def decode(self, ids):
        """Token ids -> string. Look up each id's bytes, join them, decode as UTF-8.
        Use errors="replace" so a half-finished character doesn't crash generation."""
        return b"".join(self.vocab[i] for i in ids).decode("utf-8", errors="replace")

    def _encode_chunk(self, ids):
        """Encode one chunk (a list of byte values) using the learned merges.

        Merges must be applied in the order they were learned. Repeat:
          - among the adjacent pairs in ids, find the one with the LOWEST merge id
            (the earliest learned); pairs that aren't in self.merges don't count
          - if there isn't one, stop
          - otherwise merge it everywhere in ids
        Return a list of ints.
        """
        ids = tuple(ids)
        while len(ids) >= 2:
            # of all adjacent pairs, the one learned earliest (unknown pairs rank as infinity)
            pair = min(zip(ids, ids[1:]), key=lambda p: self.merges.get(p, float("inf")))
            if pair not in self.merges:  # no known pair left: done
                break
            ids = merge(ids, pair, self.merges[pair])
        return list(ids)

    # ---- plumbing below: no need to change ----

    def encode(self, text):
        out = []
        for chunk in SPLIT_PATTERN.findall(text):
            ids = self._cache.get(chunk)
            if ids is None:
                ids = self._encode_chunk(list(chunk.encode("utf-8")))
                self._cache[chunk] = ids
            out.extend(ids)
        return out

    @property
    def vocab_size(self):
        return len(self.vocab)

    def save(self, path):
        with open(path, "w") as f:
            json.dump({"merges": [[a, b, i] for (a, b), i in self.merges.items()]}, f)

    @classmethod
    def load(cls, path):
        tok = cls()
        with open(path) as f:
            for a, b, i in json.load(f)["merges"]:
                tok.merges[(a, b)] = i
                tok.vocab[i] = tok.vocab[a] + tok.vocab[b]
        return tok
