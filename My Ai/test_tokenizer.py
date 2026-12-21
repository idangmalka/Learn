"""Checks tokenizer.py.  Run:  uv run python test_tokenizer.py"""
import traceback

from tokenizer import Tokenizer, get_stats, merge


def t_get_stats():
    got = get_stats({(1, 2, 3): 2, (2, 3): 1})
    assert dict(got) == {(1, 2): 2, (2, 3): 3}, f"expected {{(1, 2): 2, (2, 3): 3}}, got {dict(got)}"


def t_merge():
    got = merge((1, 2, 3, 1, 2), (1, 2), 99)
    assert got == (99, 3, 99), f"expected (99, 3, 99), got {got!r}"
    got = merge((1, 1, 1), (1, 1), 9)
    assert got == (9, 1), f"overlapping pairs: expected (9, 1), got {got!r}"
    assert isinstance(got, tuple), "return a tuple"


def t_decode():
    tok = Tokenizer()
    tok.vocab[256] = b"he"
    assert tok.decode([256, 108, 108, 111]) == "hello", "decode should join each id's bytes"
    assert tok.decode([0xE2]) == "\ufffd", "use errors='replace' for broken UTF-8"


def t_encode_order():
    tok = Tokenizer()
    for (a, b), i in [((97, 98), 256), ((256, 99), 257), ((98, 99), 258)]:
        tok.merges[(a, b)] = i
        tok.vocab[i] = tok.vocab[a] + tok.vocab[b]
    got = tok._encode_chunk(list(b"abc"))
    assert got == [257], f"'abc': merge ab first (256), then 256+c (257). Expected [257], got {got}"
    got = tok._encode_chunk(list(b"bc"))
    assert got == [258], f"'bc' expected [258], got {got}"
    got = tok._encode_chunk(list(b"abd"))
    assert got == [256, 100], f"'abd' expected [256, 100], got {got}"


def t_train_roundtrip():
    text = ("the cat sat on the mat. the cat ate the rat. " * 20) + "Shalom, world! 123"
    tok = Tokenizer()
    tok.train(text, 256 + 20)
    assert len(tok.merges) == 20, f"expected 20 merges, got {len(tok.merges)}"
    assert sorted(tok.merges.values()) == list(range(256, 276)), "merge ids should be 256, 257, ..."
    first = next(iter(tok.merges))
    assert tok.vocab[tok.merges[first]] in (b" t", b"th", b"he", b"at", b" c"), \
        f"first merge should be a very common pair, got {tok.vocab[tok.merges[first]]!r}"
    for s in [text, "unseen words: zebra, quixotic, שלום 🙂"]:
        assert tok.decode(tok.encode(s)) == s, f"decode(encode(s)) must give back s exactly: {s[:40]!r}"
    n = len(tok.encode(text))
    assert n < len(text.encode()) / 2, f"20 merges should at least halve this text; got {n} tokens"


tests = [("get_stats", t_get_stats), ("merge", t_merge), ("decode", t_decode),
         ("_encode_chunk (merge order)", t_encode_order), ("train + round trip", t_train_roundtrip)]
passed = 0
for name, fn in tests:
    try:
        fn()
        print(f"  PASS  {name}")
        passed += 1
    except NotImplementedError:
        print(f"  TODO  {name}")
    except AssertionError as e:
        print(f"  FAIL  {name}: {e}")
    except Exception:
        print(f"  ERROR {name}:\n" + traceback.format_exc(limit=-2))
print(f"\n{passed}/{len(tests)} passed")
