"""
Train the GPT.

Stage 1, learn English from FineWeb:
    uv run python train.py

Stage 2, learn my voice (starts from the stage-1 checkpoint):
    uv run python train.py --stage 2

Logs print to the terminal and are saved to checkpoints/stage<N>_log.csv.
checkpoints/stage<N>.pt is the BEST model so far (lowest val loss); stage<N>_last.pt is the latest.
Ctrl+C is safe: it saves stage<N>_last.pt, and --resume continues from it.
"""
import argparse
import csv
import math
import os
import time

import numpy as np
import torch

from model import GPT, GPTConfig
from tokenizer import Tokenizer

EOT = 4096

STAGES = {
    # stage 1: lots of general text, high learning rate, no dropout (data is plentiful)
    1: dict(data="fineweb", out="checkpoints/stage1.pt", init_from=None,
            max_steps=36_000, lr=6e-4, min_lr=6e-5, warmup=500, dropout=0.0,
            batch_size=32, eval_every=1000, prompt="The most important thing in life is"),
    # stage 2: a little of my text, low learning rate, dropout on (so it doesn't just memorise me)
    2: dict(data="me", out="checkpoints/stage2.pt", init_from="checkpoints/stage1.pt",
            max_steps=300, lr=1e-4, min_lr=1e-5, warmup=20, dropout=0.1,
            batch_size=16, eval_every=25, prompt="The most important thing in life is"),
}

ap = argparse.ArgumentParser()
ap.add_argument("--stage", type=int, default=1, choices=[1, 2])
ap.add_argument("--max_steps", type=int, help="override the number of training steps")
ap.add_argument("--resume", action="store_true", help="continue from this stage's last checkpoint")
ap.add_argument("--out", help="override the checkpoint path (for experiments)")
args = ap.parse_args()
S = STAGES[args.stage]
if args.out:
    S["out"] = args.out
LAST = S["out"].replace(".pt", "_last.pt")
if args.max_steps:
    S["max_steps"] = args.max_steps

device = "mps" if torch.backends.mps.is_available() else "cpu"
torch.manual_seed(1337)
os.makedirs("checkpoints", exist_ok=True)

# ---------------------------------------------------------------- data
# np.memmap reads the .bin file lazily, so a 600 MB file doesn't have to sit in RAM.
train_data = np.memmap(f"data/tokens/{S['data']}_train.bin", dtype=np.uint16, mode="r")
val_data = np.memmap(f"data/tokens/{S['data']}_val.bin", dtype=np.uint16, mode="r")


def get_batch(data, batch_size, block_size):
    """Grab batch_size random windows. y is x shifted by one: at every position, the target is the next token."""
    ix = np.random.randint(0, len(data) - block_size - 1, size=batch_size)
    x = torch.from_numpy(np.stack([data[i:i + block_size] for i in ix]).astype(np.int64))
    y = torch.from_numpy(np.stack([data[i + 1:i + 1 + block_size] for i in ix]).astype(np.int64))
    return x.to(device), y.to(device)


# ---------------------------------------------------------------- model
start_step = 0
if args.resume and os.path.exists(LAST):
    ckpt = torch.load(LAST, map_location="cpu")
    cfg = GPTConfig(**ckpt["config"])
    model = GPT(cfg)
    model.load_state_dict(ckpt["model"])
    start_step = ckpt["step"]
    print(f"resuming {LAST} from step {start_step}")
elif S["init_from"]:
    ckpt = torch.load(S["init_from"], map_location="cpu")
    cfg = GPTConfig(**{**ckpt["config"], "dropout": S["dropout"]})
    model = GPT(cfg)
    model.load_state_dict(ckpt["model"])
    print(f"starting from {S['init_from']} (trained {ckpt['step']} steps on FineWeb)")
else:
    cfg = GPTConfig(dropout=S["dropout"])
    model = GPT(cfg)
model.to(device)
print(f"model: {model.num_params() / 1e6:.1f}M parameters | device: {device}")

optimizer = torch.optim.AdamW(model.parameters(), lr=S["lr"], betas=(0.9, 0.95), weight_decay=0.1)
if args.resume and "optimizer" in ckpt:
    optimizer.load_state_dict(ckpt["optimizer"])


def lr_at(step):
    """Warm up linearly, then cosine-decay down to min_lr."""
    if step < S["warmup"]:
        return S["lr"] * (step + 1) / S["warmup"]
    progress = min(1.0, (step - S["warmup"]) / max(1, S["max_steps"] - S["warmup"]))
    return S["min_lr"] + 0.5 * (S["lr"] - S["min_lr"]) * (1 + math.cos(math.pi * progress))


