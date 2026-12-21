"""
Make the model write.

    uv run python generate.py "Life is full of distractions."
    uv run python generate.py "Dear future me," --stage 1      # compare with the model before it learned my voice
    uv run python generate.py "Shabbat is" --temperature 1.0 --n 3 --tokens 200
"""
import argparse

import torch

from model import GPT, GPTConfig
from tokenizer import Tokenizer

EOT = 4096

ap = argparse.ArgumentParser()
ap.add_argument("prompt", nargs="?", default="")
ap.add_argument("--stage", type=int, default=2, help="1 = general English model, 2 = my voice")
ap.add_argument("--tokens", type=int, default=150, help="how many tokens to write")
ap.add_argument("--temperature", type=float, default=0.8, help="lower = safer, higher = wilder")
ap.add_argument("--top_k", type=int, default=50)
ap.add_argument("--n", type=int, default=1, help="how many samples")
args = ap.parse_args()

device = "mps" if torch.backends.mps.is_available() else "cpu"
ckpt = torch.load(f"checkpoints/stage{args.stage}.pt", map_location="cpu")
model = GPT(GPTConfig(**{**ckpt["config"], "dropout": 0.0}))
model.load_state_dict(ckpt["model"])
model.to(device).eval()
tok = Tokenizer.load("tokenizer.json")

start = tok.encode(args.prompt) if args.prompt else [EOT]  # empty prompt = "start a new document"
for i in range(args.n):
    idx = torch.tensor([start], device=device)
    out = model.generate(idx, args.tokens, args.temperature, args.top_k, stop_token=EOT)
    text = tok.decode([t for t in out[0].tolist() if t != EOT])
    print(f"--- sample {i + 1} (stage {args.stage}, step {ckpt['step']}) ---\n{text}\n")