def autocast():
    # bfloat16 on the GPU: about 2x faster, and the precision loss doesn't hurt training
    return torch.autocast(device_type=device, dtype=torch.bfloat16)


@torch.no_grad()
def estimate_loss(iters=20):
    model.eval()
    out = {}
    for name, data in [("train", train_data), ("val", val_data)]:
        losses = []
        for _ in range(iters):
            x, y = get_batch(data, S["batch_size"], cfg.block_size)
            with autocast():
                _, loss = model(x, y)
            losses.append(loss.item())
        out[name] = sum(losses) / len(losses)
    model.train()
    return out


tok = Tokenizer.load("tokenizer.json")


def sample(n_tokens=80):
    model.eval()
    idx = torch.tensor([tok.encode(S["prompt"])], device=device)
    with autocast():
        out = model.generate(idx, n_tokens, temperature=0.8, top_k=50, stop_token=EOT)
    model.train()
    return tok.decode([t for t in out[0].tolist() if t != EOT])


def save(step, path, val_loss=None):
    torch.save({"model": model.state_dict(), "optimizer": optimizer.state_dict(),
                "config": cfg.__dict__, "step": step, "val_loss": val_loss, "best_val": best_val}, path)


best_val = ckpt.get("best_val", float("inf")) if args.resume else float("inf")


# ---------------------------------------------------------------- train
log_path = S["out"].replace(".pt", "_log.csv")
log = open(log_path, "a" if args.resume else "w", newline="")
writer = csv.writer(log)
if not args.resume:
    writer.writerow(["step", "train_loss", "val_loss", "lr", "tokens_seen", "elapsed_s"])

tokens_per_step = S["batch_size"] * cfg.block_size
print(f"stage {args.stage}: {S['max_steps']} steps x {tokens_per_step:,} tokens = "
      f"{S['max_steps'] * tokens_per_step / 1e6:.0f}M tokens "
      f"(data has {len(train_data) / 1e6:.1f}M) | logging to {log_path}")
print(f"before training, val loss should be ~ln({cfg.vocab_size}) = {math.log(cfg.vocab_size):.2f} (pure guessing)\n")

t0 = time.time()
t_last = t0
step = start_step
try:
    for step in range(start_step, S["max_steps"]):
        if step % S["eval_every"] == 0 or step == S["max_steps"] - 1:
            L = estimate_loss()
            print(f"\n--- step {step}: train loss {L['train']:.3f} | val loss {L['val']:.3f} ---")
            print(f"sample: {sample()!r}\n")
            writer.writerow([step, f"{L['train']:.4f}", f"{L['val']:.4f}", f"{lr_at(step):.2e}",
                             step * tokens_per_step, f"{time.time() - t0:.0f}"])
            log.flush()
            if L["val"] < best_val:
                best_val = L["val"]
                save(step, S["out"], best_val)
                print(f"new best val loss, saved {S['out']}")
            else:
                print(f"val loss did not improve (best {best_val:.3f}). For stage 2 that means it's starting to memorise.")

        for g in optimizer.param_groups:
            g["lr"] = lr_at(step)
        x, y = get_batch(train_data, S["batch_size"], cfg.block_size)
        with autocast():
            _, loss = model(x, y)       # 1. forward: how wrong are the predictions?
        optimizer.zero_grad(set_to_none=True)
        loss.backward()                 # 2. backward: which way should each parameter move?
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)  # no huge jumps
        optimizer.step()                # 3. step: move every parameter a little that way

        if step % 25 == 0:
            loss_val = loss.item()      # .item() waits for the GPU, so only do it every 25 steps
            now = time.time()
            done = step - start_step + 1
            speed = tokens_per_step * min(25, done) / (now - t_last) if step > start_step else 0
            t_last = now
            eta = (now - t0) / done * (S["max_steps"] - step - 1)
            print(f"step {step:>5}/{S['max_steps']} | loss {loss_val:.3f} | lr {lr_at(step):.1e} | "
                  f"{speed / 1e3:5.1f}k tok/s | {(now - t0) / 60:5.1f} min elapsed, ~{eta / 60:5.1f} min left")
except KeyboardInterrupt:
    print("\nstopped by you")

save(step + 1, LAST)
print(f"saved {LAST} at step {step + 1} | best model ({best_val:.3f} val loss) is in {S['out']}")
